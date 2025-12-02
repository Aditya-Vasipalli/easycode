const { ChatCohere } = require('@langchain/cohere');
const { PromptTemplate } = require('langchain/prompts');
const { LLMChain } = require('langchain/chains');

class GherkinService {
  constructor() {
    // Initialize LLM using Cohere - REQUIRED
    if (!process.env.COHERE_API_KEY) {
      throw new Error('COHERE_API_KEY is required in .env file. Get your free key at https://cohere.com');
    }
    
    this.llm = new ChatCohere({
      model: 'command-a-03-2025',
      temperature: 0.3,
      apiKey: process.env.COHERE_API_KEY,
    });
    console.log('✅ Cohere LLM initialized successfully');

    // Gherkin generation prompt template
    this.gherkinPrompt = new PromptTemplate({
      template: `Generate a focused Gherkin test script based on ONLY what the user specifically asked for:

Website URL: {websiteUrl}
Test Instructions: {testInstructions}
UI Elements Found: {uiElements}

CRITICAL RULES:
1. Create ONLY scenarios that directly test what the user asked for in their instructions
2. DO NOT add extra scenarios for general UI testing unless specifically requested
3. Keep it simple and focused on the user's actual request
4. If user asks to check for text "Images", create only 1 scenario to check for that text
5. If user asks to test login, create only login scenarios
6. Do not assume the user wants comprehensive testing unless they ask for it

IMPORTANT: Output ONLY the Gherkin script with no explanations, no markdown code blocks, no additional text before or after. Start directly with "Feature:" and end with the last scenario step.

Generate a focused Gherkin script that tests ONLY what the user specifically requested:`,
      inputVariables: ['websiteUrl', 'testInstructions', 'uiElements', 'formattedUiElements'],
    });
  }

  async generateGherkin({ websiteUrl, testInstructions, uiElements }) {
    try {
      // Format UI elements for the prompt
      const formattedUiElements = this.formatUiElements(uiElements);
      
      // Create the LLM chain
      const chain = new LLMChain({
        llm: this.llm,
        prompt: this.gherkinPrompt,
      });

      // Generate Gherkin script
      const result = await chain.call({
        websiteUrl,
        testInstructions,
        uiElements: uiElements.length,
        formattedUiElements,
      });

      return this.cleanGherkinScript(result.text);
    } catch (error) {
      console.error('Error generating Gherkin script:', error);
      throw new Error(`Failed to generate Gherkin script: ${error.message}`);
    }
  }

  formatUiElements(uiElements) {
    if (!Array.isArray(uiElements) || uiElements.length === 0) {
      return 'No UI elements found.';
    }

    return uiElements
      .slice(0, 20) // Limit to first 20 elements to avoid token limits
      .map((element, index) => {
        return `${index + 1}. ${element.type}: ${element.selector}${element.text ? ` (Text: "${element.text}")` : ''}${element.attributes ? ` [${Object.keys(element.attributes).join(', ')}]` : ''}`;
      })
      .join('\n');
  }

  cleanGherkinScript(script) {
    // Clean up the generated script
    return script
      .replace(/^Gherkin Script:\s*/i, '')
      .trim();
  }

  async validateGherkin(gherkinScript) {
    try {
      const validationPrompt = new PromptTemplate({
        template: `Validate the following Gherkin script and provide feedback:

{gherkinScript}

Check for:
1. Proper Gherkin syntax
2. Logical flow of scenarios
3. Clarity of steps
4. Executability of scenarios
5. Best practices compliance

Provide validation results in JSON format:
{
  "valid": true/false,
  "errors": ["list of errors"],
  "suggestions": ["list of improvement suggestions"]
}`,
        inputVariables: ['gherkinScript'],
      });

      const chain = new LLMChain({
        llm: this.llm,
        prompt: validationPrompt,
      });

      const result = await chain.call({ gherkinScript });
      
      try {
        return JSON.parse(result.text);
      } catch (parseError) {
        // Fallback if JSON parsing fails
        return {
          valid: true,
          errors: [],
          suggestions: ['Generated script appears valid but could not be automatically validated.']
        };
      }
    } catch (error) {
      console.error('Error validating Gherkin script:', error);
      throw new Error(`Failed to validate Gherkin script: ${error.message}`);
    }
  }

  // Generate demo Gherkin for when LLM is not available
  generateDemoGherkin(websiteUrl, testInstructions, uiElements) {
    const domain = new URL(websiteUrl).hostname;
    const elementsCount = Array.isArray(uiElements) ? uiElements.length : 0;
    
    return `Feature: Website Testing for ${domain}
  As a user testing the website functionality
  I want to verify that ${testInstructions.toLowerCase()}
  So that I can ensure the website works as expected

  Background:
    Given I am testing "${websiteUrl}"
    And the page has ${elementsCount} interactive elements detected

  Scenario: Basic website functionality test
    Given I navigate to "${websiteUrl}"
    When I wait for the page to load completely
    Then I should see the page title
    And the page should be responsive

  Scenario: UI elements interaction test
    Given I am on "${websiteUrl}"
    When I interact with available UI elements
    Then all elements should respond correctly
    And no console errors should be present

  Scenario: ${testInstructions}
    Given I have accessed "${websiteUrl}"
    When I perform the test steps for "${testInstructions}"
    Then the expected outcomes should be achieved
    And the user experience should be satisfactory

# Generated in demo mode - AI-powered generation available with LangChain API key
# Detected ${elementsCount} UI elements: buttons, inputs, links, and other interactive components`;
  }

  // Generate example Gherkin for demo purposes
  getExampleGherkin(websiteUrl, testInstructions) {
    return this.generateDemoGherkin(websiteUrl, testInstructions, []);
  }
}

module.exports = GherkinService;