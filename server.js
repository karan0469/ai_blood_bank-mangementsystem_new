
const { BloodBankChatbot } = require('./chatbot.js');


// server.js - Backend for LifeStream Blood Bank Management System with MySQL
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const { SpamDetector } = require('./spamDetector');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));


// Initialize chatbot
const chatbot = new BloodBankChatbot('http://localhost:3000/api');

// Initialize AI Spam Detector
const spamDetector = new SpamDetector();

// ==================== MYSQL DATABASE SETUP ====================
// SQL QUERY #1: Database Connection
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'lifestream_db'
});

// Connect to MySQL
db.connect((err) => {
  if (err) {
    console.error('❌ Error connecting to MySQL:', err);
    return;
  }
  console.log('✅ Connected to MySQL database');
  initializeDatabase();
});

// Initialize database tables with SQL
function initializeDatabase() {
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
  if (err) console.error('❌ Error creating chat_logs table:', err);
  else console.log('✅ chat_logs table ready');
});

  }


  // SQL QUERY #2: CREATE DATABASE (if not exists)
  db.query('CREATE DATABASE IF NOT EXISTS lifestream_db', (err) => {
    if (err) console.error('Error creating database:', err);
  });

  db.query('USE lifestream_db', (err) => {
    if (err) console.error('Error selecting database:', err);
    createChatLogsTable();

  });

  // SQL QUERY #3: CREATE TABLE - Donors (MUST BE FIRST)
  const createDonorsTable = `
    CREATE TABLE IF NOT EXISTS donors (
      id VARCHAR(50) PRIMARY KEY,
      fullName VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      phone VARCHAR(20) NOT NULL,
      bloodType VARCHAR(5) NOT NULL,
      address TEXT,
      dateOfBirth DATE,
      registrationDate DATETIME NOT NULL,
      lastDonation DATETIME,
      totalDonations INT DEFAULT 0,
      status VARCHAR(20) DEFAULT 'active'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `;
  
  db.query(createDonorsTable, (err) => {
    if (err) {
      console.error('Error creating donors table:', err);
    } else {
      console.log('✅ Donors table ready');
      // NOW create donations table AFTER donors table exists
      createDonationsTable();
    }
  });

  // SQL QUERY #5: CREATE TABLE - Blood Requests
  const createRequestsTable = `
    CREATE TABLE IF NOT EXISTS requests (
      id VARCHAR(50) PRIMARY KEY,
      hospital VARCHAR(255) NOT NULL,
      bloodType VARCHAR(5) NOT NULL,
      quantity INT NOT NULL,
      urgency VARCHAR(20) NOT NULL,
      notes TEXT,
      contactPerson VARCHAR(255),
      contactPhone VARCHAR(20),
      status VARCHAR(20) DEFAULT 'pending',
      requestDate DATETIME NOT NULL,
      completedDate DATETIME
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `;
  
  db.query(createRequestsTable, (err) => {
    if (err) console.error('Error creating requests table:', err);
    else console.log('✅ Requests table ready');
  });

  // SQL QUERY #6: CREATE TABLE - Campaigns
  const createCampaignsTable = `
    CREATE TABLE IF NOT EXISTS campaigns (
      id VARCHAR(50) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      location VARCHAR(255) NOT NULL,
      date DATE NOT NULL,
      startTime TIME,
      endTime TIME,
      description TEXT,
      organizer VARCHAR(255),
      status VARCHAR(20) DEFAULT 'upcoming',
      participants INT DEFAULT 0,
      unitsCollected INT DEFAULT 0,
      createdDate DATETIME NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `;
  
  db.query(createCampaignsTable, (err) => {
    if (err) console.error('Error creating campaigns table:', err);
    else console.log('✅ Campaigns table ready');
  });

  // SQL QUERY #7: CREATE TABLE - Inventory
  const createInventoryTable = `
    CREATE TABLE IF NOT EXISTS inventory (
      bloodType VARCHAR(5) PRIMARY KEY,
      quantity INT NOT NULL DEFAULT 0,
      lastUpdated DATETIME NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `;
  
  db.query(createInventoryTable, (err) => {
    if (err) console.error('Error creating inventory table:', err);
    else {
      console.log('✅ Inventory table ready');
      initializeInventory();
    }
  });

  // SQL QUERY #8: CREATE TABLE - Spam Log
  const createSpamLogTable = `
    CREATE TABLE IF NOT EXISTS spam_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      timestamp DATETIME NOT NULL,
      ip VARCHAR(50),
      endpoint VARCHAR(255),
      reason TEXT,
      confidence DECIMAL(5,4),
      data TEXT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `;
  
  db.query(createSpamLogTable, (err) => {
    if (err) console.error('Error creating spam_log table:', err);
    else console.log('✅ Spam log table ready');
  });

  console.log('📊 Database tables initialized');
}

