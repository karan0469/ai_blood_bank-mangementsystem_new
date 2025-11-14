// spamDetector.js - AI-powered Spam Detection System

class SpamDetector {
  constructor() {
    // Spam keywords and patterns
    this.spamKeywords = [
      'viagra', 'cialis', 'pharmacy', 'pills', 'weight loss', 'bitcoin',
      'cryptocurrency', 'investment opportunity', 'make money fast',
      'click here now', 'limited time offer', 'act now', 'free money',
      'winner', 'congratulations you won', 'claim your prize',
      'nigerian prince', 'inheritance', 'million dollars', 'bank transfer',
      'verify your account', 'suspended account', 'urgent action required',
      'casino', 'gambling', 'poker', 'lottery', 'slots'
    ];
    
    // Suspicious patterns (regular expressions)
    this.suspiciousPatterns = [
      /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, // Credit card numbers
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, // Multiple emails
      /https?:\/\/(bit\.ly|tinyurl|goo\.gl)/gi, // URL shorteners
      /\$\d+[,\d]*\.?\d*/g, // Large money amounts
      /\b(click|buy|order|subscribe)\s+(here|now)\b/gi,
      /\b(100%|guaranteed|risk[\s-]?free)\b/gi
    ];
    
    // Common spam email domains
    this.spamDomains = [
      'tempmail.com', 'throwaway.email', '10minutemail.com',
      'guerrillamail.com', 'mailinator.com', 'trashmail.com'
    ];
    
    // Rate limiting tracking
    this.requestTracker = new Map();
    this.rateLimitWindow = 60000; // 1 minute
    this.maxRequestsPerWindow = 5;
  }
  
  /**
   * Main spam detection function
   */
  async detectSpam(content, email = '', name = '') {
    const results = {
      isSpam: false,
      confidence: 0,
      reason: '',
      details: []
    };
    
    // 1. Check rate limiting
    const rateLimitCheck = this.checkRateLimit(email);
    if (rateLimitCheck.isLimited) {
      results.isSpam = true;
      results.confidence = 0.95;
      results.reason = 'Rate limit exceeded';
      results.details.push(`Too many requests: ${rateLimitCheck.count} in ${this.rateLimitWindow/1000}s`);
      return results;
    }
    
    // 2. Check email validity
    const emailCheck = this.checkEmail(email);
    if (!emailCheck.isValid) {
      results.confidence += 0.3;
      results.details.push(`Invalid email: ${emailCheck.reason}`);
    }
    
    // 3. Check for spam keywords
    const keywordCheck = this.checkKeywords(content);
    if (keywordCheck.found) {
      results.confidence += 0.4;
      results.details.push(`Spam keywords detected: ${keywordCheck.keywords.join(', ')}`);
    }
    
    // 4. Check for suspicious patterns
    const patternCheck = this.checkPatterns(content);
    if (patternCheck.found) {
      results.confidence += 0.3;
      results.details.push(`Suspicious patterns: ${patternCheck.patterns.join(', ')}`);
    }
    
    // 5. Check content quality
    const qualityCheck = this.checkContentQuality(content, name);
    if (qualityCheck.isLowQuality) {
      results.confidence += 0.2;
      results.details.push(`Low quality content: ${qualityCheck.reason}`);
    }
    
    // 6. Check for excessive capitalization
    const capsCheck = this.checkExcessiveCaps(content);
    if (capsCheck.excessive) {
      results.confidence += 0.15;
      results.details.push('Excessive capitalization detected');
    }
    
    // 7. Check for excessive special characters
    const specialCharsCheck = this.checkSpecialCharacters(content);
    if (specialCharsCheck.excessive) {
      results.confidence += 0.15;
      results.details.push('Excessive special characters');
    }
    
    // 8. Check for duplicate content
    const duplicateCheck = this.checkDuplicates(content);
    if (duplicateCheck.isDuplicate) {
      results.confidence += 0.25;
      results.details.push('Duplicate/repetitive content detected');
    }
    
    // Determine if spam based on confidence threshold
    results.confidence = Math.min(results.confidence, 1.0);
    results.isSpam = results.confidence >= 0.6;
    
    if (results.isSpam) {
      results.reason = results.details[0] || 'Multiple spam indicators detected';
    }
    
    return results;
  }
  
  /**
   * Rate limiting check
   */
  checkRateLimit(identifier) {
    const now = Date.now();
    
    if (!this.requestTracker.has(identifier)) {
      this.requestTracker.set(identifier, [now]);
      return { isLimited: false, count: 1 };
    }
    
    const requests = this.requestTracker.get(identifier);
    
    // Remove old requests outside the window
    const recentRequests = requests.filter(time => now - time < this.rateLimitWindow);
    
    if (recentRequests.length >= this.maxRequestsPerWindow) {
      return { isLimited: true, count: recentRequests.length };
    }
    
    recentRequests.push(now);
    this.requestTracker.set(identifier, recentRequests);
    
    return { isLimited: false, count: recentRequests.length };
  }
  
  /**
   * Email validation and spam check
   */
  checkEmail(email) {
    if (!email) {
      return { isValid: false, reason: 'No email provided' };
    }
    
    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { isValid: false, reason: 'Invalid email format' };
    }
    
