// chatbot.js - Advanced AI Chatbot for Blood Bank Management System

class BloodBankChatbot {
  constructor(apiUrl) {
    this.apiUrl = apiUrl;
    this.conversationHistory = [];
    this.userContext = {};
    
    // Intent patterns with multiple variations
    this.intents = {
      greeting: {
        patterns: [
          /^(hi|hello|hey|greetings|good morning|good afternoon|good evening)/i,
          /^how are you/i,
          /^what'?s up/i
        ],
        responses: [
          "Hello! I'm the LifeStream AI assistant. How can I help you today?",
          "Hi there! I'm here to help with blood donation queries. What would you like to know?",
          "Welcome to LifeStream! Ask me anything about blood donation, inventory, or campaigns."
        ]
      },
      
      donation_eligibility: {
        patterns: [
          /can I (donate|give) blood/i,
          /am I eligible/i,
          /(eligibility|requirements) (for|to) donat/i,
          /who can donate/i,
          /donation (criteria|requirements)/i
        ],
        responses: [
          "To donate blood, you need to:\n• Be 18-65 years old\n• Weigh at least 50 kg\n• Be in good health\n• Have waited 56 days since last donation\n• Not have recent tattoos/piercings (within 6 months)\n\nWould you like to check your eligibility status?"
        ]
      },
      
      next_donation_date: {
        patterns: [
          /when can I donate (again|next)/i,
          /next donation date/i,
          /how long (until|before) I can donate/i,
          /waiting period/i,
          /donation interval/i
        ],
        handler: 'checkNextDonationDate'
      },
      
      blood_inventory: {
        patterns: [
          /(what|which) blood (type|group).*need/i,
          /(blood )?(inventory|stock|supply)/i,
          /blood.*available/i,
          /shortage/i,
          /(critical|urgent|low) blood/i
        ],
        handler: 'getInventoryStatus'
      },
      
      specific_blood_type: {
        patterns: [
          /(need|require|want).*(A\+|A-|B\+|B-|AB\+|AB-|O\+|O-)/i,
          /(A\+|A-|B\+|B-|AB\+|AB-|O\+|O-).*(available|need|stock)/i,
          /how much (A\+|A-|B\+|B-|AB\+|AB-|O\+|O-)/i
        ],
        handler: 'checkSpecificBloodType'
      },
      
      donation_process: {
        patterns: [
          /how (to|do I) donate/i,
          /donation process/i,
          /what happens when/i,
          /steps (to|for) donat/i,
          /procedure/i
        ],
        responses: [
          "The donation process is simple:\n\n1. **Registration** - Fill out a form with your details\n2. **Health Screening** - Quick medical check and questionnaire\n3. **Donation** - Takes about 10-15 minutes\n4. **Rest & Refreshments** - Relax for 10 minutes with snacks\n\nThe whole process takes about 45 minutes. Would you like to register now?"
        ]
      },
      
      campaigns: {
        patterns: [
          /(upcoming|next|future) campaign/i,
          /(blood )?donation (drive|event|camp)/i,
          /when.*campaign/i,
          /where.*donat.*event/i
        ],
        handler: 'getUpcomingCampaigns'
      },
      
      donation_benefits: {
        patterns: [
          /why (should I|donate)/i,
          /benefit.*donat/i,
          /what.*get.*donat/i,
          /advantage.*donat/i,
          /reason.*donate/i
        ],
        responses: [
          "Donating blood has many benefits:\n\n**Health Benefits:**\n• Free health screening\n• Reduces risk of heart disease\n• Burns calories (650 per donation)\n• Stimulates new blood cell production\n\n**Social Impact:**\n• Save up to 3 lives per donation\n• Help accident victims & surgical patients\n• Support cancer patients\n\n**Rewards:**\n• Earn points for each donation\n• Certificates of appreciation\n• Priority access when you need blood\n\nReady to make a difference?"
        ]
      },
      
      side_effects: {
        patterns: [
          /(side effect|after effect|risk)/i,
          /will it hurt/i,
          /is it (safe|dangerous|painful)/i,
          /what will I feel/i
        ],
        responses: [
          "Blood donation is very safe! You might experience:\n\n**During Donation:**\n• Slight pinch when needle goes in\n• No pain during the process\n\n**After Donation:**\n• Mild fatigue (temporary)\n• Slight bruising at needle site\n• Dizziness (rare, if you stand up too fast)\n\n**Prevention Tips:**\n• Drink plenty of water before and after\n• Eat a good meal beforehand\n• Rest for 10 minutes after donating\n• Avoid heavy exercise for 24 hours\n\nSerious complications are extremely rare. Any concerns?"
        ]
      },
      
      donation_frequency: {
        patterns: [
          /how often/i,
          /frequency.*donat/i,
          /how many times/i,
          /maximum.*year/i
        ],
        responses: [
          "**Donation Frequency Guidelines:**\n\n• **Whole Blood**: Every 56 days (8 weeks)\n• **Maximum per year**: 6 times\n• **Platelets**: Every 7 days, up to 24 times/year\n• **Plasma**: Every 28 days\n\nYour body fully replaces donated blood within 56 days. Would you like to schedule your next donation?"
        ]
      },
      
      blood_types_compatibility: {
        patterns: [
          /blood type compatibility/i,
          /who can (receive|give)/i,
          /universal donor/i,
          /which blood type/i,
          /compatible blood/i
        ],
        responses: [
          "**Blood Type Compatibility:**\n\n**Universal Donors:**\n• O- can donate to everyone\n• O+ can donate to all positive types\n\n**Universal Recipients:**\n• AB+ can receive from everyone\n• AB- can receive all negative types\n\n**Specific Compatibility:**\n• A+ → A+, AB+\n• A- → A+, A-, AB+, AB-\n• B+ → B+, AB+\n• B- → B+, B-, AB+, AB-\n• O+ → O+, A+, B+, AB+\n• O- → Everyone\n\nWhat's your blood type? I can tell you who you can help!"
        ]
      },
      
      preparation: {
        patterns: [
          /prepare.*donat/i,
          /what.*before.*donat/i,
          /what.*eat.*drink/i,
          /preparation/i,
          /tips.*before/i
        ],
        responses: [
          "**Pre-Donation Preparation:**\n\n**24 Hours Before:**\n• Drink 8-10 glasses of water\n• Get good sleep (7-8 hours)\n• Avoid alcohol\n\n**Day of Donation:**\n• Eat iron-rich breakfast (eggs, spinach, beans)\n• Drink 2-3 glasses of water\n• Avoid fatty foods\n• Wear comfortable clothing\n\n**Bring with you:**\n• Valid ID\n• List of current medications\n• Contact information\n\nThese tips ensure a smooth donation experience!"
        ]
      },
      
      after_donation_care: {
        patterns: [
          /after.*donat/i,
          /post.*donation/i,
          /what.*after/i,
          /care.*donation/i
        ],
        responses: [
          "**Post-Donation Care:**\n\n**Immediately After:**\n• Rest for 10-15 minutes\n• Drink juice/water\n• Eat snacks provided\n\n**First 24 Hours:**\n• Drink extra fluids (3-4 liters)\n• Avoid alcohol\n• Don't remove bandage for 5 hours\n• Avoid heavy lifting/exercise\n• Don't smoke for 1-2 hours\n\n**If You Feel Dizzy:**\n• Sit/lie down immediately\n• Elevate legs\n• Drink fluids\n• Call staff if persistent\n\n**Normal Recovery:**\n• Most donors feel fine within hours\n• Body replaces fluid in 24 hours\n• Full blood volume restored in 56 days\n\nAny specific concerns?"
        ]
      },
      
      emergency_blood: {
        patterns: [
          /emergency/i,
          /urgent.*need/i,
          /critical.*blood/i,
          /right now/i,
          /immediately/i
        ],
        handler: 'handleEmergency'
      },
      
      registration: {
        patterns: [
          /register/i,
          /sign up/i,
          /become.*donor/i,
          /join/i,
          /enroll/i
        ],
        responses: [
          "Great! Let's register you as a donor. I need a few details:\n\n1. Full Name\n2. Email Address\n3. Phone Number\n4. Blood Type\n5. Date of Birth\n6. Address\n\nYou can register directly through our donor management system. Would you like me to guide you there?"
        ]
      },
      
      contact: {
        patterns: [
          /contact/i,
          /phone.*number/i,
          /email.*address/i,
          /how.*reach/i,
          /location/i,
          /address/i
        ],
        responses: [
          "**Contact LifeStream Blood Bank:**\n\n📞 **Phone**: +91-XXXX-XXXXXX\n📧 **Email**: info@lifestream.org\n📍 **Address**: [Your Address Here]\n\n**Hours:**\n• Monday-Friday: 8 AM - 6 PM\n• Saturday: 9 AM - 4 PM\n• Sunday: Closed (Emergency only)\n\n**Emergency Hotline**: +91-XXXX-XXXXXX (24/7)\n\nHow else can I help you?"
        ]
      },
      
      rewards_points: {
        patterns: [
          /reward/i,
          /point.*system/i,
          /badge/i,
          /certificate/i,
          /leaderboard/i,
          /benefit.*donat/i
        ],
        handler: 'getRewardsInfo'
      },
      
      donation_count: {
        patterns: [
          /how many.*donat/i,
          /total.*donation/i,
          /my.*donation.*history/i,
          /donation.*record/i
        ],
        handler: 'getDonationHistory'
      },
      
      hospitals_need: {
        patterns: [
          /which hospital.*need/i,
          /hospital.*request/i,
          /where.*needed/i,
          /urgent.*hospital/i
        ],
        handler: 'getHospitalRequests'
      },
      
      myths_facts: {
        patterns: [
          /myth/i,
          /fact/i,
          /is it true/i,
          /misconception/i
        ],
        responses: [
          "**Blood Donation Myths vs Facts:**\n\n❌ **Myth**: It weakens you\n✅ **Fact**: Body replaces blood quickly, no long-term effects\n\n❌ **Myth**: It's painful\n✅ **Fact**: Just a small pinch, less painful than a vaccine\n\n❌ **Myth**: You can get diseases\n✅ **Fact**: All equipment is sterile & single-use, 100% safe\n\n❌ **Myth**: It takes hours\n✅ **Fact**: Entire process is 45 minutes, donation itself is 10 minutes\n\n❌ **Myth**: You can't donate if you have tattoos\n✅ **Fact**: Just wait 6 months after getting a tattoo\n\nAny specific myth you'd like me to bust?"
        ]
      },
      
      statistics: {
        patterns: [
          /statistic/i,
          /how many.*saved/i,
          /impact/i,
          /data/i,
          /number.*donation/i
        ],
        handler: 'getStatistics'
      },
      
      thankyou: {
        patterns: [
          /thank/i,
          /thanks/i,
          /appreciate/i,
          /grateful/i
        ],
        responses: [
          "You're very welcome! It's my pleasure to help. Remember, every blood donation saves up to 3 lives! 🩸❤️",
          "Happy to help! If you have more questions, I'm always here. Thank you for considering blood donation!",
          "My pleasure! Together we can make a difference. Have a great day! 😊"
        ]
      },
      
      goodbye: {
        patterns: [
          /bye/i,
          /goodbye/i,
          /see you/i,
          /talk later/i,
          /exit/i
        ],
        responses: [
          "Goodbye! Remember: Be a hero, donate blood! Come back anytime you have questions. 🩸",
          "Take care! Don't forget to stay hydrated and healthy. See you soon!",
          "Bye! Thank you for caring about saving lives. Feel free to return anytime!"
        ]
      }
    };
    
    // Follow-up question handlers
    this.followUpHandlers = {
      blood_type_info: this.handleBloodTypeFollowUp.bind(this),
      registration_info: this.handleRegistrationFollowUp.bind(this),
      campaign_interest: this.handleCampaignFollowUp.bind(this)
    };
  }
  