// SQL QUERY #4: CREATE TABLE - Donations (with FIXED foreign key)
function createDonationsTable() {
  const createDonationsTable = `
    CREATE TABLE IF NOT EXISTS donations (
      id VARCHAR(50) PRIMARY KEY,
      donorId VARCHAR(50) NOT NULL,
      donorName VARCHAR(255) NOT NULL,
      bloodType VARCHAR(5) NOT NULL,
      quantity INT NOT NULL,
      date DATETIME NOT NULL,
      notes TEXT,
      status VARCHAR(20) DEFAULT 'completed',
      CONSTRAINT fk_donor
        FOREIGN KEY (donorId) 
        REFERENCES donors(id) 
        ON DELETE CASCADE 
        ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `;
  
  db.query(createDonationsTable, (err) => {
    if (err) console.error('Error creating donations table:', err);
    else console.log('✅ Donations table ready');
  });
}

// SQL QUERY #9: INSERT - Initialize Inventory with default values
function initializeInventory() {
  const bloodTypes = [
    ['A+', 42], ['A-', 8], ['B+', 38], ['B-', 12],
    ['AB+', 15], ['AB-', 5], ['O+', 67], ['O-', 22]
  ];

  bloodTypes.forEach(([type, qty]) => {
    const sql = `INSERT INTO inventory (bloodType, quantity, lastUpdated) 
                 VALUES (?, ?, NOW()) 
                 ON DUPLICATE KEY UPDATE quantity = quantity`;
    
    db.query(sql, [type, qty], (err) => {
      if (err) console.error(`Error initializing ${type}:`, err);
    });
  });
}

// ==================== SPAM DETECTION MIDDLEWARE ====================
async function checkSpam(req, res, next) {
  try {
    const content = JSON.stringify(req.body);
    const email = req.body.email || '';
    const name = req.body.name || req.body.fullName || '';
    
    const isSpam = await spamDetector.detectSpam(content, email, name);
    
    if (isSpam.isSpam) {
      // SQL QUERY #10: INSERT - Log spam attempt
      const sql = `INSERT INTO spam_log (timestamp, ip, endpoint, reason, confidence, data) 
                   VALUES (NOW(), ?, ?, ?, ?, ?)`;
      
      db.query(sql, [
        req.ip,
        req.path,
        isSpam.reason,
        isSpam.confidence,
        JSON.stringify(req.body)
      ]);
      
      return res.status(403).json({
        success: false,
        message: 'Spam detected. Request blocked.',
        reason: isSpam.reason,
        confidence: isSpam.confidence
      });
    }
    
    next();
  } catch (error) {
    console.error('Spam detection error:', error);
    next();
  }
}

// ==================== DONOR MANAGEMENT ====================

