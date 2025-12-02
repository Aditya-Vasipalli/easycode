import React, { useState } from 'react';
import axios from 'axios';

interface TestingAgentState {
  websiteUrl: string;
  testInstructions: string;
  gherkinScript: string;
  status: 'idle' | 'generating-gherkin' | 'ready-to-run' | 'running-tests' | 'completed' | 'error';
  report: string;
  error: string;
  currentStep: number;
}

const TestingAgent: React.FC = () => {
  const [state, setState] = useState<TestingAgentState>({
    websiteUrl: '',
    testInstructions: '',
    gherkinScript: '',
    status: 'idle',
    report: '',
    error: '',
    currentStep: 1
  });

  const steps = [
    { id: 1, label: 'Input Details' },
    { id: 2, label: 'Generate Gherkin' },
    { id: 3, label: 'Run Tests' },
    { id: 4, label: 'View Report' }
  ];

  const handleGenerateTestCase = async () => {
    if (!state.websiteUrl || !state.testInstructions) {
      setState(prev => ({ ...prev, error: 'Please provide both website URL and test instructions' }));
      return;
    }

    setState(prev => ({ 
      ...prev, 
      status: 'generating-gherkin', 
      error: '', 
      currentStep: 2,
      gherkinScript: '',
      report: ''
    }));

    try {
      const response = await axios.post('/api/generate-gherkin', {
        websiteUrl: state.websiteUrl,
        testInstructions: state.testInstructions
      });

      setState(prev => ({ 
        ...prev, 
        gherkinScript: response.data.gherkinScript,
        status: 'ready-to-run',
        currentStep: 3
      }));
    } catch (error: any) {
      setState(prev => ({ 
        ...prev, 
        status: 'error',
        error: error.response?.data?.error || 'Failed to generate Gherkin script'
      }));
    }
  };

  const handleRunTests = async () => {
    setState(prev => ({ 
      ...prev, 
      status: 'running-tests',
      error: '',
      report: ''
    }));

    try {
      const response = await axios.post('/api/run-tests', {
        websiteUrl: state.websiteUrl,
        gherkinScript: state.gherkinScript,
        testInstructions: state.testInstructions
      });

      setState(prev => ({ 
        ...prev, 
        report: response.data.report,
        status: 'completed',
        currentStep: 4
      }));
    } catch (error: any) {
      setState(prev => ({ 
        ...prev, 
        status: 'error',
        error: error.response?.data?.error || 'Failed to run tests'
      }));
    }
  };

  const handleReset = () => {
    setState({
      websiteUrl: '',
      testInstructions: '',
      gherkinScript: '',
      status: 'idle',
      report: '',
      error: '',
      currentStep: 1
    });
  };

  const getStepStatus = (stepId: number) => {
    if (stepId < state.currentStep) return 'completed';
    if (stepId === state.currentStep) return 'active';
    return 'pending';
  };

  const getStatusIndicator = () => {
    switch (state.status) {
      case 'generating-gherkin':
        return <span className="status-indicator status-processing">
          <span className="loading-spinner"></span>Generating Gherkin Script...
        </span>;
      case 'running-tests':
        return <span className="status-indicator status-processing">
          <span className="loading-spinner"></span>Running Tests...
        </span>;
      case 'completed':
        return <span className="status-indicator status-completed">✓ Tests Completed</span>;
      case 'error':
        return <span className="status-indicator status-error">✗ Error Occurred</span>;
      default:
        return <span className="status-indicator status-pending">Ready to Start</span>;
    }
  };

  return (
    <div>
      {/* Progress Steps */}
      <div className="card">
        <div className="step-indicator">
          {steps.map((step) => (
            <React.Fragment key={step.id}>
              <div className={`step step-${getStepStatus(step.id)}`}>
                {step.id}
              </div>
              <span className="step-text">{step.label}</span>
              {step.id < steps.length && <div style={{ flex: 1, height: '2px', backgroundColor: '#e5e7eb', margin: '0 12px' }} />}
            </React.Fragment>
          ))}
        </div>
        {getStatusIndicator()}
      </div>

      {/* Input Form */}
      <div className="card">
        <h2>Test Configuration</h2>
        
        <div className="form-group">
          <label className="form-label">Website URL</label>
          <input
            type="url"
            className="form-input"
            placeholder="https://example.com"
            value={state.websiteUrl}
            onChange={(e) => setState(prev => ({ ...prev, websiteUrl: e.target.value }))}
            disabled={state.status === 'generating-gherkin' || state.status === 'running-tests'}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Test Instructions</label>
          <textarea
            className="form-textarea"
            placeholder="Describe what you want to test on the website. For example: 'Test the login functionality with valid credentials' or 'Test the checkout process for an e-commerce site'"
            value={state.testInstructions}
            onChange={(e) => setState(prev => ({ ...prev, testInstructions: e.target.value }))}
            disabled={state.status === 'generating-gherkin' || state.status === 'running-tests'}
          />
        </div>

        <button
          className="btn btn-primary"
          onClick={handleGenerateTestCase}
          disabled={state.status === 'generating-gherkin' || state.status === 'running-tests' || !state.websiteUrl || !state.testInstructions}
        >
          {state.status === 'generating-gherkin' ? 'Generating...' : 'Generate Test Case'}
        </button>

        {state.currentStep > 1 && (
          <button
            className="btn"
            onClick={handleReset}
            disabled={state.status === 'generating-gherkin' || state.status === 'running-tests'}
          >
            Reset
          </button>
        )}
      </div>

      {/* Gherkin Script Review */}
      {state.gherkinScript && (
        <div className="card">
          <h2>Generated Gherkin Script</h2>
          <p>Please review the generated test script below and click "Run Tests" to execute:</p>
          
          <div className="gherkin-preview">
            {state.gherkinScript}
          </div>

          <button
            className="btn btn-success"
            onClick={handleRunTests}
            disabled={state.status === 'running-tests'}
          >
            {state.status === 'running-tests' ? 'Running Tests...' : 'Run Tests'}
          </button>
        </div>
      )}

      {/* Error Display */}
      {state.error && (
        <div className="card">
          <div className="error-message">
            <strong>Error:</strong> {state.error}
          </div>
        </div>
      )}

      {/* Test Report */}
      {state.report && (
        <div className="card">
          <h2>Test Report</h2>
          <div className="report-content">
            {state.report}
          </div>
        </div>
      )}
    </div>
  );
};

export default TestingAgent;