  // Main chat processing function
  async processMessage(message, userId = null) {
    this.conversationHistory.push({ role: 'user', message, timestamp: new Date() });
    
    // Extract blood types mentioned in message
    const bloodTypeMatch = message.match(/(A\+|A-|B\+|B-|AB\+|AB-|O\+|O-)/i);
    if (bloodTypeMatch) {
      this.userContext.bloodType = bloodTypeMatch[1].toUpperCase();
    }
    
    // Find matching intent
    let response = null;
    let matchedIntent = null;
    
    for (const [intentName, intent] of Object.entries(this.intents)) {
      for (const pattern of intent.patterns) {
        if (pattern.test(message)) {
          matchedIntent = intentName;
          
          if (intent.handler) {
            // Dynamic handler
            response = await this[intent.handler](message, userId);
          } else if (intent.responses) {
            // Static response (pick random)
            response = intent.responses[Math.floor(Math.random() * intent.responses.length)];
          }
          break;
        }
      }
      if (response) break;
    }
    
    // Fallback if no intent matched
    if (!response) {
      response = await this.handleFallback(message);
    }
    
    this.conversationHistory.push({ role: 'bot', message: response, timestamp: new Date() });
    
    return {
      response,
      intent: matchedIntent,
      context: this.userContext,
      suggestions: this.getSuggestions(matchedIntent)
    };
  }
  
