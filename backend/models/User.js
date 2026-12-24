const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const { db } = require('../db/mysql');

class User {
  static async create(userData) {
    const { email, password, name, preferences } = userData;
    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    const defaultPreferences = {
      theme: 'light',
      notifications: true,
      scanning: true,
    };

    const defaultSettings = {
      backendType: 'auto',
      confidenceThreshold: 0.35,
      urlFlagsEnabled: true,
      obfuscationDetection: true,
      urgencyDetection: true,
    };

    return db.createUser({
      email: email.toLowerCase().trim(),
      password_hash: passwordHash,
      name: name?.trim() || null,
      preferences: { ...defaultPreferences, ...preferences },
    });
  }

  static async findByEmail(email) {
    return db.findUserByEmail(email?.toLowerCase().trim());
  }

  static async findById(id) {
    return db.findUserById(id);
  }

  static async update(id, updates) {
    const { password, preferences, ...otherUpdates } = updates;
    const updateData = { ...otherUpdates };

    if (password) {
      updateData.password_hash = await bcrypt.hash(password, 10);
    }
    if (preferences) {
      updateData.preferences = preferences;
    }

    return db.updateUser(id, updateData);
  }

  static async recordThreatAnalysis(userId, threatData) {
    return db.createThreat({
      user_id: userId,
      category: threatData.category,
      severity: threatData.severity,
      confidence: threatData.confidence,
      raw_text: threatData.text,
      metadata: threatData.metadata || {},
    });
  }

  static async getThreatStats(userId) {
    const threats = await db.findThreatsByUser(userId, { limit: 10000 });
    const total = threats.length;

    if (total === 0) return { total, critical: 0, high: 0, medium: 0, low: 0, info: 0 };

    const stats = { total, critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    threats.forEach(t => {
      if (t.severity in stats) stats[t.severity]++;
    });

    return stats;
  }

  static async getThreatHistory(userId, options = {}) {
    return db.findThreatsByUser(userId, options);
  }

  static async comparePassword(user, password) {
    if (!user?.password_hash) return false;
    return bcrypt.compare(password, user.password_hash);
  }
}

module.exports = User;