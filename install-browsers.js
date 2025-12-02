// Install Playwright browsers for both Node.js and Python
const { exec } = require('child_process');
const path = require('path');

async function installBrowsers() {
  console.log('🔄 Installing Playwright browsers...');
  
  // Install for Node.js
  console.log('📦 Installing Node.js Playwright browsers...');
  exec('npx playwright install chromium', (error, stdout, stderr) => {
    if (error) {
      console.log('⚠️ Node.js browser install failed (may already exist):', error.message);
    } else {
      console.log('✅ Node.js browsers installed');
    }
  });
  
  // Install for Python venv
  const pythonPath = process.platform === 'win32' ? 
    path.join(process.cwd(), '.venv', 'Scripts', 'python.exe') : 
    path.join(process.cwd(), '.venv', 'bin', 'python');
    
  console.log('🐍 Installing Python Playwright browsers...');
  exec(`"${pythonPath}" -m playwright install chromium`, (error, stdout, stderr) => {
    if (error) {
      console.log('⚠️ Python browser install failed:', error.message);
      console.log('💡 Try running manually: python -m playwright install chromium');
    } else {
      console.log('✅ Python browsers installed');
    }
    console.log('🎉 Browser installation complete!');
  });
}

installBrowsers();