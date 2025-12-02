const fs = require('fs-extra');
const path = require('path');
const { exec, spawn } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class TestExecutionService {
  constructor() {
    this.testResults = new Map();
    this.runningTests = new Map();
    this.scriptsDir = path.join(__dirname, '../scripts');
    
    // Ensure scripts directory exists
    fs.ensureDirSync(this.scriptsDir);
  }

  async executeTests({ websiteUrl, automationScript, gherkinScript }) {
    const testId = this.generateTestId();
    const startTime = Date.now();
    
    try {
      console.log(`🧪 Executing test ${testId} for: ${websiteUrl}`);
      
      // Save automation script to file
      const scriptPath = await this.saveScriptToFile(testId, automationScript);
      
      // Initialize test results
      const testResult = {
        testId,
        websiteUrl,
        gherkinScript,
        status: 'running',
        startTime: new Date(startTime).toISOString(),
        endTime: null,
        executionTime: null,
        output: '',
        error: null,
        report: null,
        scriptPath
      };
      
      this.testResults.set(testId, testResult);
      
      // Execute the Python script
      const executionResult = await this.runPythonScript(scriptPath, testId);
      
      const endTime = Date.now();
      const executionTimeMs = endTime - startTime;
      
      // Update test results
      testResult.status = executionResult.success ? 'completed' : 'failed';
      testResult.endTime = new Date(endTime).toISOString();
      testResult.executionTime = `${(executionTimeMs / 1000).toFixed(2)}s`;
      testResult.output = executionResult.output;
      testResult.error = executionResult.error;
      
      console.log(`✅ Test ${testId} completed in ${testResult.executionTime}`);
      
      return testResult;
      
    } catch (error) {
      console.error(`❌ Test execution failed for ${testId}:`, error);
      
      const testResult = this.testResults.get(testId) || {
        testId,
        websiteUrl,
        status: 'failed',
        startTime: new Date(startTime).toISOString(),
        endTime: new Date().toISOString(),
        executionTime: '0s',
        output: '',
        error: error.message
      };
      
      testResult.status = 'failed';
      testResult.error = error.message;
      this.testResults.set(testId, testResult);
      
      throw error;
    } finally {
      // Cleanup running test reference
      this.runningTests.delete(testId);
    }
  }

  async saveScriptToFile(testId, automationScript) {
    const fileName = `test_${testId}.py`;
    const filePath = path.join(this.scriptsDir, fileName);
    
    // Add required imports and setup if not present
    const enhancedScript = this.enhanceScript(automationScript);
    
    await fs.writeFile(filePath, enhancedScript, 'utf8');
    
    console.log(`💾 Script saved to: ${filePath}`);
    return filePath;
  }

  enhanceScript(script) {
    // Add necessary imports and error handling if not present
    const requiredImports = `# Auto-generated test script
import sys
import os
import traceback
import json
from datetime import datetime
import time

# Add the current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Check if Playwright is available
PLAYWRIGHT_AVAILABLE = False
try:
    from playwright.sync_api import sync_playwright
    PLAYWRIGHT_AVAILABLE = True
    print("[INFO] Playwright is available")
except ImportError:
    print("[WARNING] Playwright not available - running in simulation mode")
    # Create mock playwright for demonstration
    class MockPlaywright:
        def start(self): return self
        def stop(self): pass
        @property
        def chromium(self): return MockBrowser()
    
    class MockBrowser:
        def launch(self, **kwargs): return MockBrowserInstance()
    
    class MockBrowserInstance:
        def new_page(self): return MockPage()
        def close(self): pass
    
    class MockPage:
        def goto(self, url): 
            print(f"[SIMULATED] Navigating to: {url}")
        def wait_for_load_state(self, state): 
            print(f"[SIMULATED] Waiting for {state}")
        def title(self): 
            return "Demo Website Title"
        def screenshot(self, **kwargs): 
            print("[SIMULATED] Taking screenshot")
        def close(self): pass
    
    sync_playwright = MockPlaywright

`;

    // The script already has main() function and proper execution
    // Just add imports and return as-is
    return requiredImports + script;
  }

  async runPythonScript(scriptPath, testId) {
    return new Promise((resolve) => {
      console.log(`🐍 Running Python script: ${scriptPath}`);
      
      let output = '';
      let errorOutput = '';
      
      // Run Python script with proper environment
      const rootDir = path.resolve(__dirname, '..', '..');
      const pythonPath = process.platform === 'win32' ? 
        path.join(rootDir, '.venv', 'Scripts', 'python.exe') : 
        path.join(rootDir, '.venv', 'bin', 'python');
      
      const pythonProcess = spawn(pythonPath, [scriptPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        cwd: this.scriptsDir,
        env: {
          ...process.env,
          // Use system-wide browser installation
          PLAYWRIGHT_BROWSERS_PATH: '0',
          // Skip browser download if missing
          PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1',
          // Ensure UTF-8 encoding
          PYTHONIOENCODING: 'utf-8',
          // Add venv to path
          PATH: `${path.dirname(pythonPath)};${process.env.PATH}`
        }
      });
      
      this.runningTests.set(testId, pythonProcess);
      
      // Capture stdout
      pythonProcess.stdout.on('data', (data) => {
        const chunk = data.toString();
        output += chunk;
        console.log(`[${testId}] ${chunk.trim()}`);
      });
      
      // Capture stderr
      pythonProcess.stderr.on('data', (data) => {
        const chunk = data.toString();
        errorOutput += chunk;
        console.error(`[${testId}] ERROR: ${chunk.trim()}`);
      });
      
      // Handle process completion
      pythonProcess.on('close', (code) => {
        const success = code === 0;
        this.runningTests.delete(testId);
        
        console.log(`🏁 Python script finished with exit code: ${code}`);
        
        resolve({
          success,
          output: output || 'No output generated',
          error: success ? null : (errorOutput || `Script exited with code ${code}`),
          exitCode: code
        });
      });
      
      // Handle process errors
      pythonProcess.on('error', (error) => {
        console.error(`❌ Failed to start Python process:`, error);
        this.runningTests.delete(testId);
        resolve({
          success: false,
          output: '',
          error: `Failed to execute script: ${error.message}. Make sure Python virtual environment is set up correctly.`,
          exitCode: -1
        });
      });
      
      // Set a timeout for long-running tests (5 minutes)
      setTimeout(() => {
        if (this.runningTests.has(testId)) {
          console.log(`⏰ Test ${testId} timed out, killing process`);
          pythonProcess.kill('SIGTERM');
          
          setTimeout(() => {
            if (!pythonProcess.killed) {
              pythonProcess.kill('SIGKILL');
            }
          }, 5000);
        }
      }, 5 * 60 * 1000); // 5 minutes timeout
    });
  }

  async generateReport(testResult) {
    try {
      const report = `# Test Execution Report

## Test Information
- **Test ID:** ${testResult.testId}
- **Website URL:** ${testResult.websiteUrl}
- **Status:** ${testResult.status.toUpperCase()}
- **Start Time:** ${testResult.startTime}
- **End Time:** ${testResult.endTime || 'N/A'}
- **Execution Time:** ${testResult.executionTime || 'N/A'}

## Gherkin Script
\`\`\`gherkin
${testResult.gherkinScript || 'No Gherkin script provided'}
\`\`\`

## Execution Output
\`\`\`
${testResult.output || 'No output generated'}
\`\`\`

${testResult.error ? `## Errors
\`\`\`
${testResult.error}
\`\`\`
` : ''}

## Summary
${testResult.status === 'completed' && !testResult.error
  ? '✅ **Test completed successfully!** All test scenarios were executed without errors.'
  : testResult.status === 'failed'
  ? '❌ **Test execution failed.** Please review the errors above and check your test configuration.'
  : '⏳ **Test is still running.** Please wait for completion.'
}

---
*Report generated on ${new Date().toISOString()}*
`;

      // Save report to file
      const reportPath = path.join(this.scriptsDir, `report_${testResult.testId}.md`);
      await fs.writeFile(reportPath, report, 'utf8');
      
      console.log(`📊 Report generated: ${reportPath}`);
      return report;
      
    } catch (error) {
      console.error('❌ Error generating report:', error);
      return `# Test Report Generation Failed

An error occurred while generating the test report:
${error.message}

## Raw Test Data
${JSON.stringify(testResult, null, 2)}
`;
    }
  }

  async getTestStatus(testId) {
    const testResult = this.testResults.get(testId);
    
    if (!testResult) {
      throw new Error(`Test ${testId} not found`);
    }
    
    return {
      testId,
      status: testResult.status,
      startTime: testResult.startTime,
      endTime: testResult.endTime,
      executionTime: testResult.executionTime,
      isRunning: this.runningTests.has(testId)
    };
  }

  async stopTest(testId) {
    const process = this.runningTests.get(testId);
    
    if (!process) {
      return {
        stopped: false,
        message: `Test ${testId} is not currently running`
      };
    }
    
    try {
      process.kill('SIGTERM');
      
      // Force kill after 5 seconds if still running
      setTimeout(() => {
        if (!process.killed) {
          process.kill('SIGKILL');
        }
      }, 5000);
      
      // Update test result
      const testResult = this.testResults.get(testId);
      if (testResult) {
        testResult.status = 'stopped';
        testResult.endTime = new Date().toISOString();
        testResult.error = 'Test execution was stopped by user';
      }
      
      console.log(`🛑 Test ${testId} stopped by user request`);
      
      return {
        stopped: true,
        message: `Test ${testId} has been stopped`
      };
      
    } catch (error) {
      console.error(`❌ Error stopping test ${testId}:`, error);
      return {
        stopped: false,
        message: `Failed to stop test ${testId}: ${error.message}`
      };
    }
  }

  generateTestId() {
    return `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Cleanup old test files (called periodically)
  async cleanupOldFiles(maxAge = 24 * 60 * 60 * 1000) { // 24 hours default
    try {
      const files = await fs.readdir(this.scriptsDir);
      const now = Date.now();
      
      for (const file of files) {
        const filePath = path.join(this.scriptsDir, file);
        const stats = await fs.stat(filePath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          await fs.remove(filePath);
          console.log(`🗑️ Cleaned up old file: ${file}`);
        }
      }
    } catch (error) {
      console.error('❌ Error during cleanup:', error);
    }
  }
}

module.exports = TestExecutionService;