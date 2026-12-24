const express = require('express');
const router = express.Router();
const emailAnalyzer = require('../services/emailAnalyzer');
const videoAnalyzer = require('../services/videoAnalyzer');
const chatAnalyzer = require('../services/chatAnalyzer');
const multer = require('multer');

// Multer config for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB limit for videos
});

/**
 * POST /api/v1/advanced/analyze-email
 * Analyze email for phishing/fraud
 */
router.post('/analyze-email', async (req, res) => {
  try {
    const { subject, body, sender, headers } = req.body;

    if (!body) {
      return res.status(400).json({ error: 'Email body is required' });
    }

    const result = await emailAnalyzer.analyzeEmail({ subject, body, sender, headers });

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Email analysis error:', error);
    res.status(500).json({ success: false, error: 'Email analysis failed' });
  }
});

/**
 * POST /api/v1/advanced/analyze-video
 * Analyze video for deepfakes
 */
router.post('/analyze-video', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Video file is required' });
    }

    const result = await videoAnalyzer.analyzeVideo(req.file.buffer);

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Video analysis error:', error);
    res.status(500).json({ success: false, error: 'Video analysis failed' });
  }
});

/**
 * POST /api/v1/advanced/analyze-chat
 * Analyze chat message (WhatsApp/Telegram)
 */
router.post('/analyze-chat', async (req, res) => {
  try {
    const { text, platform, sender_info, media_metadata } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Message text is required' });
    }

    const result = await chatAnalyzer.analyzeChat({
      text,
      platform: platform || 'whatsapp',
      sender_info,
      media_metadata
    });

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Chat analysis error:', error);
    res.status(500).json({ success: false, error: 'Chat analysis failed' });
  }
});

/**
 * POST /api/v1/advanced/analyze-audio
 * Analyze audio for deepfake (using existing audio service)
 */
router.post('/analyze-audio', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }

    // Import audio analyzer
    const audioAnalyzer = require('../services/audioAnalyzer');
    const result = await audioAnalyzer.analyzeAudio(req.file.buffer);

    res.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Audio analysis error:', error);
    res.status(500).json({ success: false, error: 'Audio analysis failed' });
  }
});

module.exports = router;