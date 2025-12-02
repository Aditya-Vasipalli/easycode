const express = require('express');
const router = express.Router();
const McpService = require('../services/McpService');

// Scrape website UI elements
router.post('/scrape-website', async (req, res) => {
  try {
    const { websiteUrl, options = {} } = req.body;

    if (!websiteUrl) {
      return res.status(400).json({
        error: 'Missing required field: websiteUrl is required'
      });
    }

    console.log(`🔄 Scraping website: ${websiteUrl}`);

    const mcpService = new McpService();
    const uiElements = await mcpService.scrapeWebsite(websiteUrl, options);

    console.log(`✅ Scraped ${uiElements.length} UI elements`);

    res.json({
      success: true,
      uiElements,
      count: uiElements.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error scraping website:', error);
    res.status(500).json({
      error: 'Failed to scrape website',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Test website accessibility
router.post('/test-accessibility', async (req, res) => {
  try {
    const { websiteUrl } = req.body;

    if (!websiteUrl) {
      return res.status(400).json({
        error: 'Missing required field: websiteUrl is required'
      });
    }

    console.log(`🔄 Testing accessibility for: ${websiteUrl}`);

    const mcpService = new McpService();
    const accessibilityResults = await mcpService.testAccessibility(websiteUrl);

    console.log('✅ Accessibility test completed');

    res.json({
      success: true,
      accessibilityResults,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error testing accessibility:', error);
    res.status(500).json({
      error: 'Failed to test accessibility',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Generate automation script
router.post('/generate-automation-script', async (req, res) => {
  try {
    const { websiteUrl, gherkinScript, testInstructions } = req.body;

    if (!websiteUrl || !gherkinScript) {
      return res.status(400).json({
        error: 'Missing required fields: websiteUrl and gherkinScript are required'
      });
    }

    console.log(`🔄 Generating automation script for: ${websiteUrl}`);

    const mcpService = new McpService();
    const automationScript = await mcpService.generateAutomationScript({
      websiteUrl,
      gherkinScript,
      testInstructions
    });

    console.log('✅ Automation script generated');

    res.json({
      success: true,
      automationScript,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error generating automation script:', error);
    res.status(500).json({
      error: 'Failed to generate automation script',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;