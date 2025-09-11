'use client';

import { useState, useEffect } from 'react';
import { apiDebugger } from '@/app/lib/debug-api';
import { 
  BugAntIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  ExclamationTriangleIcon,
  ClipboardDocumentIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

interface TestResult {
  name: string;
  success: boolean;
  status?: number;
  error?: string;
  details?: any;
  responseTime?: number;
}

export default function DebugPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [environmentInfo, setEnvironmentInfo] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      setEnvironmentInfo(apiDebugger.getEnvironmentInfo());
    }
  }, [isOpen]);

  const runDiagnostics = async () => {
    setIsRunning(true);
    setTestResults([]);

    const results: TestResult[] = [];

    // Test 1: API Health Check
    try {
      const apiTest = await apiDebugger.testAPIConnectivity();
      results.push({
        name: 'API Health Check',
        success: apiTest.success,
        status: apiTest.status,
        error: apiTest.error,
        details: apiTest.details,
        responseTime: apiTest.responseTime,
      });
    } catch (error) {
      results.push({
        name: 'API Health Check',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    // Test 2: GitHub API
    try {
      const githubTest = await apiDebugger.testGitHubAPI();
      results.push({
        name: 'GitHub API',
        success: githubTest.success,
        status: githubTest.status,
        error: githubTest.error,
        details: githubTest.rateLimit,
      });
    } catch (error) {
      results.push({
        name: 'GitHub API',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    // Test 3: Environment Check
    const envInfo = apiDebugger.getEnvironmentInfo();
    results.push({
      name: 'Environment Check',
      success: !!(envInfo.apiUrl && envInfo.nodeEnv),
      details: envInfo,
    });

    setTestResults(results);
    setIsRunning(false);
  };

  const copyLogs = () => {
    const logs = apiDebugger.getLogsAsString();
    navigator.clipboard.writeText(logs).then(() => {
      alert('Debug logs copied to clipboard!');
    });
  };

  const clearLogs = () => {
    apiDebugger.clearLogs();
    alert('Debug logs cleared!');
  };

  const getStatusIcon = (success: boolean) => {
    if (success) {
      return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
    } else {
      return <XCircleIcon className="w-5 h-5 text-red-500" />;
    }
  };

  const getStatusColor = (success: boolean) => {
    return success ? 'text-green-600' : 'text-red-600';
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 left-4 bg-red-600 text-white rounded-lg px-3 py-2 shadow-lg hover:shadow-xl transition-shadow z-50"
        title="Debug Panel"
      >
        <BugAntIcon className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <BugAntIcon className="w-5 h-5" />
              <span>Production Debug Panel</span>
            </h2>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Environment Info */}
          {environmentInfo && (
            <div className="mb-6">
              <h3 className="text-md font-medium text-gray-900 mb-3">Environment Information</h3>
              <div className="bg-gray-50 rounded-lg p-3 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <div><strong>Environment:</strong> {environmentInfo.nodeEnv}</div>
                  <div><strong>API URL:</strong> {environmentInfo.apiUrl}</div>
                  <div><strong>GitHub Token:</strong> {environmentInfo.hasGitHubToken ? '✅ Present' : '❌ Missing'}</div>
                  <div><strong>Current URL:</strong> {environmentInfo.url}</div>
                </div>
              </div>
            </div>
          )}

          {/* Test Results */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-md font-medium text-gray-900">Diagnostic Tests</h3>
              <button
                onClick={runDiagnostics}
                disabled={isRunning}
                className="flex items-center space-x-2 bg-blue-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <ArrowPathIcon className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
                <span>{isRunning ? 'Running...' : 'Run Tests'}</span>
              </button>
            </div>

            {testResults.length > 0 && (
              <div className="space-y-3">
                {testResults.map((result, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(result.success)}
                        <span className={`font-medium ${getStatusColor(result.success)}`}>
                          {result.name}
                        </span>
                      </div>
                      {result.responseTime && (
                        <span className="text-xs text-gray-500">
                          {result.responseTime}ms
                        </span>
                      )}
                    </div>
                    
                    {result.status && (
                      <div className="text-xs text-gray-600 mb-1">
                        Status: {result.status}
                      </div>
                    )}
                    
                    {result.error && (
                      <div className="text-xs text-red-600 mb-1">
                        Error: {result.error}
                      </div>
                    )}
                    
                    {result.details && (
                      <details className="text-xs">
                        <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                          View Details
                        </summary>
                        <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-x-auto">
                          {JSON.stringify(result.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Debug Logs */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-md font-medium text-gray-900">Debug Logs</h3>
              <div className="flex space-x-2">
                <button
                  onClick={copyLogs}
                  className="flex items-center space-x-1 bg-gray-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-gray-700 transition-colors"
                >
                  <ClipboardDocumentIcon className="w-4 h-4" />
                  <span>Copy Logs</span>
                </button>
                <button
                  onClick={clearLogs}
                  className="flex items-center space-x-1 bg-red-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-red-700 transition-colors"
                >
                  <span>Clear</span>
                </button>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-3 max-h-40 overflow-y-auto">
              <pre className="text-xs text-gray-700 whitespace-pre-wrap">
                {apiDebugger.getLogsAsString() || 'No debug logs available. Run some API calls to see logs here.'}
              </pre>
            </div>
          </div>

          {/* Common Issues */}
          <div>
            <h3 className="text-md font-medium text-gray-900 mb-3">Common Issues & Solutions</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-start space-x-2">
                <ExclamationTriangleIcon className="w-4 h-4 text-yellow-500 mt-0.5" />
                <div>
                  <strong>500 Server Error:</strong> Backend API is down or misconfigured. Check Railway deployment.
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <ExclamationTriangleIcon className="w-4 h-4 text-yellow-500 mt-0.5" />
                <div>
                  <strong>CORS Issues:</strong> Frontend domain not allowed. Check CORS_ALLOWED_ORIGINS in Django settings.
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <ExclamationTriangleIcon className="w-4 h-4 text-yellow-500 mt-0.5" />
                <div>
                  <strong>GitHub Rate Limits:</strong> Add NEXT_PUBLIC_GITHUB_TOKEN to increase limits from 60 to 5000/hour.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
