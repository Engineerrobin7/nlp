const express = require('express');
const router = express.Router();
const axios = require('axios');

// Import the classify_threat function from module_a_nlp
// This assumes module_a_nlp is accessible via the Node.js environment
let classifier = null;

async function getClassifier() {
  if (!classifier) {
    try {
      // Dynamic import for the Python classifier module
      // In production, this would be a Node.js wrapper or microservice
      classifier = await import('../models/fallback_classifier');
    } catch (error) {
      console.error('Failed to load classifier:', error);
      throw error;
    }
  }
  return classifier;
}

/**
 * POST /api/v1/classify
 * Classify a text message for threats
 */
router.post('/classify', async (req, res) => {
  try {
    const { text, context } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({
        error: 'Text parameter is required and must be a string',
      });
    }

    const Classifier = await getClassifier();
    const result = await Classifier.classifyThreat(text, context || {});

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Classification error:', error);
    res.status(500).json({
      success: false,
      error: 'Classification failed',
      message: error.message,
    });
  }
});

/**
 * POST /api/v1/batch-classify
 * Classify multiple texts in batch
 */
router.post('/batch-classify', async (req, res) => {
  try {
    const { texts, context } = req.body;

    if (!texts || !Array.isArray(texts)) {
      return res.status(400).json({
        error: 'Texts parameter is required and must be an array',
      });
    }

    const Classifier = await getClassifier();
    const results = await Promise.all(
      texts.map((text) =>
        Classifier.classifyThreat(text, context || {})
      )
    );

    res.json({
      success: true,
      data: results,
    });
  } catch (error) {
    console.error('Batch classification error:', error);
    res.status(500).json({
      success: false,
      error: 'Batch classification failed',
      message: error.message,
    });
  }
});

/**
 * GET /api/v1/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'neurons-backend',
    version: '1.0.0',
  });
});

module.exports = router;