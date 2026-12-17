const express = require('express');
const router = express.Router();
const communityMonitor = require('../services/communityMonitor');

router.post('/report', async (req, res) => {
  try {
    const reportData = req.body;
    const result = await communityMonitor.submitCommunityReport(reportData);

    res.json({
      success: result.success,
      data: {
        reportId: result.reportId,
        sharedWithCommunity: result.sharedWithCommunity,
      },
    });
  } catch (error) {
    console.error('Community report route error:', error);
    res.status(500).json({
      success: false,
      error: 'Community report failed',
      message: error.message,
    });
  }
});

router.get('/threats', async (req, res) => {
  try {
    const filters = {
      severity: req.query.severity || 'high',
      region: req.query.region,
      recency: req.query.recency || '24h',
    };

    const result = await communityMonitor.getCommunityThreats(filters);

    res.json({
      success: result.success,
      data: result.threats,
      meta: {
        totalCount: result.totalCount,
        lastUpdated: result.lastUpdated,
      },
    });
  } catch (error) {
    console.error('Community threats route error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch community threats',
      message: error.message,
    });
  }
});

router.get('/insights', async (req, res) => {
  try {
    const insights = await communityMonitor.getLearningInsights();

    res.json({
      success: insights.success,
      data: insights,
    });
  } catch (error) {
    console.error('Learning insights route error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch learning insights',
      message: error.message,
    });
  }
});

router.post('/numbers/check-spam', async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        error: 'Phone number is required',
      });
    }

    const result = await communityMonitor.checkCommunitySpam(phoneNumber);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Number spam check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check number spam status',
      message: error.message,
    });
  }
});

router.get('/region-threat-level', async (req, res) => {
  try {
    const region = req.query.region || 'India';

    const result = await communityMonitor.getRegionThreatLevel(region);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Region threat level error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch region threat level',
      message: error.message,
    });
  }
});

module.exports = router;