// Register new donor
app.post('/api/donors/register', checkSpam, (req, res) => {
  try {
    const { fullName, email, phone, bloodType, address, dateOfBirth } = req.body;
    
    if (!fullName || !email || !phone || !bloodType) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }
    
    // SQL QUERY #11: SELECT - Check if donor exists
    const checkSql = 'SELECT * FROM donors WHERE email = ?';
    
    db.query(checkSql, [email], (err, results) => {
      if (err) {
        return res.status(500).json({ success: false, message: 'Database error', error: err.message });
      }
      
      if (results.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Donor with this email already exists'
        });
      }
      
      const donor = {
        id: Date.now().toString(),
        fullName,
        email,
        phone,
        bloodType,
        address: address || '',
        dateOfBirth: dateOfBirth || null,
        registrationDate: new Date(),
        lastDonation: null,
        totalDonations: 0,
        status: 'active'
      };
      
      // SQL QUERY #12: INSERT - Add new donor
      const insertSql = `INSERT INTO donors (id, fullName, email, phone, bloodType, address, dateOfBirth, registrationDate, lastDonation, totalDonations, status) 
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      
      db.query(insertSql, [
        donor.id, donor.fullName, donor.email, donor.phone, donor.bloodType,
        donor.address, donor.dateOfBirth, donor.registrationDate,
        donor.lastDonation, donor.totalDonations, donor.status
      ], (err) => {
        if (err) {
          return res.status(500).json({ success: false, message: 'Database error', error: err.message });
        }
        
        res.json({
          success: true,
          message: 'Donor registered successfully',
          donor
        });
      });
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get all donors with search and filter
app.get('/api/donors', (req, res) => {
  const { bloodType, search } = req.query;
  
  // SQL QUERY #13: SELECT with WHERE and LIKE - Search donors
  let sql = 'SELECT * FROM donors WHERE 1=1';
  const params = [];
  
  if (bloodType) {
    sql += ' AND bloodType = ?';
    params.push(bloodType);
  }
  
  if (search) {
    sql += ' AND (fullName LIKE ? OR email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  
  sql += ' ORDER BY registrationDate DESC';
  
  db.query(sql, params, (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }
    
    res.json({
      success: true,
      donors: results,
      total: results.length
    });
  });
});

// Get donor by ID
app.get('/api/donors/:id', (req, res) => {
  // SQL QUERY #14: SELECT by Primary Key
  const sql = 'SELECT * FROM donors WHERE id = ?';
  
  db.query(sql, [req.params.id], (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }
    
    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found'
      });
    }
    
    res.json({
      success: true,
      donor: results[0]
    });
  });
});

// ==================== DONATION MANAGEMENT ====================

// Record new donation
app.post('/api/donations', checkSpam, (req, res) => {
  try {
    const { donorId, bloodType, quantity, notes } = req.body;
    
    if (!donorId || !bloodType || !quantity) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }
    
    // SQL QUERY #15: SELECT - Get donor details
    const getDonorSql = 'SELECT * FROM donors WHERE id = ?';
    
    db.query(getDonorSql, [donorId], (err, results) => {
      if (err || results.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor not found'
        });
      }
      
      const donor = results[0];
      
      // Check eligibility (last donation > 56 days ago)
      if (donor.lastDonation) {
        const daysSince = (new Date() - new Date(donor.lastDonation)) / (1000 * 60 * 60 * 24);
        if (daysSince < 56) {
          return res.status(400).json({
            success: false,
            message: `Donor must wait ${Math.ceil(56 - daysSince)} more days before next donation`
          });
        }
      }
      
      const donation = {
        id: Date.now().toString(),
        donorId,
        donorName: donor.fullName,
        bloodType,
        quantity: parseInt(quantity),
        date: new Date(),
        notes: notes || '',
        status: 'completed'
      };
      
      // SQL QUERY #16: INSERT - Add donation record
      const insertDonationSql = `INSERT INTO donations (id, donorId, donorName, bloodType, quantity, date, notes, status) 
                                  VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
      
      db.query(insertDonationSql, [
        donation.id, donation.donorId, donation.donorName, donation.bloodType,
        donation.quantity, donation.date, donation.notes, donation.status
      ], (err) => {
        if (err) {
          return res.status(500).json({ success: false, message: 'Database error', error: err.message });
        }
        
        // SQL QUERY #17: UPDATE - Update donor record
        const updateDonorSql = `UPDATE donors 
                                SET lastDonation = ?, totalDonations = totalDonations + 1 
                                WHERE id = ?`;
        
        db.query(updateDonorSql, [donation.date, donorId], (err) => {
          if (err) console.error('Error updating donor:', err);
        });
        
        // SQL QUERY #18: UPDATE - Update inventory
        const updateInventorySql = `UPDATE inventory 
                                     SET quantity = quantity + ?, lastUpdated = NOW() 
                                     WHERE bloodType = ?`;
        
        db.query(updateInventorySql, [parseInt(quantity), bloodType], (err) => {
          if (err) console.error('Error updating inventory:', err);
        });
        
        res.json({
          success: true,
          message: 'Donation recorded successfully',
          donation
        });
      });
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get all donations with filters
app.get('/api/donations', (req, res) => {
  const { bloodType, startDate, endDate } = req.query;
  
  // SQL QUERY #19: SELECT with date range filtering
  let sql = 'SELECT * FROM donations WHERE 1=1';
  const params = [];
  
  if (bloodType) {
    sql += ' AND bloodType = ?';
    params.push(bloodType);
  }
  
  if (startDate) {
    sql += ' AND date >= ?';
    params.push(startDate);
  }
  
  if (endDate) {
    sql += ' AND date <= ?';
    params.push(endDate);
  }
  
  sql += ' ORDER BY date DESC';
  
  db.query(sql, params, (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }
    
    res.json({
      success: true,
      donations: results,
      total: results.length
    });
  });
});

// ==================== INVENTORY MANAGEMENT ====================

// Get current inventory
app.get('/api/inventory', (req, res) => {
  // SQL QUERY #20: SELECT - Get all inventory
  const sql = 'SELECT * FROM inventory';
  
  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }
    
    // Convert array to object format
    const inventory = {};
    results.forEach(row => {
      inventory[row.bloodType] = row.quantity;
    });
    
    res.json({
      success: true,
      inventory
    });
  });
});

