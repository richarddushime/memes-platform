'use client';

import { useState, useEffect } from 'react';

export default function ProductionDebug() {
  const [envInfo, setEnvInfo] = useState<any>({});
  const [apiTest, setApiTest] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Collect environment information
    setEnvInfo({
      NODE_ENV: process.env.NODE_ENV,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL,
      NEXT_PUBLIC_FRONTEND_URL: process.env.NEXT_PUBLIC_FRONTEND_URL,
      location: typeof window !== 'undefined' ? window.location.href : 'SSR',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'SSR',
    });
  }, []);

  const testBackendConnection = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('https://laugh-it-out-memes.up.railway.app/health/');
      const data = await response.json();
      setApiTest({
        status: response.status,
        ok: response.ok,
        data,
        url: response.url,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      setApiTest({
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsLoading(false);
    }
  };

  const testApiEndpoint = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('https://laugh-it-out-memes.up.railway.app/api/auth/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://laugh-it-out-memes.vercel.app'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'testpassword'
        })
      });
      
      const data = await response.json();
      setApiTest({
        status: response.status,
        ok: response.ok,
        data,
        url: response.url,
        headers: Object.fromEntries(response.headers.entries()),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      setApiTest({
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-gray-100 rounded-lg">
      <h3 className="text-lg font-semibold mb-4">Production Debug Information</h3>
      
      <div className="space-y-4">
        <div>
          <h4 className="font-medium">Environment Variables:</h4>
          <div className="bg-white p-3 rounded border text-sm">
            {Object.entries(envInfo).map(([key, value]) => (
              <div key={key} className="mb-1">
                <span className="font-mono text-blue-600">{key}:</span> {String(value)}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <button
            onClick={testBackendConnection}
            disabled={isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? 'Testing...' : 'Test Backend Health'}
          </button>
          
          <button
            onClick={testApiEndpoint}
            disabled={isLoading}
            className="ml-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
          >
            {isLoading ? 'Testing...' : 'Test API Endpoint'}
          </button>
        </div>

        {apiTest && (
          <div>
            <h4 className="font-medium">Test Result:</h4>
            <pre className="bg-white p-3 rounded border text-sm overflow-auto max-h-64">
              {JSON.stringify(apiTest, null, 2)}
            </pre>
          </div>
        )}

        <div>
          <h4 className="font-medium">Troubleshooting Steps:</h4>
          <div className="bg-yellow-50 p-3 rounded border text-sm">
            <ol className="list-decimal list-inside space-y-1">
              <li>Check if Railway backend is running and healthy</li>
              <li>Verify PostgreSQL service is connected in Railway</li>
              <li>Ensure environment variables are set in Vercel</li>
              <li>Check CORS configuration in Django settings</li>
              <li>Verify API endpoints are accessible</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
