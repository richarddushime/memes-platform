'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Meme, MixedMeme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import { useAuth } from '@/app/lib/auth-provider';
import MixedMemeCard from '@/app/ui/memes/mixed-meme-card';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { PlusIcon, PhotoIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function MyMemesPage() {
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const router = useRouter();
  const [memes, setMemes] = useState<Meme[]>([]);
  const [mixedMemes, setMixedMemes] = useState<MixedMeme[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/');
    } else if (isAuthenticated) {
      loadUserMemes();
    }
  }, [isAuthenticated, authLoading, router]);

  const convertToMixedMeme = (meme: Meme): MixedMeme => ({
    id: meme.meme_id,
    title: meme.title,
    image_url: meme.image_url || '',
    like_count: meme.like_count || 0,
    is_liked_by_user: meme.is_liked_by_user || false,
    source: 'local' as const,
    created_at: meme.created_at,
    created_by_username: meme.created_by_username || 'Unknown',
  });

  const loadUserMemes = async () => {
    setIsLoading(true);
    setError('');

    try {
      const userMemes = await apiClient.getUserMemes();
      setMemes(userMemes);
      
      // Convert to MixedMeme format
      const convertedMemes = userMemes.map(convertToMixedMeme);
      setMixedMemes(convertedMemes);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load your memes';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (!query) {
      setMixedMemes(memes.map(convertToMixedMeme));
      return;
    }
    
    const filtered = memes.filter(meme => 
      meme.title.toLowerCase().includes(query.toLowerCase()) ||
      (meme.description || '').toLowerCase().includes(query.toLowerCase())
    );
    setMixedMemes(filtered.map(convertToMixedMeme));
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <LoadingSpinner size="large" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h1>
            <p className="text-gray-600">Please log in to view your memes.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Memes</h1>
              <p className="text-gray-600 mt-2">
                Manage and view all your created memes
              </p>
            </div>
            <Link
              href="/generator/create"
              className="flex items-center space-x-2 bg-indigo-600 text-white px-4 py-2 rounded-md font-medium hover:bg-indigo-700 transition-colors"
            >
              <PlusIcon className="w-5 h-5" />
              <span>Create New Meme</span>
            </Link>
          </div>

          {/* User Stats */}
          {user && (
            <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div>
                  <div className="text-2xl font-bold text-indigo-600">
                    {user.total_memes_created || 0}
                  </div>
                  <div className="text-sm text-gray-500">Total Memes</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {user.total_likes_received || 0}
                  </div>
                  <div className="text-sm text-gray-500">Total Likes</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">
                    {user.total_views_received || 0}
                  </div>
                  <div className="text-sm text-gray-500">Total Views</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-6">
            {error}
          </div>
        )}

        {/* Search Bar */}
        {memes.length > 0 && (
          <div className="mb-6">
            <div className="relative max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search your memes..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
              />
            </div>
          </div>
        )}

        {/* Memes Grid */}
        {mixedMemes.length === 0 && !isLoading ? (
          <div className="text-center py-12">
            <PhotoIcon className="mx-auto h-24 w-24 text-gray-400 mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">No memes yet</h3>
            <p className="text-gray-500 mb-6">
              You haven&apos;t created any memes yet. Start creating and sharing your humor with the world!
            </p>
            <Link
              href="/generator/create"
              className="inline-flex items-center space-x-2 bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 transition-colors"
            >
              <PlusIcon className="w-5 h-5" />
              <span>Create Your First Meme</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {mixedMemes.map((meme, index) => (
              <MixedMemeCard
                key={meme.id || `meme-${index}`}
                meme={meme}
                showActions={true}
                size="medium"
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}