// Update inventory
app.put('/api/inventory/:bloodType', (req, res) => {
  const { bloodType } = req.params;
  const { quantity, operation } = req.body;
  
  let sql;
  const params = [];
  
  // SQL QUERY #21: UPDATE with conditional operations
  if (operation === 'add') {
    sql = `UPDATE inventory SET quantity = quantity + ?, lastUpdated = NOW() WHERE bloodType = ?`;
    params.push(parseInt(quantity), bloodType);
  } else if (operation === 'subtract') {
    sql = `UPDATE inventory SET quantity = GREATEST(0, quantity - ?), lastUpdated = NOW() WHERE bloodType = ?`;
    params.push(parseInt(quantity), bloodType);
  } else {
    sql = `UPDATE inventory SET quantity = ?, lastUpdated = NOW() WHERE bloodType = ?`;
    params.push(parseInt(quantity), bloodType);
  }
  
  db.query(sql, params, (err) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }
    
    // Get updated inventory
    db.query('SELECT * FROM inventory', (err, results) => {
      const inventory = {};
      results.forEach(row => {
        inventory[row.bloodType] = row.quantity;
      });
      
      res.json({
        success: true,
        inventory
      });
    });
  });
});

// ==================== BLOOD REQUEST MANAGEMENT ====================

// Create blood request
app.post('/api/requests', checkSpam, (req, res) => {
  try {
    const { hospital, bloodType, quantity, urgency, notes, contactPerson, contactPhone } = req.body;
    
    if (!hospital || !bloodType || !quantity || !urgency) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }
    
    const request = {
      id: Date.now().toString(),
      hospital,
      bloodType,
      quantity: parseInt(quantity),
      urgency,
      notes: notes || '',
      contactPerson: contactPerson || '',
      contactPhone: contactPhone || '',
      status: 'pending',
      requestDate: new Date(),
      completedDate: null
    };
    
    // SQL QUERY #22: INSERT - Create blood request
    const sql = `INSERT INTO requests (id, hospital, bloodType, quantity, urgency, notes, contactPerson, contactPhone, status, requestDate, completedDate) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.query(sql, [
      request.id, request.hospital, request.bloodType, request.quantity,
      request.urgency, request.notes, request.contactPerson, request.contactPhone,
      request.status, request.requestDate, request.completedDate
    ], (err) => {
      if (err) {
        return res.status(500).json({ success: false, message: 'Database error', error: err.message });
      }
      
      res.json({
        success: true,
        message: 'Blood request created successfully',
        request
      });
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get all requests with filters
app.get('/api/requests', (req, res) => {
  const { status, urgency, bloodType } = req.query;
  
  // SQL QUERY #23: SELECT with multiple WHERE conditions
  let sql = 'SELECT * FROM requests WHERE 1=1';
  const params = [];
  
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  
  if (urgency) {
    sql += ' AND urgency = ?';
    params.push(urgency);
  }
  
  if (bloodType) {
    sql += ' AND bloodType = ?';
    params.push(bloodType);
  }
  
  sql += ' ORDER BY requestDate DESC';
  
  db.query(sql, params, (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }
    
    res.json({
      success: true,
      requests: results,
      total: results.length
    });
  });
});

// Update request status
app.put('/api/requests/:id', (req, res) => {
  const { status } = req.body;
  
  // SQL QUERY #24: SELECT - Get request details
  const getSql = 'SELECT * FROM requests WHERE id = ?';
  
  db.query(getSql, [req.params.id], (err, results) => {
    if (err || results.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }
    
    const request = results[0];
    
    let updateSql = 'UPDATE requests SET status = ?';
    const params = [status];
    
    if (status === 'completed') {
      updateSql += ', completedDate = NOW()';
      
      // SQL QUERY #25: UPDATE - Deduct from inventory
      const deductSql = `UPDATE inventory 
                         SET quantity = GREATEST(0, quantity - ?), lastUpdated = NOW() 
                         WHERE bloodType = ?`;
      
      db.query(deductSql, [request.quantity, request.bloodType], (err) => {
        if (err) console.error('Error updating inventory:', err);
      });
    }
    
    updateSql += ' WHERE id = ?';
    params.push(req.params.id);
    
    // SQL QUERY #26: UPDATE - Update request status
    db.query(updateSql, params, (err) => {
      if (err) {
        return res.status(500).json({ success: false, message: 'Database error', error: err.message });
      }
      
      // Get updated request
      db.query(getSql, [req.params.id], (err, results) => {
        res.json({
          success: true,
          message: 'Request updated successfully',
          request: results[0]
        });
      });
    });
  });
});

// ==================== CAMPAIGN MANAGEMENT ====================

// Create campaign
app.post('/api/campaigns', checkSpam, (req, res) => {
  try {
    const { name, location, date, startTime, endTime, description, organizer } = req.body;
    
    if (!name || !location || !date) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }
    
    const campaign = {
      id: Date.now().toString(),
      name,
      location,
      date,
      startTime: startTime || null,
      endTime: endTime || null,
      description: description || '',
      organizer: organizer || '',
      status: 'upcoming',
      participants: 0,
      unitsCollected: 0,
      createdDate: new Date()
    };
    
    // SQL QUERY #27: INSERT - Create campaign
    const sql = `INSERT INTO campaigns (id, name, location, date, startTime, endTime, description, organizer, status, participants, unitsCollected, createdDate) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.query(sql, [
      campaign.id, campaign.name, campaign.location, campaign.date,
      campaign.startTime, campaign.endTime, campaign.description, campaign.organizer,
      campaign.status, campaign.participants, campaign.unitsCollected, campaign.createdDate
    ], (err) => {
      if (err) {
        return res.status(500).json({ success: false, message: 'Database error', error: err.message });
      }
      
      res.json({
        success: true,
        message: 'Campaign created successfully',
        campaign
      });
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get all campaigns
app.get('/api/campaigns', (req, res) => {
  const { status } = req.query;
  
  // SQL QUERY #28: SELECT campaigns with optional filter
  let sql = 'SELECT * FROM campaigns WHERE 1=1';
  const params = [];
  
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  
  sql += ' ORDER BY date DESC';
  
  db.query(sql, params, (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }
    
    res.json({
      success: true,
      campaigns: results,
      total: results.length
    });
  });
});

// ==================== SPAM LOG & ANALYTICS ====================

// Get spam log
app.get('/api/spam-log', (req, res) => {
  // SQL QUERY #29: SELECT with LIMIT
  const sql = 'SELECT * FROM spam_log ORDER BY timestamp DESC LIMIT 100';
  
  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error', error: err.message });
    }
    
    res.json({
      success: true,
      spamLog: results,
      total: results.length
    });
  });
});

