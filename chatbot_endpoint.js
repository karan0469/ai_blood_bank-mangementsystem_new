// Add these endpoints to your server.js file

// Import chatbot at the top of server.js
const { BloodBankChatbot } = require('./chatbot');

// Initialize chatbot instance
const chatbot = new BloodBankChatbot('http://localhost:3000/api');

// ==================== CHATBOT API ENDPOINTS ====================

// Chat message endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, userId } = req.body;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }
    
    // Process message through chatbot
    const response = await chatbot.processMessage(message, userId);
    
    // Log conversation
    const logSql = `INSERT INTO chat_logs (user_id, message, response, intent, timestamp) 
                    VALUES (?, ?, ?, ?, NOW())`;
    
    db.query(logSql, [
      userId || 'anonymous',
      message,
      response.response,
      response.intent || 'unknown'
    ], (err) => {
      if (err) console.error('Error logging chat:', err);
    });
    
    res.json({
      success: true,
      response: response.response,
      intent: response.intent,
      suggestions: response.suggestions,
      context: response.context
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing chat message',
      error: error.message
    });
  }
});

// Get chat history
app.get('/api/chat/history/:userId', (req, res) => {
  const { userId } = req.params;
  
  const sql = `SELECT * FROM chat_logs 
               WHERE user_id = ? 
               ORDER BY timestamp DESC 
               LIMIT 50`;
  
  db.query(sql, [userId], (err, results) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error retrieving chat history'
      });
    }
    
    res.json({
      success: true,
      history: results
    });
  });
});

// Clear chat history
app.delete('/api/chat/history/:userId', (req, res) => {
  const { userId } = req.params;
  
  const sql = 'DELETE FROM chat_logs WHERE user_id = ?';
  
  db.query(sql, [userId], (err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error clearing chat history'
      });
    }
    
    res.json({
      success: true,
      message: 'Chat history cleared'
    });
  });
});

// Get chatbot analytics
app.get('/api/chat/analytics', (req, res) => {
  const analytics = {
    totalChats: 0,
    intentDistribution: {},
    popularQueries: [],
    avgResponseTime: 0
  };
  
  // Get total chats
  db.query('SELECT COUNT(*) as count FROM chat_logs', (err, countResults) => {
    if (err) countResults = [{ count: 0 }];
    analytics.totalChats = countResults[0].count;
    
    // Get intent distribution
    db.query(`SELECT intent, COUNT(*) as count 
              FROM chat_logs 
              WHERE intent IS NOT NULL 
              GROUP BY intent 
              ORDER BY count DESC`, (err, intentResults) => {
      if (!err) {
        intentResults.forEach(row => {
          analytics.intentDistribution[row.intent] = row.count;
        });
      }
      
      // Get popular queries
      db.query(`SELECT message, COUNT(*) as count 
                FROM chat_logs 
                GROUP BY message 
                ORDER BY count DESC 
                LIMIT 10`, (err, queryResults) => {
        if (!err) {
          analytics.popularQueries = queryResults;
        }
        
        res.json({
          success: true,
          analytics
        });
      });
    });
  });
});

// ==================== DATABASE SCHEMA FOR CHAT LOGS ====================
// Add this to your initializeDatabase() function

function createChatLogsTable() {
  const createChatLogsTable = `
    CREATE TABLE IF NOT EXISTS chat_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id VARCHAR(50),
      message TEXT NOT NULL,
      response TEXT NOT NULL,
      intent VARCHAR(100),
      timestamp DATETIME NOT NULL,
      INDEX idx_user_id (user_id),
      INDEX idx_timestamp (timestamp),
      INDEX idx_intent (intent)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `;
  
  db.query(createChatLogsTable, (err) => {
    if (err) console.error('Error creating chat_logs table:', err);
    else console.log('✅ Chat logs table ready');
  });
}

// Call this function in your initializeDatabase()
// Add this line in initializeDatabase() after other table creations:
// createChatLogsTable();

// ==================== REWARDS SYSTEM ENDPOINTS ====================

// Get leaderboard
app.get('/api/leaderboard', (req, res) => {
  const sql = `SELECT 
                 d.id,
                 d.fullName,
                 d.bloodType,
                 d.totalDonations,
                 (d.totalDonations * 100) as points,
                 CASE 
                   WHEN d.totalDonations >= 100 THEN 'Lifetime Hero'
                   WHEN d.totalDonations >= 50 THEN 'Platinum Donor'
                   WHEN d.totalDonations >= 25 THEN 'Gold Donor'
                   WHEN d.totalDonations >= 10 THEN 'Silver Donor'
                   WHEN d.totalDonations >= 3 THEN 'Bronze Donor'
                   ELSE 'New Donor'
                 END as badge,
                 d.registrationDate
               FROM donors d
               WHERE d.status = 'active'
               ORDER BY d.totalDonations DESC, d.registrationDate ASC
               LIMIT 100`;
  
  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Error retrieving leaderboard'
      });
    }
    
    res.json({
      success: true,
      leaderboard: results.map((donor, index) => ({
        rank: index + 1,
        ...donor
      }))
    });
  });
});