  // Handler: Check next donation date
  async checkNextDonationDate(message, userId) {
    try {
      if (!userId) {
        return "I'd love to check when you can donate next! Could you please provide your donor ID or email address?";
      }
      
      const response = await fetch(`${this.apiUrl}/donors/${userId}`);
      const data = await response.json();
      
      if (!data.success || !data.donor) {
        return "I couldn't find your donor record. Have you registered with us yet?";
      }
      
      const donor = data.donor;
      
      if (!donor.lastDonation) {
        return `Welcome back! Since you haven't donated with us before, you can donate anytime! Would you like to schedule an appointment?`;
      }
      
      const lastDonation = new Date(donor.lastDonation);
      const nextEligible = new Date(lastDonation);
      nextEligible.setDate(nextEligible.getDate() + 56);
      
      const now = new Date();
      const daysUntil = Math.ceil((nextEligible - now) / (1000 * 60 * 60 * 24));
      
      if (daysUntil <= 0) {
        return `Great news! You're eligible to donate now. Your last donation was on ${lastDonation.toLocaleDateString()}. Would you like to schedule an appointment?`;
      } else {
        return `You'll be eligible to donate again on ${nextEligible.toLocaleDateString()} - that's in ${daysUntil} days. Your last donation was on ${lastDonation.toLocaleDateString()}. \n\nWould you like me to remind you when you're eligible?`;
      }
    } catch (error) {
      return "I'm having trouble accessing donor records right now. Please try again later or contact us directly.";
    }
  }
  
