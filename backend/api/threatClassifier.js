const express = require('express');
const router = express.Router();
const { classifyThreat, batchClassify, healthCheck, readyCheck } = require('../services/mlClient');
const { body, validationResult } = require('express-validator');

/**
 * Validation middleware
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

/**
 * GET /api/v1/classify/health
 * ML server health check
 */
router.get('/health', async (req, res) => {
  try {
    const health = await healthCheck();
    const statusCode = health.healthy ? 200 : 503;
    res.status(statusCode).json({
      success: health.healthy,
      data: health
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: 'Health check failed',
      message: error.message
    });
  }
});

/**
 * GET /api/v1/classify/ready
 * ML server readiness check
 */
router.get('/ready', async (req, res) => {
  try {
    const ready = await readyCheck();
    const statusCode = ready.ready ? 200 : 503;
    res.status(statusCode).json({
      success: ready.ready,
      data: ready
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: 'Readiness check failed',
      message: error.message
    });
  }
});

/**
 * POST /api/v1/classify/classify
 * Classify a single text for threats
 */
router.post('/classify',
  [
    body('text').isString().trim().notEmpty().withMessage('Text is required and must be a non-empty string'),
    body('text').isLength({ max: 50000 }).withMessage('Text must not exceed 50000 characters'),
    body('context').optional().isObject().withMessage('Context must be an object'),
    body('context.source_type').optional().isIn(['sms', 'email', 'whatsapp', 'ocr', 'audio', 'unknown']).withMessage('Invalid source_type'),
    body('context.url_flags').optional().isArray().withMessage('url_flags must be an array'),
    body('context.sender_metadata').optional().isObject(),
    body('context.extracted_text_source').optional().isString(),
  ],
  validate,
  async (req, res) => {
    try {
      const { text, context } = req.body;

      const result = await classifyThreat(text, context || {});

      // Add request metadata
      result._meta = {
        requestId: req.id,
        timestamp: new Date().toISOString()
      };

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      // Handle ML client errors
      if (error.response) {
        // ML server returned an error
        const status = error.response.status;
        const message = error.response.data?.error || 'Classification failed';

        if (status === 413) {
          return res.status(413).json({ success: false, error: 'Request too large' });
        }
        if (status === 400) {
          return res.status(400).json({ success: false, error: message });
        }
        if (status === 503) {
          return res.status(503).json({
            success: false,
            error: 'Classification service temporarily unavailable'
          });
        }
        return res.status(502).json({
          success: false,
          error: 'Classification service error',
          message: message
        });
      }

      // Network/timeout errors
      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        return res.status(503).json({
          success: false,
          error: 'Classification service unavailable',
          message: 'Unable to connect to ML server'
        });
      }

      // Unknown errors
      console.error('Classification error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        requestId: req.id
      });
    }
  }
);

/**
 * POST /api/v1/classify/batch-classify
 * Classify multiple texts in batch
 */
router.post('/batch-classify',
  [
    body('texts').isArray({ min: 1, max: 100 }).withMessage('Texts must be an array with 1-100 items'),
    body('texts.*').isString().trim().notEmpty().withMessage('Each text must be a non-empty string'),
    body('texts.*').isLength({ max: 50000 }).withMessage('Each text must not exceed 50000 characters'),
    body('context').optional().isObject().withMessage('Context must be an object'),
  ],
  validate,
  async (req, res) => {
    try {
      const { texts, context } = req.body;

      const results = await batchClassify(texts, context || {});

      res.json({
        success: true,
        data: {
          results,
          count: results.length
        },
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.error || 'Batch classification failed';

        if (status === 413) {
          return res.status(413).json({ success: false, error: 'Request too large' });
        }
        if (status === 400) {
          return res.status(400).json({ success: false, error: message });
        }
        if (status === 503) {
          return res.status(503).json({
            success: false,
            error: 'Classification service temporarily unavailable'
          });
        }
        return res.status(502).json({
          success: false,
          error: 'Classification service error',
          message: message
        });
      }

      if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        return res.status(503).json({
          success: false,
          error: 'Classification service unavailable',
          message: 'Unable to connect to ML server'
        });
      }

      console.error('Batch classification error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        requestId: req.id
      });
    }
  }
);

module.exports = router;