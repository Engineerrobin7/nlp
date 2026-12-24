const express = require('express');
const router = express.Router();
const Threat = require('../models/Threat');

// GET /api/v1/threats - Get threat history for user
router.get('/', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const { limit = 50, offset = 0 } = req.query;
    const threats = await Threat.findByUser(userId, {
      limit: parseInt(limit),
      offset: parseInt(offset),
      sort: 'created_at',
      order: 'DESC'
    });

    res.json({ success: true, data: threats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/v1/threats - Save a new threat record
router.post('/', async (req, res) => {
  try {
    const threat = await Threat.create(req.body);
    res.status(201).json({ success: true, data: threat });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Validation failed',
        details: Object.values(error.errors).map(e => e.message)
      });
    }
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/threats/stats - Get threat statistics for user
router.get('/stats', async (req, res) => {
  try {
    const userId = req.query.userId || req.headers['x-user-id'];
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const stats = await Threat.getStats(userId);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;