// Get dashboard statistics - FIXED VERSION
app.get('/api/stats', (req, res) => {
  // SQL QUERY #30: COUNT() - Count total donors
  db.query('SELECT COUNT(*) as count FROM donors', (err, donorResults) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Database error' });
    }
    
    // SQL QUERY #31: COUNT() - Count total donations
    db.query('SELECT COUNT(*) as count FROM donations', (err, donationResults) => {
      if (err) donationResults = [{count: 0}];
      
      // SQL QUERY #32: COUNT with WHERE
      db.query('SELECT COUNT(*) as count FROM requests WHERE status = "pending"', (err, pendingResults) => {
        if (err) pendingResults = [{count: 0}];
        
        // SQL QUERY #33: COUNT with IN operator
        db.query('SELECT COUNT(*) as count FROM requests WHERE urgency IN ("urgent", "critical")', (err, urgentResults) => {
          if (err) urgentResults = [{count: 0}];
          
          // SQL QUERY #34: COUNT active campaigns
          db.query('SELECT COUNT(*) as count FROM campaigns WHERE status = "active"', (err, campaignResults) => {
            if (err) campaignResults = [{count: 0}];
            
            // SQL QUERY #35: SUM() inventory
            db.query('SELECT SUM(quantity) as total FROM inventory', (err, sumResults) => {
              if (err) sumResults = [{total: 0}];
              
              // SQL QUERY #36: SELECT all inventory
              db.query('SELECT * FROM inventory', (err, inventoryResults) => {
                if (err) inventoryResults = [];
                
                // SQL QUERY #37: COUNT spam blocks
                db.query('SELECT COUNT(*) as count FROM spam_log', (err, spamResults) => {
                  if (err) spamResults = [{count: 0}];
                  
                  const inventory = {};
                  inventoryResults.forEach(row => {
                    inventory[row.bloodType] = row.quantity;
                  });
                  
                  res.json({
                    success: true,
                    stats: {
                      totalDonors: donorResults[0].count,
                      totalDonations: donationResults[0].count,
                      pendingRequests: pendingResults[0].count,
                      urgentRequests: urgentResults[0].count,
                      activeCampaigns: campaignResults[0].count,
                      totalUnits: sumResults[0].total || 0,
                      inventory: inventory,
                      spamBlocked: spamResults[0].count
                    }
                  });
                });
              });
            });
          });
        });
      });
    });
  });
});

// Email validation
app.post('/api/validate-email', async (req, res) => {
  try {
    const { email, name, message } = req.body;
    
    const validation = await spamDetector.validateEmail(email, name, message);
    
    res.json({
      success: true,
      validation
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Validation error',
      error: error.message
    });
  }
});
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
  
  db.query('SELECT COUNT(*) as count FROM chat_logs', (err, countResults) => {
    if (err) countResults = [{ count: 0 }];
    analytics.totalChats = countResults[0].count;
    
    db.query(`SELECT intent, COUNT(*) as count 
              FROM chat_logs 
              GROUP BY intent`, (err, intentResults) => {
      if (!err) {
        intentResults.forEach(row => {
          analytics.intentDistribution[row.intent] = row.count;
        });
      }
      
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

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`🩸 LifeStream Blood Bank Server running on http://localhost:${PORT}`);
  console.log(`🛡️  AI Spam Detection: Active`);
  console.log(`💾 Database: MySQL (lifestream_db)`);
  console.log(`📊 SQL Queries: 37 different SQL operations implemented`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console       .log('\nShutting down server...');
  db.end((err) => {
    if (err) console.error('Error closing MySQL connection:', err);
    else console.log('MySQL connection closed.');
    process.exit(0);
  });
}); 