  // Handler: Get inventory status
  async getInventoryStatus(message, userId) {
    try {
      const response = await fetch(`${this.apiUrl}/inventory`);
      const data = await response.json();
      
      if (!data.success) {
        return "I'm having trouble checking inventory right now. Please try again.";
      }
      
      const inventory = data.inventory;
      const bloodTypes = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
      
      let urgentNeeds = [];
      let lowStock = [];
      let goodStock = [];
      
      bloodTypes.forEach(type => {
        const qty = inventory[type] || 0;
        if (qty < 10) urgentNeeds.push(`${type} (${qty} units)`);
        else if (qty < 20) lowStock.push(`${type} (${qty} units)`);
        else goodStock.push(`${type} (${qty} units)`);
      });
      
      let reply = "**Current Blood Inventory Status:**\n\n";

if (urgentNeeds.length > 0) {
  reply += `🚨 **CRITICAL NEED:**\n${urgentNeeds.join(", ")}\n\n`;
}

if (lowStock.length > 0) {
  reply += `⚠️ **LOW STOCK:**\n${lowStock.join(", ")}\n\n`;
}

if (goodStock.length > 0) {
  reply += `✅ **GOOD STOCK:**\n${goodStock.join(", ")}\n\n`;
}

if (urgentNeeds.length > 0) {
  reply += "We urgently need donations for the critical types. Can you help?";
} else {
  reply += "Inventory levels are stable. Thank you to all our donors!";
}

return reply;

    } catch (error) {
      return "I couldn't retrieve inventory data right now. Please try again later.";
    }
  }
  
  // Handler: Check specific blood type
  async checkSpecificBloodType(message, userId) {
    const bloodType = this.userContext.bloodType || message.match(/(A\+|A-|B\+|B-|AB\+|AB-|O\+|O-)/i)?.[1];
    
    if (!bloodType) {
      return "Which blood type would you like to check? (e.g., A+, O-, AB+)";
    }
    
    try {
      const response = await fetch(`${this.apiUrl}/inventory`);
      const data = await response.json();
      
      const quantity = data.inventory[bloodType] || 0;
      const status = quantity < 10 ? '🚨 CRITICALLY LOW' : 
                     quantity < 20 ? '⚠️ LOW STOCK' : 
                     '✅ GOOD STOCK';
      
      let reply = `**${bloodType} Blood Status:**\n\n`;
      reply += `${status}\n`;
      reply += `Current Stock: **${quantity} units**\n\n`;
      
      if (quantity < 10) {
        reply += `We urgently need ${bloodType} donations! `;
      } else if (quantity < 20) {
        reply += `We could use more ${bloodType} donations. `;
      } else {
        reply += `We have adequate ${bloodType} supply. `;
      }
      
      reply += `\n\nWould you like to know which hospitals need ${bloodType} right now?`;
      
      return reply;
    } catch (error) {
      return "I couldn't check the inventory right now. Please try again.";
    }
  }
  