    // Check against spam domains
    const domain = email.split('@')[1]?.toLowerCase();
    if (this.spamDomains.some(spamDomain => domain.includes(spamDomain))) {
      return { isValid: false, reason: 'Temporary/disposable email domain' };
    }
    
    // Check for suspicious email patterns
    if (/\d{6,}/.test(email)) {
      return { isValid: false, reason: 'Suspicious number pattern in email' };
    }
    
    return { isValid: true };
  }
  
  /**
   * Check for spam keywords
   */
  checkKeywords(content) {
    const lowerContent = content.toLowerCase();
    const foundKeywords = [];
    
    for (const keyword of this.spamKeywords) {
      if (lowerContent.includes(keyword)) {
        foundKeywords.push(keyword);
      }
    }
    
    return {
      found: foundKeywords.length > 0,
      keywords: foundKeywords,
      count: foundKeywords.length
    };
  }
  
  /**
   * Check for suspicious patterns
   */
  checkPatterns(content) {
    const foundPatterns = [];
    
    for (const pattern of this.suspiciousPatterns) {
      if (pattern.test(content)) {
        foundPatterns.push(pattern.toString());
      }
    }
    
    // Check for excessive URLs
    const urlCount = (content.match(/https?:\/\//g) || []).length;
    if (urlCount > 3) {
      foundPatterns.push('Multiple URLs');
    }
    
    return {
      found: foundPatterns.length > 0,
      patterns: foundPatterns
    };
  }
  
  /**
   * Check content quality
   */
  checkContentQuality(content, name) {
    // Too short
    if (content.length < 10) {
      return { isLowQuality: true, reason: 'Content too short' };
    }
    
    // Too long (potential spam)
    if (content.length > 5000) {
      return { isLowQuality: true, reason: 'Content excessively long' };
    }
    
    // Check for gibberish (too many consonants in a row)
    const gibberishPattern = /[bcdfghjklmnpqrstvwxyz]{7,}/gi;
    if (gibberishPattern.test(content)) {
      return { isLowQuality: true, reason: 'Gibberish detected' };
    }
    
    // Name mismatch with content
    if (name && content.toLowerCase().includes(name.toLowerCase())) {
      // Check if name appears too many times
      const nameCount = (content.toLowerCase().match(new RegExp(name.toLowerCase(), 'g')) || []).length;
      if (nameCount > 5) {
        return { isLowQuality: true, reason: 'Excessive name repetition' };
      }
    }
    
    return { isLowQuality: false };
  }
  
  /**
   * Check for excessive capitalization
   */
  checkExcessiveCaps(content) {
    const letters = content.replace(/[^a-zA-Z]/g, '');
    if (letters.length === 0) return { excessive: false };
    
    const capitals = content.replace(/[^A-Z]/g, '');
    const ratio = capitals.length / letters.length;
    
    return {
      excessive: ratio > 0.5 && letters.length > 20,
      ratio
    };
  }
  
  /**
   * Check for excessive special characters
   */
  checkSpecialCharacters(content) {
    const specialChars = content.replace(/[a-zA-Z0-9\s]/g, '');
    const ratio = specialChars.length / content.length;
    
    return {
      excessive: ratio > 0.3,
      ratio
    };
  }
  
  /**
   * Check for duplicate/repetitive content
   */
  checkDuplicates(content) {
    const words = content.toLowerCase().split(/\s+/);
    
    // Check for word repetition
    const wordFrequency = {};
    let maxFrequency = 0;
    
    for (const word of words) {
      if (word.length > 3) { // Only count words longer than 3 chars
        wordFrequency[word] = (wordFrequency[word] || 0) + 1;
        maxFrequency = Math.max(maxFrequency, wordFrequency[word]);
      }
    }
    
    const isDuplicate = maxFrequency > Math.max(words.length * 0.2, 5);
    
    return { isDuplicate };
  }
  
  /**
   * Validate email specifically (can be called separately)
   */
  async validateEmail(email, name = '', message = '') {
    const emailCheck = this.checkEmail(email);
    const content = `${name} ${message}`;
    const spamCheck = await this.detectSpam(content, email, name);
    
    return {
      email,
      isValid: emailCheck.isValid,
      isSpam: spamCheck.isSpam,
      confidence: spamCheck.confidence,
      reason: emailCheck.isValid ? spamCheck.reason : emailCheck.reason,
      details: spamCheck.details
    };
  }
  
  /**
   * Clear old rate limit entries
   */
  cleanupRateLimits() {
    const now = Date.now();
    
    for (const [identifier, requests] of this.requestTracker.entries()) {
      const recentRequests = requests.filter(time => now - time < this.rateLimitWindow);
      
      if (recentRequests.length === 0) {
        this.requestTracker.delete(identifier);
      } else {
        this.requestTracker.set(identifier, recentRequests);
      }
    }
  }
}

// Cleanup rate limits every 5 minutes
setInterval(() => {
  const detector = new SpamDetector();
  detector.cleanupRateLimits();
}, 5 * 60 * 1000);

module.exports = { SpamDetector };