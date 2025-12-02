const express = require('express');
const router = express.Router();
const GherkinService = require('../services/GherkinService');
const McpService = require('../services/McpService');

// Generate Gherkin script from website URL and instructions
router.post('/generate-gherkin', async (req, res) => {
  try {
    const { websiteUrl, testInstructions } = req.body;

    if (!websiteUrl || !testInstructions) {
      return res.status(400).json({
        error: 'Missing required fields: websiteUrl and testInstructions are required'
      });
    }

    console.log(`🔄 Generating Gherkin script for: ${websiteUrl}`);

    let uiElements = [];
    let gherkinScript = '';

    try {
      // Step 1: Scrape website to get UI elements
      const mcpService = new McpService();
      uiElements = await mcpService.scrapeWebsite(websiteUrl);
      console.log(`✅ Scraped ${uiElements.length} UI elements`);
    } catch (scrapeError) {
      console.warn('⚠️ Website scraping failed, using demo mode:', scrapeError.message);
      // Generate mock UI elements for demo
      uiElements = [
        { type: 'input', selector: 'input[type="text"]', text: '', visible: true },
        { type: 'button', selector: '.submit-btn', text: 'Submit', visible: true },
        { type: 'a', selector: 'nav a', text: 'Navigation Link', visible: true },
        { type: 'form', selector: 'form', text: '', visible: true }
      ];
    }

    try {
      // Step 2: Generate Gherkin script using LLM
      const gherkinService = new GherkinService();
      gherkinScript = await gherkinService.generateGherkin({
        websiteUrl,
        testInstructions,
        uiElements
      });
      console.log('✅ Gherkin script generated successfully');
    } catch (gherkinError) {
      console.warn('⚠️ Gherkin generation failed, using fallback:', gherkinError.message);
      const gherkinService = new GherkinService();
      gherkinScript = gherkinService.generateDemoGherkin(websiteUrl, testInstructions, uiElements);
    }

    res.json({
      success: true,
      gherkinScript,
      uiElements: uiElements.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error in generate-gherkin route:', error);
    res.status(500).json({
      error: 'Failed to generate Gherkin script',
      message: error.message,
      details: error.stack,
      timestamp: new Date().toISOString()
    });
  }
});

// Validate Gherkin script
router.post('/validate-gherkin', async (req, res) => {
  try {
    const { gherkinScript } = req.body;

    if (!gherkinScript) {
      return res.status(400).json({
        error: 'Missing required field: gherkinScript is required'
      });
    }

    const gherkinService = new GherkinService();
    const validation = await gherkinService.validateGherkin(gherkinScript);

    res.json({
      success: true,
      valid: validation.valid,
      errors: validation.errors,
      suggestions: validation.suggestions,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error validating Gherkin script:', error);
    res.status(500).json({
      error: 'Failed to validate Gherkin script',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;