  // Handler: Get upcoming campaigns
  async getUpcomingCampaigns(message, userId) {
    try {
      const response = await fetch(`${this.apiUrl}/campaigns?status=upcoming`);
      const data = await response.json();
      
      if (!data.success || data.campaigns.length === 0) {
        return "We don't have any upcoming campaigns scheduled right now. Check back soon or follow us on social media for updates!";
      }
      
      let reply = "**Upcoming Blood Donation Campaigns:**\n\n";
      
      data.campaigns.slice(0, 5).forEach((campaign, index) => {
        const date = new Date(campaign.date).toLocaleDateString();
        reply += `${index + 1}. **${campaign.name}**\n`;
        reply += `   📅 ${date}`;
        if (campaign.startTime) reply += ` at ${campaign.startTime}`;
        reply += `\n`;
        reply += `   📍 ${campaign.location}\n`;
        if (campaign.organizer) reply += `   👤 Organized by: ${campaign.organizer}\n`;
        reply += `\n`;
      });
      
      reply += "Would you like to participate in any of these campaigns?";
      
      return reply;
    } catch (error) {
      return "I couldn't retrieve campaign information right now. Please check our website or contact us directly.";
    }
  }
  
  // Handler: Emergency blood requests
  async handleEmergency(message, userId) {
    const bloodType = this.userContext.bloodType || message.match(/(A\+|A-|B\+|B-|AB\+|AB-|O\+|O-)/i)?.[1];
    
    let response = "🚨 **EMERGENCY BLOOD REQUEST** 🚨\n\n";
    response += "I understand this is urgent. Here's what you can do:\n\n";
    response += "1. **Call our 24/7 Emergency Hotline:**\n   📞 +91-XXXX-XXXXXX\n\n";
    response += "2. **Send urgent request:**\n   📧 emergency@lifestream.org\n\n";
    
    if (bloodType) {
      response += `3. **Checking ${bloodType} availability...**\n`;
      
      try {
        const invResponse = await fetch(`${this.apiUrl}/inventory`);
        const invData = await invResponse.json();
        const quantity = invData.inventory[bloodType] || 0;
        
        if (quantity > 0) {
          response += `   ✅ We have ${quantity} units of ${bloodType} available!\n\n`;
        } else {
          response += `   ⚠️ ${bloodType} is currently out of stock. We're contacting donors now.\n\n`;
        }
      } catch (error) {
        response += `   ⚠️ Unable to check inventory - please call immediately.\n\n`;
      }
    }
    
    response += "Our emergency team will respond within 15 minutes. Stay calm and call us now!";
    
    return response;
  }
  
  // Handler: Rewards and points information
  async getRewardsInfo(message, userId) {
    let response = "**🏆 LifeStream Donor Rewards Program:**\n\n";
    response += "**Points System:**\n";
    response += "• Each donation: 100 points\n";
    response += "• Emergency donation: 200 points\n";
    response += "• Referral: 50 points\n";
    response += "• Campaign participation: 150 points\n\n";
    
    response += "**Badges & Achievements:**\n";
    response += "🥉 Bronze Donor (3 donations)\n";
    response += "🥈 Silver Donor (10 donations)\n";
    response += "🥇 Gold Donor (25 donations)\n";
    response += "💎 Platinum Donor (50 donations)\n";
    response += "👑 Lifetime Hero (100+ donations)\n\n";
    
    response += "**Rewards:**\n";
    response += "• Priority blood access for you & family\n";
    response += "• Free health checkups\n";
    response += "• Certificates of appreciation\n";
    response += "• Featured on our donor wall\n";
    response += "• Exclusive donor events\n\n";
    
    if (userId) {
      try {
        const donorResponse = await fetch(`${this.apiUrl}/donors/${userId}`);
        const donorData = await donorResponse.json();
        
        if (donorData.success && donorData.donor) {
          const donations = donorData.donor.totalDonations || 0;
          const points = donations * 100;
          
          response += `**Your Stats:**\n`;
          response += `• Total Donations: ${donations}\n`;
          response += `• Points: ${points}\n`;
          response += `• Current Badge: ${this.getBadge(donations)}\n\n`;
          
          const nextMilestone = this.getNextMilestone(donations);
          if (nextMilestone) {
            response += `Next milestone: ${nextMilestone.badge} (${nextMilestone.remaining} more donations)`;
          }
        }
      } catch (error) {
        response += "Sign in to see your personal rewards!";
      }
    } else {
      response += "Register as a donor to start earning rewards!";
    }
    
    return response;
  }
  