// Get donor rewards info
app.get('/api/rewards/:donorId', (req, res) => {
  const { donorId } = req.params;
  
  const sql = 'SELECT * FROM donors WHERE id = ?';
  
  db.query(sql, [donorId], (err, results) => {
    if (err || results.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found'
      });
    }
    
    const donor = results[0];
    const donations = donor.totalDonations;
    const points = donations * 100;
    
    // Calculate badge
    let badge = 'New Donor';
    let badgeIcon = '⭐';
    if (donations >= 100) {
      badge = 'Lifetime Hero';
      badgeIcon = '👑';
    } else if (donations >= 50) {
      badge = 'Platinum Donor';
      badgeIcon = '💎';
    } else if (donations >= 25) {
      badge = 'Gold Donor';
      badgeIcon = '🥇';
    } else if (donations >= 10) {
      badge = 'Silver Donor';
      badgeIcon = '🥈';
    } else if (donations >= 3) {
      badge = 'Bronze Donor';
      badgeIcon = '🥉';
    }
    
    // Calculate next milestone
    const milestones = [
      { threshold: 3, badge: 'Bronze Donor', icon: '🥉' },
      { threshold: 10, badge: 'Silver Donor', icon: '🥈' },
      { threshold: 25, badge: 'Gold Donor', icon: '🥇' },
      { threshold: 50, badge: 'Platinum Donor', icon: '💎' },
      { threshold: 100, badge: 'Lifetime Hero', icon: '👑' }
    ];
    
    let nextMilestone = null;
    for (const milestone of milestones) {
      if (donations < milestone.threshold) {
        nextMilestone = {
          badge: milestone.badge,
          icon: milestone.icon,
          threshold: milestone.threshold,
          remaining: milestone.threshold - donations,
          progress: (donations / milestone.threshold) * 100
        };
        break;
      }
    }
    
    // Calculate lives saved
    const livesSaved = donations * 3;
    
    res.json({
      success: true,
      rewards: {
        donorName: donor.fullName,
        bloodType: donor.bloodType,
        totalDonations: donations,
        points: points,
        currentBadge: {
          name: badge,
          icon: badgeIcon
        },
        nextMilestone: nextMilestone,
        livesSaved: livesSaved,
        memberSince: donor.registrationDate,
        lastDonation: donor.lastDonation,
        achievements: getAchievements(donations)
      }
    });
  });
});

// Helper function to get achievements
function getAchievements(donations) {
  const achievements = [];
  
  if (donations >= 1) {
    achievements.push({
      name: 'First Drop',
      description: 'Completed your first donation',
      icon: '💧',
      unlocked: true
    });
  }
  
  if (donations >= 3) {
    achievements.push({
      name: 'Committed Donor',
      description: 'Donated 3 times',
      icon: '🥉',
      unlocked: true
    });
  }
  
  if (donations >= 5) {
    achievements.push({
      name: 'Life Saver',
      description: 'Saved 15 lives through donations',
      icon: '🦸',
      unlocked: true
    });
  }
  
  if (donations >= 10) {
    achievements.push({
      name: 'Regular Hero',
      description: 'Donated 10 times',
      icon: '🥈',
      unlocked: true
    });
  }
  
  if (donations >= 25) {
    achievements.push({
      name: 'Champion Donor',
      description: 'Donated 25 times',
      icon: '🥇',
      unlocked: true
    });
  }
  
  if (donations >= 50) {
    achievements.push({
      name: 'Platinum Legend',
      description: 'Donated 50 times',
      icon: '💎',
      unlocked: true
    });
  }
  
  if (donations >= 100) {
    achievements.push({
      name: 'Lifetime Hero',
      description: 'Donated 100 times - Legendary Status!',
      icon: '👑',
      unlocked: true
    });
  }
  
  return achievements;
}

// Generate donor certificate
app.get('/api/certificate/:donorId', async (req, res) => {
  const { donorId } = req.params;
  
  const sql = 'SELECT * FROM donors WHERE id = ?';
  
  db.query(sql, [donorId], (err, results) => {
    if (err || results.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found'
      });
    }
    
    const donor = results[0];
    const badge = getBadge(donor.totalDonations);
    
    // In a real application, you would generate a PDF here
    // For now, return certificate data
    res.json({
      success: true,
      certificate: {
        donorName: donor.fullName,
        bloodType: donor.bloodType,
        totalDonations: donor.totalDonations,
        badge: badge,
        memberSince: donor.registrationDate,
        certificateNumber: `LS-${donor.id}-${Date.now()}`,
        issueDate: new Date().toISOString(),
        livesSaved: donor.totalDonations * 3
      }
    });
  });
});

function getBadge(donations) {
  if (donations >= 100) return { name: 'Lifetime Hero', icon: '👑' };
  if (donations >= 50) return { name: 'Platinum Donor', icon: '💎' };
  if (donations >= 25) return { name: 'Gold Donor', icon: '🥇' };
  if (donations >= 10) return { name: 'Silver Donor', icon: '🥈' };
  if (donations >= 3) return { name: 'Bronze Donor', icon: '🥉' };
  return { name: 'New Donor', icon: '⭐' };
}