'use client';

import Link from 'next/link';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';

export default function VideosPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      
      <main className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full text-center">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            {/* Icon */}
            <div className="mx-auto h-24 w-24 text-gray-400 mb-6">
              <svg
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                className="w-full h-full"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Videos Coming Soon!
            </h1>
            
            <p className="text-gray-600 mb-6">
              We&apos;re working hard to bring you amazing video content. Stay tuned for updates!
            </p>
            
            <div className="space-y-4">
              <Link
                href="/memes"
                className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors"
              >
                Browse Memes Instead
              </Link>
              
              <div className="text-sm text-gray-500">
                <p>In the meantime, check out our trending memes!</p>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
