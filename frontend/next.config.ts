import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Remove rewrites to avoid conflicts with API client
  // The API client will handle the backend communication directly
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'raw.githubusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'github.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'laugh-it-out-memes.up.railway.app',
        port: '',
        pathname: '/**',
      },
    ],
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
