// API Debugging utilities for production issues
interface DebugInfo {
  url: string;
  method: string;
  status?: number;
  statusText?: string;
  response?: any;
  error?: string;
  timestamp: string;
  userAgent: string;
  environment: string;
}

class APIDebugger {
  private static instance: APIDebugger;
  private debugLogs: DebugInfo[] = [];
  private readonly MAX_LOGS = 50;

  static getInstance(): APIDebugger {
    if (!APIDebugger.instance) {
      APIDebugger.instance = new APIDebugger();
    }
    return APIDebugger.instance;
  }

  logRequest(url: string, method: string, status?: number, statusText?: string, response?: any, error?: string) {
    const debugInfo: DebugInfo = {
      url,
      method,
      status,
      statusText,
      response,
      error,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      environment: process.env.NODE_ENV || 'unknown',
    };

    this.debugLogs.unshift(debugInfo);
    
    // Keep only the last MAX_LOGS entries
    if (this.debugLogs.length > this.MAX_LOGS) {
      this.debugLogs = this.debugLogs.slice(0, this.MAX_LOGS);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.group(`🔍 API Debug: ${method} ${url}`);
      console.log('Status:', status, statusText);
      console.log('Response:', response);
      if (error) console.error('Error:', error);
      console.log('Timestamp:', debugInfo.timestamp);
      console.groupEnd();
    }
  }

  getLogs(): DebugInfo[] {
    return [...this.debugLogs];
  }

  clearLogs(): void {
    this.debugLogs = [];
  }

  getLogsAsString(): string {
    return JSON.stringify(this.debugLogs, null, 2);
  }

  // Test API connectivity
  async testAPIConnectivity(): Promise<{
    success: boolean;
    status?: number;
    error?: string;
    responseTime?: number;
    details: any;
  }> {
    const startTime = Date.now();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 
      (process.env.NODE_ENV === 'production' 
        ? 'https://laugh-it-out-memes.up.railway.app/api' 
        : 'http://localhost:8000/api');

    try {
      const response = await fetch(`${apiUrl}/health/`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const responseTime = Date.now() - startTime;
      const responseData = await response.json();

      this.logRequest(
        `${apiUrl}/health/`,
        'GET',
        response.status,
        response.statusText,
        responseData
      );

      return {
        success: response.ok,
        status: response.status,
        responseTime,
        details: responseData,
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      this.logRequest(
        `${apiUrl}/health/`,
        'GET',
        undefined,
        undefined,
        undefined,
        errorMessage
      );

      return {
        success: false,
        error: errorMessage,
        responseTime,
        details: { error: errorMessage },
      };
    }
  }

  // Test GitHub API connectivity
  async testGitHubAPI(): Promise<{
    success: boolean;
    status?: number;
    error?: string;
    rateLimit?: {
      limit: number;
      remaining: number;
      reset: number;
    };
  }> {
    const githubToken = process.env.NEXT_PUBLIC_GITHUB_TOKEN;
    const headers: HeadersInit = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'MemesWebApp/1.0',
    };

    if (githubToken) {
      headers['Authorization'] = `token ${githubToken}`;
    }

    try {
      const response = await fetch('https://api.github.com/rate_limit', { headers });
      const data = await response.json();

      this.logRequest(
        'https://api.github.com/rate_limit',
        'GET',
        response.status,
        response.statusText,
        data
      );

      return {
        success: response.ok,
        status: response.status,
        rateLimit: data.rate,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      this.logRequest(
        'https://api.github.com/rate_limit',
        'GET',
        undefined,
        undefined,
        undefined,
        errorMessage
      );

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  // Get environment information
  getEnvironmentInfo(): any {
    return {
      nodeEnv: process.env.NODE_ENV,
      apiUrl: process.env.NEXT_PUBLIC_API_URL,
      hasGitHubToken: !!process.env.NEXT_PUBLIC_GITHUB_TOKEN,
      githubTokenPrefix: process.env.NEXT_PUBLIC_GITHUB_TOKEN?.substring(0, 10) + '...',
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      url: window.location.href,
    };
  }
}

export const apiDebugger = APIDebugger.getInstance();

// Enhanced fetch with debugging
export async function debugFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const startTime = Date.now();
  
  try {
    const response = await fetch(url, options);
    const responseTime = Date.now() - startTime;
    
    // Clone response to read body without consuming it
    const responseClone = response.clone();
    let responseData;
    
    try {
      responseData = await responseClone.json();
    } catch {
      try {
        responseData = await responseClone.text();
      } catch {
        responseData = 'Unable to parse response body';
      }
    }

    apiDebugger.logRequest(
      url,
      options.method || 'GET',
      response.status,
      response.statusText,
      responseData
    );

    return response;
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    apiDebugger.logRequest(
      url,
      options.method || 'GET',
      undefined,
      undefined,
      undefined,
      errorMessage
    );
    
    throw error;
  }
}

export default apiDebugger;
