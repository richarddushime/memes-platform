'use client';

import Link from 'next/link';
import { useAuth } from '@/app/lib/auth-provider';
import { SparklesIcon, PhotoIcon, FireIcon } from '@heroicons/react/24/outline';

export default function HeroSection() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="relative bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white py-20 lg:py-32">
      <div className="container mx-auto px-4 text-center relative z-10">
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight">
          Spread The
          <span className="block text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
            Laughter
          </span>
        </h1>
        <p className="text-lg md:text-xl lg:text-2xl mb-8 max-w-3xl mx-auto leading-relaxed">
          Create, share, and discover the funniest memes on the internet. 
          Join our community of meme creators and spread joy one laugh at a time.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          {isAuthenticated ? (
            <>
              <Link
                href="/generator/create"
                className="flex items-center space-x-2 bg-white text-indigo-600 font-semibold px-8 py-4 rounded-full shadow-lg hover:bg-gray-100 transition-all transform hover:scale-105"
              >
                <SparklesIcon className="w-5 h-5" />
                <span>Create Meme</span>
              </Link>
              <Link
                href="/memes"
                className="flex items-center space-x-2 bg-transparent border-2 border-white text-white font-semibold px-8 py-4 rounded-full hover:bg-white hover:text-indigo-600 transition-all transform hover:scale-105"
              >
                <PhotoIcon className="w-5 h-5" />
                <span>Browse Memes</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/memes"
                className="flex items-center space-x-2 bg-white text-indigo-600 font-semibold px-8 py-4 rounded-full shadow-lg hover:bg-gray-100 transition-all transform hover:scale-105"
              >
                <PhotoIcon className="w-5 h-5" />
                <span>Browse Memes</span>
              </Link>
              <Link
                href="/memes/trending"
                className="flex items-center space-x-2 bg-transparent border-2 border-white text-white font-semibold px-8 py-4 rounded-full hover:bg-white hover:text-indigo-600 transition-all transform hover:scale-105"
              >
                <FireIcon className="w-5 h-5" />
                <span>Trending</span>
              </Link>
            </>
          )}
        </div>

        {/* Feature highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          <div className="text-center">
            <div className="bg-white/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <SparklesIcon className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Easy Creation</h3>
            <p className="text-indigo-100">
              Upload images or use our templates to create memes in seconds
            </p>
          </div>
          
          <div className="text-center">
            <div className="bg-white/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <FireIcon className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Trending Content</h3>
            <p className="text-indigo-100">
              Discover what&apos;s hot and trending in the meme community
            </p>
          </div>
          
          <div className="text-center">
            <div className="bg-white/10 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <PhotoIcon className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Share & Discover</h3>
            <p className="text-indigo-100">
              Share your creations and discover amazing content from others
            </p>
          </div>
        </div>
      </div>
      
      {/* Background overlay */}
      <div className="absolute inset-0 bg-black/20"></div>
      
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/5 rounded-full"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-white/5 rounded-full"></div>
      </div>
    </section>
  );
}