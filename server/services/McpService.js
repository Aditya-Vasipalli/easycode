const { chromium } = require('playwright');
const { ChatCohere } = require('@langchain/cohere');
const { PromptTemplate } = require('langchain/prompts');
const { LLMChain } = require('langchain/chains');

class McpService {
  constructor() {
    this.browser = null;
    this.page = null;
    
    // Initialize LLM for automation script generation - REQUIRED
    if (!process.env.COHERE_API_KEY) {
      throw new Error('COHERE_API_KEY is required in .env file. Get your free key at https://cohere.com');
    }
    
    this.llm = new ChatCohere({
      model: 'command-a-03-2025',
      temperature: 0.2,
      apiKey: process.env.COHERE_API_KEY,
    });
    console.log('✅ Cohere LLM initialized for script generation');

    // Automation script generation prompt
    this.automationPrompt = new PromptTemplate({
      template: `Generate a Python automation script using Playwright that executes the following Gherkin test:

Website URL: {websiteUrl}
Gherkin Script:
{gherkinScript}

Test Instructions: {testInstructions}

CRITICAL RULES:
1. Use ONLY playwright.sync_api - NO pytest, NO other frameworks
2. Output ONLY Python code - no explanations, no markdown, no extra text
3. Include auto-browser installation at the start:
   import subprocess
   import sys
   try:
       from playwright.sync_api import sync_playwright
   except ImportError:
       subprocess.check_call([sys.executable, '-m', 'pip', 'install', 'playwright'])
       subprocess.check_call([sys.executable, '-m', 'playwright', 'install', 'chromium'])
       from playwright.sync_api import sync_playwright
4. Create a main() function that:
   - Uses proper sync context with: with sync_playwright() as p:
   - Launches browser: browser = p.chromium.launch(headless=True)
   - Creates new page: page = browser.new_page()
   - Navigates to URL: page.goto(url)
   - Waits for load: page.wait_for_load_state('networkidle')
   - Performs test actions based on Gherkin scenarios
   - Prints [SUCCESS] or [FAILED] with clear reason
   - Browser closes automatically with context manager
5. Use this exact pattern for browser launch:
   def main():
       with sync_playwright() as p:
           try:
               browser = p.chromium.launch(headless=True)
               page = browser.new_page()
               # test code here
               browser.close()
           except Exception as e:
               if "Executable doesn't exist" in str(e):
                   subprocess.check_call([sys.executable, '-m', 'playwright', 'install', 'chromium'])
                   # retry with same pattern
6. End with: if __name__ == "__main__": main()
7. Use page.wait_for_load_state('networkidle') after navigation

Output ONLY executable Python code:`,
      inputVariables: ['websiteUrl', 'gherkinScript', 'testInstructions'],
    });
  }

  async scrapeWebsite(url, options = {}) {
    try {
      console.log(`🌐 Starting website scrape: ${url}`);
      
      // Launch browser
      this.browser = await chromium.launch({ 
        headless: true,
        ...options.browserOptions 
      });
      
      this.page = await this.browser.newPage();
      
      // Set viewport and user agent
      await this.page.setViewportSize({ width: 1280, height: 720 });
      await this.page.setExtraHTTPHeaders({
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      });

      // Navigate to the website
      await this.page.goto(url, { 
        waitUntil: 'networkidle',
        timeout: 30000 
      });

      // Wait for page to load completely
      await this.page.waitForTimeout(2000);

      // Extract UI elements
      const uiElements = await this.extractUIElements();
      
      // Close browser
      await this.browser.close();
      
      console.log(`✅ Scraped ${uiElements.length} UI elements`);
      return uiElements;
      
    } catch (error) {
      if (this.browser) {
        await this.browser.close();
      }
      console.error('❌ Error scraping website:', error);
      throw new Error(`Failed to scrape website: ${error.message}`);
    }
  }

