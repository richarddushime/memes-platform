'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Meme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import MemeCard from '@/app/ui/memes/meme-card';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { ArrowRightIcon } from '@heroicons/react/24/outline';

export default function FeaturedMemes() {
  const [featuredMemes, setFeaturedMemes] = useState<Meme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadFeaturedMemes();
  }, []);

  const loadFeaturedMemes = async () => {
    try {
      // Get trending memes as featured content
      const trending = await apiClient.getTrendingMemes();
      console.log('Trending memes response:', trending);
      console.log('First meme:', trending[0]);
      setFeaturedMemes(trending.slice(0, 6)); // Show only first 6
    } catch (error: any) {
      setError(error.message || 'Failed to load featured memes');
    } finally {
      setIsLoading(false);
    }
  };

  if (error) {
    return null; // Silently fail for home page component
  }

  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Featured Memes
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Check out the most popular and trending memes that are making everyone laugh right now!
          </p>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="large" />
          </div>
        ) : featuredMemes.length > 0 ? (
          <>
            {/* Memes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {featuredMemes.map((meme, index) => (
                <MemeCard
                  key={meme.meme_id || `meme-${index}`}
                  meme={meme}
                  size="medium"
                />
              ))}
            </div>

            {/* View All Button */}
            <div className="text-center">
              <Link
                href="/memes"
                className="inline-flex items-center space-x-2 bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 transition-colors"
              >
                <span>View All Memes</span>
                <ArrowRightIcon className="w-5 h-5" />
              </Link>
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">No featured memes available at the moment.</p>
            <Link
              href="/memes"
              className="inline-flex items-center space-x-2 mt-4 text-indigo-600 hover:text-indigo-700 font-medium"
            >
              <span>Browse all memes</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}