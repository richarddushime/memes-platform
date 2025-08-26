'use client';

import { useState, useEffect } from 'react';
import { MixedMeme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import MixedMemeGrid from '@/app/ui/memes/mixed-meme-grid';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import { FireIcon } from '@heroicons/react/24/outline';

export default function TrendingPage() {
  const [trendingMemes, setTrendingMemes] = useState<MixedMeme[]>([]);
  const [popularMemes, setPopularMemes] = useState<MixedMeme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'trending' | 'popular'>('trending');
  const [trendingPage, setTrendingPage] = useState(1);
  const [popularPage, setPopularPage] = useState(1);
  const [trendingHasMore, setTrendingHasMore] = useState(false);
  const [popularHasMore, setPopularHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async (reset = true) => {
    if (reset) {
      setIsLoading(true);
      setTrendingPage(1);
      setPopularPage(1);
    } else {
      setIsLoadingMore(true);
    }
    setError('');

    try {
      const currentTrendingPage = reset ? 1 : trendingPage;
      const currentPopularPage = reset ? 1 : popularPage;

      // Get mixed memes for trending and popular
      const [trendingResponse, popularResponse] = await Promise.all([
        apiClient.getMixedMemes({ 
          includeGitHub: true, 
          limit: 12,
          page: currentTrendingPage 
        }),
        apiClient.getMixedMemes({ 
          includeGitHub: true, 
          limit: 12,
          page: currentPopularPage 
        }),
      ]);

      if (reset) {
        // For trending, we'll use the mixed memes as they come (shuffled)
        setTrendingMemes(trendingResponse.results);
        setTrendingHasMore(!!trendingResponse.next);
        
        // For popular, we'll use a different shuffle of the same data
        setPopularMemes(popularResponse.results);
        setPopularHasMore(!!popularResponse.next);
             } else {
         // Append new memes for load more
         if (activeTab === 'trending') {
           setTrendingMemes(prev => {
             // Remove duplicates when appending
             const existingIds = new Set(prev.map(meme => meme.id));
             const newMemes = trendingResponse.results.filter(meme => !existingIds.has(meme.id));
             return [...prev, ...newMemes];
           });
           setTrendingHasMore(!!trendingResponse.next);
           setTrendingPage(prev => prev + 1);
         } else {
           setPopularMemes(prev => {
             // Remove duplicates when appending
             const existingIds = new Set(prev.map(meme => meme.id));
             const newMemes = popularResponse.results.filter(meme => !existingIds.has(meme.id));
             return [...prev, ...newMemes];
           });
           setPopularHasMore(!!popularResponse.next);
           setPopularPage(prev => prev + 1);
         }
       }
    } catch (error: any) {
      setError(error.message || 'Failed to load trending memes');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  const currentMemes = activeTab === 'trending' ? trendingMemes : popularMemes;
  const currentHasMore = activeTab === 'trending' ? trendingHasMore : popularHasMore;

  const handleLoadMore = () => {
    if (!isLoadingMore && currentHasMore) {
      loadData(false);
    }
  };

  const handleTabChange = (tab: 'trending' | 'popular') => {
    setActiveTab(tab);
    // Reset to page 1 when switching tabs
    if (tab === 'trending' && trendingMemes.length === 0) {
      loadData(true);
    } else if (tab === 'popular' && popularMemes.length === 0) {
      loadData(true);
    }
  };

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
            Discover the most trending and popular memes from our community and GitHub repository that are making everyone laugh today!
          </p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-1 inline-flex">
            <button
              onClick={() => handleTabChange('trending')}
              className={`px-6 py-2 rounded-md font-medium transition-colors ${
                activeTab === 'trending'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🔥 Trending
            </button>
            <button
              onClick={() => handleTabChange('popular')}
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
              ? 'The hottest memes from our community and GitHub repository trending right now'
              : 'The most liked and shared memes from our community and GitHub repository of all time'
            }
          </p>
        </div>

        {/* Memes Grid */}
        <MixedMemeGrid
          memes={currentMemes}
          isLoading={isLoading}
          emptyMessage={`No ${activeTab} memes available right now. Check back later!`}
        />

        {/* Load More Button */}
        {currentHasMore && !isLoading && !isLoadingMore && (
          <div className="flex justify-center mt-8">
            <button
              onClick={handleLoadMore}
              className="bg-indigo-600 text-white px-8 py-3 rounded-md font-medium hover:bg-indigo-700 transition-colors flex items-center space-x-2"
            >
              <span>Load More {activeTab === 'trending' ? 'Trending' : 'Popular'} Memes</span>
              {isLoadingMore && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              )}
            </button>
          </div>
        )}

        {/* Loading indicator for load more */}
        {isLoadingMore && (
          <div className="flex justify-center mt-8">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}