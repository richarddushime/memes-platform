import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    // Get the backend URL from environment variable or use Railway backend for production
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 
      (process.env.NODE_ENV === 'production' 
        ? 'https://laugh-it-out-memes.up.railway.app' 
        : 'http://localhost:8000');
    
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
      {
        source: '/media/:path*',
        destination: `${backendUrl}/media/:path*`,
      },
      {
        source: '/static/:path*',
        destination: `${backendUrl}/static/:path*`,
      },
    ];
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 
      (process.env.NODE_ENV === 'production' 
        ? 'https://laugh-it-out-memes.up.railway.app/api' 
        : 'http://localhost:8000/api'),
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL || 
      (process.env.NODE_ENV === 'production' 
        ? 'https://laugh-it-out-memes.up.railway.app' 
        : 'http://localhost:8000'),
  },
};

export default nextConfig;
