'use client';

import { useState, useEffect } from 'react';
import { Meme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import MemeGrid from '@/app/ui/memes/meme-grid';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import { FireIcon } from '@heroicons/react/24/outline';

export default function TrendingPage() {
  const [trendingMemes, setTrendingMemes] = useState<Meme[]>([]);
  const [popularMemes, setPopularMemes] = useState<Meme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'trending' | 'popular'>('trending');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError('');

    try {
      const [trending, popular] = await Promise.all([
        apiClient.getTrendingMemes(),
        apiClient.getPopularMemes(),
      ]);

      setTrendingMemes(trending);
      setPopularMemes(popular);
    } catch (error: any) {
      setError(error.message || 'Failed to load trending memes');
    } finally {
      setIsLoading(false);
    }
  };

  const currentMemes = activeTab === 'trending' ? trendingMemes : popularMemes;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <FireIcon className="w-8 h-8 text-red-500" />
            <h1 className="text-4xl font-bold text-gray-900">Hot Right Now</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Discover the most trending and popular memes that are making everyone laugh today!
          </p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-1 inline-flex">
            <button
              onClick={() => setActiveTab('trending')}
              className={`px-6 py-2 rounded-md font-medium transition-colors ${
                activeTab === 'trending'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🔥 Trending
            </button>
            <button
              onClick={() => setActiveTab('popular')}
              className={`px-6 py-2 rounded-md font-medium transition-colors ${
                activeTab === 'popular'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              ⭐ Popular
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-6 max-w-2xl mx-auto">
            {error}
          </div>
        )}

        {/* Content */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 text-center">
            {activeTab === 'trending' ? 'Trending Memes' : 'Popular Memes'}
          </h2>
          <p className="text-gray-600 text-center mb-8">
            {activeTab === 'trending' 
              ? 'The hottest memes trending right now'
              : 'The most liked and shared memes of all time'
            }
          </p>
        </div>

        {/* Memes Grid */}
        <MemeGrid
          memes={currentMemes}
          isLoading={isLoading}
          emptyMessage={`No ${activeTab} memes available right now. Check back later!`}
        />
      </main>

      <Footer />
    </div>
  );
}