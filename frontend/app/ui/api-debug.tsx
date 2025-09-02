'use client';

import { useState } from 'react';
import { apiClient } from '@/app/lib/api';

export default function ApiDebug() {
  const [testResult, setTestResult] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const testApiConnection = async () => {
    setIsLoading(true);
    setTestResult('');
    
    try {
      // Test the health endpoint
      const response = await fetch('https://laugh-it-out-memes.up.railway.app/health/');
      const data = await response.json();
      
      setTestResult(JSON.stringify({
        status: response.status,
        ok: response.ok,
        data,
        url: response.url
      }, null, 2));
    } catch (error) {
      setTestResult(`Error: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testAuthEndpoint = async () => {
    setIsLoading(true);
    setTestResult('');
    
    try {
      const response = await fetch('https://laugh-it-out-memes.up.railway.app/api/auth/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'testpassword'
        })
      });
      
      const data = await response.json();
      
      setTestResult(JSON.stringify({
        status: response.status,
        ok: response.ok,
        data,
        url: response.url
      }, null, 2));
    } catch (error) {
      setTestResult(`Error: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-gray-100 rounded-lg">
      <h3 className="text-lg font-semibold mb-4">API Debug Information</h3>
      
      <div className="space-y-4">
        <div>
          <h4 className="font-medium">Environment Variables:</h4>
          <div className="bg-white p-3 rounded border text-sm">
            <div>NODE_ENV: {process.env.NODE_ENV}</div>
            <div>NEXT_PUBLIC_API_URL: {process.env.NEXT_PUBLIC_API_URL || 'Not set'}</div>
            <div>NEXT_PUBLIC_BACKEND_URL: {process.env.NEXT_PUBLIC_BACKEND_URL || 'Not set'}</div>
          </div>
        </div>

        <div>
          <h4 className="font-medium">API Client Configuration:</h4>
          <div className="bg-white p-3 rounded border text-sm">
            <div>Base URL: {apiClient['baseUrl'] || 'Not accessible'}</div>
          </div>
        </div>

        <div className="space-y-2">
          <button
            onClick={testApiConnection}
            disabled={isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? 'Testing...' : 'Test Health Endpoint'}
          </button>
          
          <button
            onClick={testAuthEndpoint}
            disabled={isLoading}
            className="ml-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
          >
            {isLoading ? 'Testing...' : 'Test Auth Endpoint'}
          </button>
        </div>

        {testResult && (
          <div>
            <h4 className="font-medium">Test Result:</h4>
            <pre className="bg-white p-3 rounded border text-sm overflow-auto max-h-64">
              {testResult}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
