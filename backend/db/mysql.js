const mysql = require('mysql2/promise');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/db.log' })
  ]
});

// MySQL Configuration
const MYSQL_CONFIG = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'neurons',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
};

// Create connection pool
let pool = null;

const createPool = () => {
  pool = mysql.createPool(MYSQL_CONFIG);

  pool.on('error', (err) => {
    logger.error('MySQL pool error:', err);
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
      logger.warn('MySQL connection lost, reconnecting...');
      createPool();
    }
  });

  return pool;
};

const getPool = () => {
  if (!pool) {
    createPool();
  }
  return pool;
};

// Initialize database tables
const initDatabase = async () => {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    // Users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255),
        password_hash VARCHAR(255),
        preferences JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Threats table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS threats (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36),
        category VARCHAR(100) NOT NULL,
        severity VARCHAR(20) NOT NULL,
        confidence DECIMAL(5,4) NOT NULL,
        raw_text TEXT,
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_category (category),
        INDEX idx_severity (severity),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Community reports table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS community_reports (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36),
        threat_type VARCHAR(100),
        description TEXT,
        media_url VARCHAR(500),
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    logger.info('MySQL tables initialized');
  } finally {
    connection.release();
  }
};

// Query helpers (Mongoose-like interface)
const db = {
  // Users
  async createUser(userData) {
    const pool = getPool();
    const { v4: uuidv4 } = require('uuid');
    const id = uuidv4();
    const now = new Date();

    await pool.execute(
      `INSERT INTO users (id, email, name, password_hash, preferences, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, userData.email, userData.name || null, userData.password_hash || null,
       JSON.stringify(userData.preferences || {}), now, now]
    );

    return { _id: id, ...userData, createdAt: now, updatedAt: now };
  },

  async findUserByEmail(email) {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    return rows[0] ? { ...rows[0], _id: rows[0].id, preferences: JSON.parse(rows[0].preferences || '{}') } : null;
  },

  async findUserById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE id = ?',
      [id]
    );
    return rows[0] ? { ...rows[0], _id: rows[0].id, preferences: JSON.parse(rows[0].preferences || '{}') } : null;
  },

  async updateUser(id, updates) {
    const pool = getPool();
    const fields = [];
    const values = [];

    if (updates.name !== undefined) { fields.push('name = ?'); values.push(updates.name); }
    if (updates.preferences !== undefined) { fields.push('preferences = ?'); values.push(JSON.stringify(updates.preferences)); }
    if (updates.password_hash !== undefined) { fields.push('password_hash = ?'); values.push(updates.password_hash); }

    if (fields.length === 0) return null;

    fields.push('updated_at = ?');
    values.push(new Date());
    values.push(id);

    await pool.execute(
      `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    return this.findUserById(id);
  },

  // Threats
  async createThreat(threatData) {
    const pool = getPool();
    const { v4: uuidv4 } = require('uuid');
    const id = uuidv4();
    const now = new Date();

    await pool.execute(
      `INSERT INTO threats (id, user_id, category, severity, confidence, raw_text, metadata, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, threatData.user_id || null, threatData.category, threatData.severity,
       threatData.confidence, threatData.raw_text || null,
       JSON.stringify(threatData.metadata || {}), now]
    );

    return { _id: id, ...threatData, createdAt: now };
  },

  async findThreatsByUser(userId, options = {}) {
    const pool = getPool();
    const { limit = 50, offset = 0, sort = 'created_at', order = 'DESC' } = options;

    const [rows] = await pool.execute(
      `SELECT * FROM threats WHERE user_id = ? ORDER BY ${sort} ${order} LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );

    return rows.map(row => ({
      ...row,
      _id: row.id,
      metadata: JSON.parse(row.metadata || '{}'),
      confidence: parseFloat(row.confidence)
    }));
  },

  async countThreatsByUser(userId) {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT COUNT(*) as count FROM threats WHERE user_id = ?',
      [userId]
    );
    return rows[0].count;
  },

  // Community reports
  async createReport(reportData) {
    const pool = getPool();
    const { v4: uuidv4 } = require('uuid');
    const id = uuidv4();
    const now = new Date();

    await pool.execute(
      `INSERT INTO community_reports (id, user_id, threat_type, description, media_url, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, reportData.user_id || null, reportData.threat_type || null,
       reportData.description || null, reportData.media_url || null,
       reportData.status || 'pending', now]
    );

    return { _id: id, ...reportData, createdAt: now };
  },

  async findReports(options = {}) {
    const pool = getPool();
    const { limit = 50, offset = 0, status } = options;

    let query = 'SELECT * FROM community_reports';
    const params = [];

    if (status) {
      query += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [rows] = await pool.execute(query, params);
    return rows.map(row => ({ ...row, _id: row.id }));
  },

  // Generic query
  async query(sql, params = []) {
    const pool = getPool();
    const [rows] = await pool.execute(sql, params);
    return rows;
  },

  // Transaction support
  async transaction(callback) {
    const pool = getPool();
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      const result = await callback(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
};

// Connect function (for compatibility)
const connectDB = async () => {
  try {
    createPool();
    // Test connection
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();

    await initDatabase();

    logger.info('MySQL Connected');
    return { connection: { host: MYSQL_CONFIG.host } };
  } catch (error) {
    logger.error('MySQL connection failed:', error.message);
    if (process.env.NODE_ENV === 'production') {
      logger.warn('Starting without database connection');
      return null;
    }
    throw error;
  }
};

const closeDB = async () => {
  try {
    if (pool) {
      await pool.end();
      logger.info('MySQL connection pool closed');
    }
  } catch (error) {
    logger.error('Error closing MySQL:', error);
  }
};

module.exports = { connectDB, closeDB, db, getPool };