  // Handler: Donation history
  async getDonationHistory(message, userId) {
    if (!userId) {
      return "I'd need your donor ID to check your donation history. Would you like to log in?";
    }
    
    try {
      const donorResponse = await fetch(`${this.apiUrl}/donors/${userId}`);
      const donorData = await donorResponse.json();
      
      if (!donorData.success) {
        return "I couldn't find your donor record. Have you registered?";
      }
      
      const donor = donorData.donor;
      const donations = donor.totalDonations || 0;
      const lastDonation = donor.lastDonation ? new Date(donor.lastDonation).toLocaleDateString() : 'Never';
      
      let response = `**Your Donation History:**\n\n`;
      response += `👤 Name: ${donor.fullName}\n`;
      response += `🩸 Blood Type: ${donor.bloodType}\n`;
      response += `📊 Total Donations: ${donations}\n`;
      response += `📅 Last Donation: ${lastDonation}\n`;
      response += `🏆 Current Badge: ${this.getBadge(donations)}\n`;
      response += `⭐ Points: ${donations * 100}\n\n`;
      
      if (donations > 0) {
        const livesSaved = donations * 3;
        response += `💝 You've helped save approximately **${livesSaved} lives**!\n\n`;
        response += "Thank you for being a hero! 🦸‍♂️";
      } else {
        response += "Start your donation journey today and save lives!";
      }
      
      return response;
    } catch (error) {
      return "I couldn't retrieve your history right now. Please try again later.";
    }
  }
  
  // Handler: Hospital requests
  async getHospitalRequests(message, userId) {
    try {
      const response = await fetch(`${this.apiUrl}/requests?status=pending&urgency=urgent`);
      const data = await response.json();
      
      if (!data.success || data.requests.length === 0) {
        return "Great news! No urgent hospital requests at the moment. But regular donations are always needed to maintain our inventory.";
      }
      
      let reply = "**Urgent Hospital Blood Requests:**\n\n";
      
      data.requests.slice(0, 5).forEach((request, index) => {
        reply += `${index + 1}. **${request.hospital}**\n`;
        reply += `   Needs: ${request.quantity} units of ${request.bloodType}\n`;
        reply += `   Urgency: ${request.urgency.toUpperCase()}\n`;
        if (request.contactPerson) reply += `   Contact: ${request.contactPerson}\n`;
        reply += `\n`;
      });
      
      reply += "Can you help fulfill any of these urgent requests? Every donation saves lives!";
      
      return reply;
    } catch (error) {
      return "I couldn't retrieve hospital requests right now. Please call our helpline for urgent needs.";
    }
  }
  
  // Handler: Statistics
  async getStatistics(message, userId) {
    try {
      const response = await fetch(`${this.apiUrl}/stats`);
      const data = await response.json();
      
      if (!data.success) {
        return "I couldn't retrieve statistics right now.";
      }
      
      const stats = data.stats;
      const livesSaved = stats.totalDonations * 3;
      
      let reply = "**📊 LifeStream Impact Statistics:**\n\n";
      reply += `👥 Total Donors: **${stats.totalDonors}**\n`;
      reply += `🩸 Total Donations: **${stats.totalDonations}**\n`;
      reply += `💝 Lives Saved: **~${livesSaved}**\n`;
      reply += `📦 Current Inventory: **${stats.totalUnits} units**\n`;
      reply += `🏥 Pending Requests: **${stats.pendingRequests}**\n`;
      reply += `🎪 Active Campaigns: **${stats.activeCampaigns}**\n`;
      reply += `🛡️ Spam Blocked: **${stats.spamBlocked}**\n\n`;
      reply += "Together, we're making a difference! Want to be part of these numbers?";
      
      return reply;
    } catch (error) {
      return "I couldn't retrieve statistics right now. Please try again later.";
    }
  }
  
