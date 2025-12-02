import React from 'react';
import TestingAgent from './components/TestingAgent';
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="app-header">
        <h1>Testing Automation Agent</h1>
        <p>Automated test case generation and execution using AI</p>
      </header>
      <main className="container">
        <TestingAgent />
      </main>
    </div>
  );
}

export default App;