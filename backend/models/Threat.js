const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/mysql');

const VALID_CATEGORIES = [
  'bomb_threats',
  'death_threats',
  'extortion',
  'phishing',
  'financial_fraud',
  'malware',
  'harassment',
  'hoax_misinformation',
  'account_compromise',
  'unknown_threat',
];

const VALID_SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];

class Threat {
  static validate(threatData) {
    const errors = [];

    if (!threatData.text || !threatData.text.trim()) {
      errors.push('Threat text is required');
    }

    if (!VALID_CATEGORIES.includes(threatData.category)) {
      errors.push(`Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}`);
    }

    if (!VALID_SEVERITIES.includes(threatData.severity)) {
      errors.push(`Invalid severity. Must be one of: ${VALID_SEVERITIES.join(', ')}`);
    }

    let conf = threatData.confidence;
    if (typeof conf === 'number' && conf > 1 && conf <= 100) {
      conf = conf / 100;
      threatData.confidence = conf;
    }

    if (typeof conf !== 'number' || conf < 0 || conf > 1) {
      errors.push('Confidence must be a number between 0 and 1');
    }

    return errors;
  }

  static async create(threatData) {
    const errors = this.validate(threatData);
    if (errors.length > 0) {
      const error = new Error('Validation failed');
      error.errors = errors.reduce((acc, msg, i) => ({ ...acc, [i]: { message: msg } }), {});
      error.name = 'ValidationError';
      throw error;
    }

    const id = uuidv4();
    const now = new Date();

    const metadata = {
      isCriticalThreat: threatData.isCriticalThreat || false,
      rawText: threatData.rawText || threatData.text,
      cleanedText: threatData.cleanedText || threatData.text,
      context: threatData.context || {},
      createdAt: now,
    };

    await db.query(
      `INSERT INTO threats (id, user_id, category, severity, confidence, raw_text, metadata, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        threatData.userId || null,
        threatData.category,
        threatData.severity,
        threatData.confidence,
        threatData.text,
        JSON.stringify(metadata),
        now,
      ]
    );

    return {
      _id: id,
      ...threatData,
      metadata,
      createdAt: now
    };
  }

  static async findById(id) {
    const [rows] = await db.query(
      'SELECT * FROM threats WHERE id = ?',
      [id]
    );

    if (!rows[0]) return null;

    const row = rows[0];
    return {
      _id: row.id,
      text: row.raw_text,
      category: row.category,
      severity: row.severity,
      confidence: parseFloat(row.confidence),
      userId: row.user_id,
      metadata: JSON.parse(row.metadata || '{}'),
      createdAt: row.created_at,
    };
  }

  static async findByUser(userId, options = {}) {
    const { limit = 50, offset = 0, sort = 'created_at', order = 'DESC' } = options;

    const [rows] = await db.query(
      `SELECT * FROM threats WHERE user_id = ? ORDER BY ${sort} ${order} LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );

    return rows.map(row => ({
      _id: row.id,
      text: row.raw_text,
      category: row.category,
      severity: row.severity,
      confidence: parseFloat(row.confidence),
      userId: row.user_id,
      metadata: JSON.parse(row.metadata || '{}'),
      createdAt: row.created_at,
    }));
  }

  static async countByUser(userId) {
    const [rows] = await db.query(
      'SELECT COUNT(*) as count FROM threats WHERE user_id = ?',
      [userId]
    );
    return rows[0].count;
  }

  static async getStats(userId) {
    const threats = await this.findByUser(userId, { limit: 10000 });
    const total = threats.length;

    if (total === 0) return { total, critical: 0, high: 0, medium: 0, low: 0, info: 0 };

    const stats = { total, critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    threats.forEach(t => {
      if (t.severity in stats) stats[t.severity]++;
    });

    return stats;
  }
}

module.exports = Threat;