  // Handler: Fallback for unmatched messages
  async handleFallback(message) {
    // Try keyword matching for fallback
    if (message.match(/help|assist|support/i)) {
      return "I'm here to help! I can answer questions about:\n\n• Blood donation eligibility & process\n• Inventory status & blood needs\n• Upcoming campaigns & events\n• Your donation history & rewards\n• Hospital requests\n• Health & safety information\n• Registration process\n\nWhat would you like to know?";
    }
    
    if (message.match(/schedule|appointment|book/i)) {
      return "To schedule a donation appointment:\n\n1. Visit our donor management section\n2. Choose a convenient date & time\n3. Select your preferred location\n\nOr I can check upcoming campaigns for walk-in donations. What works better for you?";
    }
    
    if (message.match(/certificate|proof/i)) {
      return "After each donation, you'll receive:\n• Digital certificate via email\n• Physical certificate on request\n• Donation record in your profile\n\nYou can download certificates anytime from your donor dashboard!";
    }
    
    // General fallback
    return "I'm not sure I understood that correctly. Could you rephrase your question? I can help with:\n\n• Donation eligibility & process\n• Blood inventory status\n• Campaign information\n• Rewards & points\n• Hospital needs\n• Health guidelines\n\nWhat would you like to know?";
  }
  
  // Follow-up handlers
  handleBloodTypeFollowUp(response, userInput) {
    if (userInput.match(/yes|sure|okay|tell me/i)) {
      return this.checkSpecificBloodType(userInput);
    }
    return null;
  }
  
  handleRegistrationFollowUp(response, userInput) {
    if (userInput.match(/yes|sure|okay|register/i)) {
      return "Great! You can register at our donor management page. Would you like me to guide you through the process?";
    }
    return null;
  }
  
  handleCampaignFollowUp(response, userInput) {
    if (userInput.match(/yes|interested|sure/i)) {
      return "Excellent! I'll note your interest. Would you like to receive notifications about upcoming campaigns via email or SMS?";
    }
    return null;
  }
  
  // Helper: Get badge based on donations
  getBadge(donations) {
    if (donations >= 100) return "👑 Lifetime Hero";
    if (donations >= 50) return "💎 Platinum Donor";
    if (donations >= 25) return "🥇 Gold Donor";
    if (donations >= 10) return "🥈 Silver Donor";
    if (donations >= 3) return "🥉 Bronze Donor";
    return "⭐ New Donor";
  }
  
  // Helper: Get next milestone
  getNextMilestone(donations) {
    const milestones = [
      { threshold: 3, badge: "🥉 Bronze Donor" },
      { threshold: 10, badge: "🥈 Silver Donor" },
      { threshold: 25, badge: "🥇 Gold Donor" },
      { threshold: 50, badge: "💎 Platinum Donor" },
      { threshold: 100, badge: "👑 Lifetime Hero" }
    ];
    
    for (const milestone of milestones) {
      if (donations < milestone.threshold) {
        return {
          badge: milestone.badge,
          remaining: milestone.threshold - donations
        };
      }
    }
    
    return null;
  }
  
  // Helper: Get contextual suggestions
  getSuggestions(intent) {
    const suggestions = {
      greeting: ["Check blood inventory", "Find campaigns near me", "When can I donate next?"],
      donation_eligibility: ["How to prepare for donation?", "What's the donation process?", "Check my eligibility"],
      blood_inventory: ["Which hospitals need blood?", "Check specific blood type", "Emergency blood needed"],
      campaigns: ["Register for campaign", "View all campaigns", "Campaign near me"],
      rewards_points: ["My donation history", "Check my points", "View leaderboard"],
      emergency_blood: ["Call emergency hotline", "Check inventory now", "Contact hospitals"],
      default: ["How can I donate?", "Blood inventory status", "Upcoming campaigns", "My rewards"]
    };
    
    return suggestions[intent] || suggestions.default;
  }
  
  // Get conversation history
  getHistory() {
    return this.conversationHistory;
  }
  
  // Clear conversation history
  clearHistory() {
    this.conversationHistory = [];
    this.userContext = {};
  }
}

// Export for use in Node.js or browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BloodBankChatbot };
}