  async extractUIElements() {
    const elements = await this.page.evaluate(() => {
      const uiElements = [];
      
      // Common interactive elements
      const selectors = [
        'input[type="text"]',
        'input[type="email"]',
        'input[type="password"]',
        'input[type="submit"]',
        'input[type="button"]',
        'button',
        'a[href]',
        'select',
        'textarea',
        'input[type="checkbox"]',
        'input[type="radio"]',
        'form',
        '[role="button"]',
        '[onclick]',
        '.btn',
        '.button',
        '[data-testid]',
        '[id]',
        '[name]'
      ];

      selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach((element, index) => {
          if (element.offsetParent !== null) { // Only visible elements
            const rect = element.getBoundingClientRect();
            
            uiElements.push({
              type: element.tagName.toLowerCase(),
              selector: McpService.generateSelector(element),
              text: element.textContent?.trim().slice(0, 100) || '',
              attributes: {
                id: element.id || null,
                name: element.name || null,
                class: element.className || null,
                type: element.type || null,
                placeholder: element.placeholder || null,
                'data-testid': element.getAttribute('data-testid') || null,
                href: element.href || null,
                role: element.getAttribute('role') || null
              },
              position: {
                x: Math.round(rect.x),
                y: Math.round(rect.y),
                width: Math.round(rect.width),
                height: Math.round(rect.height)
              },
              visible: rect.width > 0 && rect.height > 0
            });
          }
        });
      });

      return uiElements.slice(0, 50); // Limit to 50 elements
    });

    return elements;
  }

  static generateSelector(element) {
    // Generate a unique selector for the element
    if (element && element.id) {
      return `#${element.id}`;
    }
    
    if (element.getAttribute('data-testid')) {
      return `[data-testid="${element.getAttribute('data-testid')}"]`;
    }
    
    if (element.name) {
      return `[name="${element.name}"]`;
    }
    
    if (element.className && element.className.trim()) {
      const classes = element.className.trim().split(/\s+/).slice(0, 2).join('.');
      return `.${classes}`;
    }
    
    // Fallback to tag name with nth-child
    const parent = element.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(child => child.tagName === element.tagName);
      const index = siblings.indexOf(element) + 1;
      return `${element.tagName.toLowerCase()}:nth-child(${index})`;
    }
    
    return element.tagName.toLowerCase();
  }

  async testAccessibility(url) {
    try {
      console.log(`♿ Testing accessibility for: ${url}`);
      
      this.browser = await chromium.launch({ headless: true });
      this.page = await this.browser.newPage();
      
      await this.page.goto(url, { waitUntil: 'networkidle' });
      
      // Basic accessibility checks
      const accessibilityResults = await this.page.evaluate(() => {
        const results = {
          missingAltText: [],
          missingLabels: [],
          lowContrast: [],
          missingHeadings: [],
          formIssues: []
        };
        
        // Check for images without alt text
        const images = document.querySelectorAll('img');
        images.forEach(img => {
          if (!img.alt || img.alt.trim() === '') {
            results.missingAltText.push(img.src || 'Unknown image');
          }
        });
        
        // Check for form inputs without labels
        const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="password"], textarea');
        inputs.forEach(input => {
          const label = document.querySelector(`label[for="${input.id}"]`);
          if (!label && !input.getAttribute('aria-label') && !input.getAttribute('placeholder')) {
            results.missingLabels.push(input.name || input.type || 'Unknown input');
          }
        });
        
        // Check for heading structure
        const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
        if (headings.length === 0) {
          results.missingHeadings.push('No heading elements found on page');
        }
        
        return results;
      });
      
      await this.browser.close();
      
      console.log('✅ Accessibility test completed');
      return accessibilityResults;
      
    } catch (error) {
      if (this.browser) {
        await this.browser.close();
      }
      console.error('❌ Error testing accessibility:', error);
      throw new Error(`Failed to test accessibility: ${error.message}`);
    }
  }

  async generateAutomationScript({ websiteUrl, gherkinScript, testInstructions }) {
    console.log('🤖 Generating automation script with Cohere LLM');
    
    const chain = new LLMChain({
      llm: this.llm,
      prompt: this.automationPrompt,
    });

    const result = await chain.call({
      websiteUrl,
      gherkinScript,
      testInstructions: testInstructions || 'Execute the test scenarios defined in the Gherkin script'
    });

    const automationScript = this.cleanAutomationScript(result.text);
    
    console.log('✅ Automation script generated by Cohere');
    return automationScript;
  }

  cleanAutomationScript(script) {
    // Clean up the generated script
    return script
      .replace(/^```python\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
  }

  // Generate a sample automation script for demo purposes
  generateSampleScript(websiteUrl, gherkinScript) {
    return `# Generated Automation Script
# Website: ${websiteUrl}
# Generated: ${new Date().toISOString()}

from playwright.sync_api import Playwright, sync_playwright
import time
import json
from datetime import datetime
import sys

# Fix Windows console encoding issues
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')

class TestAutomation:
    def __init__(self):
        self.browser = None
        self.page = None
        self.results = {
            'test_name': 'Website Test Automation',
            'url': '${websiteUrl}',
            'start_time': None,
            'end_time': None,
            'status': 'running',
            'steps': [],
            'errors': []
        }
    
    def setup(self):
        """Setup browser and page"""
        try:
            self.playwright = sync_playwright().start()
            self.browser = self.playwright.chromium.launch(headless=False)
            self.page = self.browser.new_page()
            self.results['start_time'] = datetime.now().isoformat()
            print("[SUCCESS] Browser setup completed")
        except Exception as e:
            self.results['errors'].append(f"Setup failed: {str(e)}")
            raise
    
    def navigate_to_website(self):
        """Navigate to the target website"""
        try:
            self.page.goto('${websiteUrl}')
            self.page.wait_for_load_state('networkidle')
            self.results['steps'].append({
                'step': 'Navigate to website',
                'status': 'passed',
                'timestamp': datetime.now().isoformat()
            })
            print(f"[SUCCESS] Navigated to ${websiteUrl}")
        except Exception as e:
            error_msg = f"Navigation failed: {str(e)}"
            self.results['errors'].append(error_msg)
            self.results['steps'].append({
                'step': 'Navigate to website',
                'status': 'failed',
                'error': error_msg,
                'timestamp': datetime.now().isoformat()
            })
            raise
    
    def execute_test_scenarios(self):
        """Execute the test scenarios from Gherkin script"""
        try:
            # Check if page loaded
            title = self.page.title()
            self.results['steps'].append({
                'step': f'Verify page title: {title}',
                'status': 'passed',
                'timestamp': datetime.now().isoformat()
            })
            print(f"[SUCCESS] Page title: {title}")
            
            # Take screenshot
            screenshot_path = f'test_screenshot_{int(time.time())}.png'
            self.page.screenshot(path=screenshot_path)
            self.results['steps'].append({
                'step': 'Take screenshot',
                'status': 'passed',
                'file': screenshot_path,
                'timestamp': datetime.now().isoformat()
            })
            print(f"[SUCCESS] Screenshot saved: {screenshot_path}")
            
            # Try to interact with the page - click first button or link
            try:
                buttons = self.page.query_selector_all('button, a')
                if buttons:
                    first_element = buttons[0]
                    element_text = first_element.inner_text() or 'Element'
                    print(f"[ACTION] Clicking: {element_text}")
                    first_element.click()
                    time.sleep(2)  # Wait to see the result
                    self.results['steps'].append({
                        'step': f'Click element: {element_text}',
                        'status': 'passed',
                        'timestamp': datetime.now().isoformat()
                    })
            except Exception as interaction_error:
                print(f"[INFO] Could not interact with elements: {str(interaction_error)}")
            
            print("[SUCCESS] Test scenarios executed")
            
        except Exception as e:
            error_msg = f"Test execution failed: {str(e)}"
            self.results['errors'].append(error_msg)
            self.results['steps'].append({
                'step': 'Execute test scenarios',
                'status': 'failed',
                'error': error_msg,
                'timestamp': datetime.now().isoformat()
            })
            raise
    
    def teardown(self):
        """Cleanup browser resources"""
        try:
            if self.page:
                self.page.close()
            if self.browser:
                self.browser.close()
            if hasattr(self, 'playwright'):
                self.playwright.stop()
            print("[SUCCESS] Cleanup completed")
            
            self.results['end_time'] = datetime.now().isoformat()
            self.results['status'] = 'completed' if not self.results['errors'] else 'failed'
            
        except Exception as e:
            self.results['errors'].append(f"Teardown failed: {str(e)}")
    
    def generate_report(self):
        """Generate test execution report"""
        report = f"""
# Test Execution Report

**Website:** ${websiteUrl}
**Test Status:** {self.results['status']}
**Start Time:** {self.results['start_time']}
**End Time:** {self.results['end_time']}

## Test Steps Executed:
"""
        
        for i, step in enumerate(self.results['steps'], 1):
            status_icon = "[PASS]" if step['status'] == 'passed' else "[FAIL]"
            report += f"{i}. {status_icon} {step['step']} ({step['timestamp']})\\n"
            if step['status'] == 'failed' and 'error' in step:
                report += f"   Error: {step['error']}\\n"
        
        if self.results['errors']:
            report += "\\n## Errors Encountered:\\n"
            for i, error in enumerate(self.results['errors'], 1):
                report += f"{i}. {error}\\n"
        else:
            report += "\\n[SUCCESS] All tests passed successfully!\\n"
        
        return report
    
    def run_tests(self):
        """Main test execution method"""
        try:
            print("[START] Starting test automation...")
            self.setup()
            self.navigate_to_website()
            self.execute_test_scenarios()
            
        except Exception as e:
            print(f"[ERROR] Test execution failed: {e}")
        finally:
            self.teardown()
            return self.generate_report()

# Execute the test automation
if __name__ == "__main__":
    try:
        automation = TestAutomation()
        report = automation.run_tests()
        print("\\n" + "="*50)
        print("TEST EXECUTION REPORT")
        print("="*50)
        print(report)
        
        # Exit with appropriate code
        if automation.results.get('status') == 'completed':
            sys.exit(0)
        else:
            sys.exit(1)
            
    except Exception as e:
        print(f"CRITICAL ERROR: {str(e)}")
        sys.exit(1)
`;
  }
}

module.exports = McpService;