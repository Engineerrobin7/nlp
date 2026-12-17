const express = require('express');
const router = express.Router();
const callAnalyzer = require('../services/callAnalyzer');

// POST /api/v1/calls/analyze
router.post('/analyze', async (req, res) => {
  try {
    const { audioData, context } = req.body;

    if (!audioData) {
      return res.status(400).json({
        error: 'Audio data is required',
      });
    }

    const result = await callAnalyzer.analyzeCallAudio({
      audioData,
      context,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Call analysis route error:', error);
    res.status(500).json({
      success: false,
      error: 'Call analysis failed',
      message: error.message,
    });
  }
});

// GET /api/v1/calls/health
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'call-analyzer',
    version: '2.0.0',
  });
});

module.exports = router;