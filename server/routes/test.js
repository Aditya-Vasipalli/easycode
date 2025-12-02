const express = require('express');
const router = express.Router();
const TestExecutionService = require('../services/TestExecutionService');
const McpService = require('../services/McpService');

// Run tests based on Gherkin script
router.post('/run-tests', async (req, res) => {
  try {
    const { websiteUrl, gherkinScript, testInstructions } = req.body;

    if (!websiteUrl || !gherkinScript) {
      return res.status(400).json({
        error: 'Missing required fields: websiteUrl and gherkinScript are required'
      });
    }

    console.log(`🔄 Running tests for: ${websiteUrl}`);

    // Step 1: Generate PyCharm automation script using MCP + LLM
    const mcpService = new McpService();
    const automationScript = await mcpService.generateAutomationScript({
      websiteUrl,
      gherkinScript,
      testInstructions
    });

    // Step 2: Execute the automation script
    const testService = new TestExecutionService();
    const testResults = await testService.executeTests({
      websiteUrl,
      automationScript,
      gherkinScript
    });

    // Step 3: Generate comprehensive report
    const report = await testService.generateReport(testResults);

    console.log('✅ Tests executed successfully');

    res.json({
      success: true,
      report,
      testResults,
      executionTime: testResults.executionTime,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error running tests:', error);
    res.status(500).json({
      error: 'Failed to run tests',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Get test execution status
router.get('/test-status/:testId', async (req, res) => {
  try {
    const { testId } = req.params;
    
    const testService = new TestExecutionService();
    const status = await testService.getTestStatus(testId);

    res.json({
      success: true,
      status,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error getting test status:', error);
    res.status(500).json({
      error: 'Failed to get test status',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Stop running test
router.post('/stop-test/:testId', async (req, res) => {
  try {
    const { testId } = req.params;
    
    const testService = new TestExecutionService();
    const result = await testService.stopTest(testId);

    res.json({
      success: true,
      stopped: result.stopped,
      message: result.message,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error stopping test:', error);
    res.status(500).json({
      error: 'Failed to stop test',
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;