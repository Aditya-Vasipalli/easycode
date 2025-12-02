# 🤖 AI Testing Automation Agent

A comprehensive React-based testing automation agent that automates the entire testing workflow from test case generation to execution and reporting.

## 🎯 Features

- **Automated Test Generation**: Generate Gherkin test scripts from natural language instructions
- **Web Scraping**: Use Playwright to automatically detect UI elements on target websites
- **AI Integration**: Leverage LangChain and **Cohere AI** (FREE!) to create intelligent test scenarios
- **Script Execution**: Automatically generate and execute Python Playwright automation scripts
- **Comprehensive Reporting**: Get detailed test execution reports with results and screenshots
- **User-Friendly Interface**: Clean React frontend with step-by-step workflow visualization
- **Real Browser Automation**: Watch tests execute with mouse clicks and interactions

## 🏗️ Architecture

### Frontend (React)
- Modern React application with TypeScript
- Clean UI with step-by-step progress tracking
- Real-time status updates during test execution
- Responsive design for desktop and mobile

### Backend (Node.js/Express)
- RESTful API with proper error handling
- LangChain integration for LLM-powered test generation
- Playwright integration for web scraping and UI detection
- Automated Python script generation and execution

### Core Services
- **GherkinService**: LLM-powered Gherkin script generation
- **McpService**: Playwright-based web scraping and automation script generation
- **TestExecutionService**: Python script execution and report generation

## 🚀 Quick Start

✅ **Everything is already installed and configured!**

### Get Your FREE Cohere API Key (5 minutes)

👉 **See detailed guide: [COHERE_SETUP.md](COHERE_SETUP.md)**

1. Go to https://dashboard.cohere.com/api-keys
2. Sign up (free, no credit card needed)
3. Copy your API key
4. Add to `server/.env`: `COHERE_API_KEY=your_key_here`

### Start the Application

```bash
npm run dev
```

This starts:
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:5000

### Without API Key?

No problem! The system works in **demo mode** with hardcoded templates. You'll still see:
- ✅ Web scraping
- ✅ Gherkin generation (generic templates)
- ✅ Python script generation
- ✅ Real browser automation
- ✅ Test reports

Get the API key later for **AI-powered custom test generation**.

📖 **Full documentation**: [SETUP_COMPLETE.md](SETUP_COMPLETE.md)

## 📖 Usage

### Step 1: Input Details
- Enter the website URL you want to test
- Provide test instructions (e.g., "Test the login functionality with valid credentials")

### Step 2: Generate Test Case
- Click "Generate Test Case"
- The agent will scrape the website UI elements using Playwright
- LangChain will generate a comprehensive Gherkin script based on your instructions

### Step 3: Review and Run
- Review the generated Gherkin script
- Click "Run Tests" to execute the automation

### Step 4: View Results
- Get a comprehensive test report with execution details
- View screenshots and logs from the test execution

## 🛠️ API Endpoints

### Gherkin Generation
- `POST /api/generate-gherkin` - Generate Gherkin script from URL and instructions
- `POST /api/validate-gherkin` - Validate Gherkin script syntax

### Test Execution
- `POST /api/run-tests` - Execute tests from Gherkin script
- `GET /api/test-status/:testId` - Get test execution status
- `POST /api/stop-test/:testId` - Stop running test

### MCP Tools
- `POST /api/scrape-website` - Scrape website UI elements
- `POST /api/test-accessibility` - Run accessibility tests
- `POST /api/generate-automation-script` - Generate Python automation script

## 🔧 Configuration

### Environment Variables
## 🔧 Configuration

### Environment Variables (server/.env)

```bash
# Get your FREE Cohere API key: https://dashboard.cohere.com/api-keys
COHERE_API_KEY=your_cohere_api_key_here

# Optional - for monitoring
LANGCHAIN_TRACING_V2=true

# Server config (already set)
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

### AI Configuration

The agent uses **Cohere AI** through LangChain:
- ✅ **FREE tier**: 1000 API calls/month
- ✅ **No credit card required**
- ✅ **Perfect for testing automation**
- 📖 Setup guide: [COHERE_SETUP.md](COHERE_SETUP.md)
```
easycode/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   └── App.tsx         # Main app component
│   └── package.json
├── server/                 # Node.js backend
│   ├── routes/            # API route handlers
│   ├── services/          # Core business logic
│   │   ├── GherkinService.js
│   │   ├── McpService.js
│   │   └── TestExecutionService.js
│   ├── scripts/           # Generated test scripts (auto-created)
│   └── index.js           # Server entry point
└── package.json           # Root package configuration
```

## 🧪 Example Workflow

1. **Input:**
   - URL: `https://example.com/login`
   - Instructions: "Test login functionality with valid and invalid credentials"

2. **Generated Gherkin:**
   ```gherkin
   Feature: Login Functionality Test
     Scenario: Valid login credentials
       Given I navigate to the login page
       When I enter valid username and password
       Then I should be redirected to the dashboard
   ```

3. **Generated Python Script:**
   ```python
   # Playwright automation script with proper assertions
   # Error handling and comprehensive reporting
   ```

4. **Test Report:**
   - Execution summary with pass/fail status
   - Screenshots of key steps
   - Detailed error messages if any
   - Performance metrics

## 🔒 Security Considerations

- API key management through environment variables
- Input validation and sanitization
- Rate limiting on API endpoints
- Safe script execution in isolated environment

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 🐛 Troubleshooting

### Common Issues

1. **"Using demo mode" in console**
   - ✅ **This is normal!** System works fine in demo mode
   - Get Cohere API key for AI-powered features: [COHERE_SETUP.md](COHERE_SETUP.md)

2. **Playwright browsers not found**
   - ✅ **Already fixed!** Browsers installed automatically

3. **Python script errors**
   - ✅ **Already fixed!** String escaping corrected

4. **Port 5000 already in use**
   ```powershell
   # Windows PowerShell
   Get-Process -Id (Get-NetTCPConnection -LocalPort 5000).OwningProcess | Stop-Process -Force
   ```

### Getting Help

📖 **Full troubleshooting guide**: [SETUP_COMPLETE.md](SETUP_COMPLETE.md)

- Check the [Issues](../../issues) page for known problems
- Create a new issue for bugs or feature requests
- Refer to the [API documentation](#-api-endpoints) for integration details
## 🚀 Current Status

✅ **All systems operational and ready to use!**

- ✅ React frontend installed and configured
- ✅ Node.js backend with Express API
- ✅ Playwright browsers installed (Node.js + Python)
- ✅ Python environment configured
- ✅ LangChain + Cohere integration ready
- ✅ Demo mode working (no API key needed)
- ⚠️ **Optional**: Add Cohere API key for AI features ([5 min setup](COHERE_SETUP.md))

## 📚 Documentation

- **[SETUP_COMPLETE.md](SETUP_COMPLETE.md)** - Complete setup guide, features, troubleshooting
- **[COHERE_SETUP.md](COHERE_SETUP.md)** - Get your FREE AI API key (optional)
- **[.github/copilot-instructions.md](.github/copilot-instructions.md)** - Architecture overview

## 🚀 Next Steps

1. **Start the app**: `npm run dev`
2. **Try demo mode**: Test with any website (works without API key)
3. **Get AI features**: Follow [COHERE_SETUP.md](COHERE_SETUP.md) for FREE Cohere key
4. **Read full docs**: Check [SETUP_COMPLETE.md](SETUP_COMPLETE.md) for everything

---

Made with ❤️ using React, Node.js, Cohere AI, and Playwrightting
- [ ] CI/CD pipeline integration