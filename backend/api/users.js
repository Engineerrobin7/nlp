const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Threat = require('../models/Threat');

// GET /api/v1/users/me
router.get('/me', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    // Remove password hash from response
    const { password_hash, ...userData } = user;
    res.json({ success: true, data: userData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/v1/users/preferences
router.post('/preferences', async (req, res) => {
  try {
    const { userId, preferences } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    const user = await User.update(userId, { preferences });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const { password_hash, ...userData } = user;
    res.json({ success: true, data: userData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/v1/users/register
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const existing = await User.findByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const user = await User.create({ email, password, name });
    const { password_hash, ...userData } = user;
    res.status(201).json({ success: true, data: userData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/v1/users/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await User.comparePassword(user, password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { password_hash, ...userData } = user;
    res.json({ success: true, data: userData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/users/stats
router.get('/stats', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    const stats = await User.getThreatStats(userId);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/users/history
router.get('/history', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    const { limit = 50, offset = 0 } = req.query;
    const history = await User.getThreatHistory(userId, {
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
    res.json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;