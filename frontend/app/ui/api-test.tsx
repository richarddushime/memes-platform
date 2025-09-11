'use client';

import { useState } from 'react';
import { apiClient } from '@/app/lib/api';

export default function ApiTest() {
  const [status, setStatus] = useState<string>('');
  const [user, setUser] = useState<any>(null);
  const [error, setError] = useState<string>('');

  const testConnection = async () => {
    try {
      setStatus('Testing connection...');
      setError('');
      
      // Test registration
      const registerData = {
        username: `testuser_${Date.now()}`,
        email: `test${Date.now()}@example.com`,
        password: 'testpass123',
        password_confirm: 'testpass123'
      };

      const registerResponse = await apiClient.register(registerData);
      setStatus('Registration successful!');
      setUser(registerResponse.user);
      
      // Test login
      await apiClient.login({
        email: registerData.email,
        password: registerData.password
      });
      setStatus('Login successful! User authenticated.');
      
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Connection failed';
      setError(errorMessage);
      setStatus('Failed');
    }
  };

  const testMemes = async () => {
    try {
      setStatus('Fetching memes...');
      const memes = await apiClient.getMemes();
      setStatus(`Found ${memes.count} memes`);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch memes';
      setError(errorMessage);
      setStatus('Failed');
    }
  };

  const testTemplates = async () => {
    try {
      setStatus('Fetching templates...');
      const templates = await apiClient.getTemplates();
      setStatus(`Found ${templates.count} templates`);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch templates';
      setError(errorMessage);
      setStatus('Failed');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4">API Connection Test</h2>
      
      <div className="space-y-4">
        <div className="flex gap-4">
          <button
            onClick={testConnection}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Test Auth Connection
          </button>
          
          <button
            onClick={testMemes}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          >
            Test Memes API
          </button>
          
          <button
            onClick={testTemplates}
            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
          >
            Test Templates API
          </button>
        </div>

        {status && (
          <div className="p-3 bg-gray-100 rounded">
            <strong>Status:</strong> {status}
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-100 text-red-700 rounded">
            <strong>Error:</strong> {error}
          </div>
        )}

        {user && (
          <div className="p-3 bg-green-100 rounded">
            <strong>User Created:</strong>
            <pre className="mt-2 text-sm">{JSON.stringify(user, null, 2)}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
