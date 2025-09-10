'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Meme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import { useAuth } from '@/app/lib/auth-provider';
import MixedMemeGrid from '@/app/ui/memes/mixed-meme-grid';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { HeartIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function LikedMemesPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [likedMemes, setLikedMemes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/');
    } else if (isAuthenticated) {
      loadLikedMemes();
    }
  }, [isAuthenticated, authLoading, router]);

  const loadLikedMemes = async () => {
    setIsLoading(true);
    setError('');

    try {
      const memes = await apiClient.getLikedMemesWithGitHub();
      setLikedMemes(memes);
    } catch (error: any) {
      setError(error.message || 'Failed to load liked memes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMemeUnlike = (memeId: string) => {
    // Remove the meme from the liked list
    setLikedMemes(prev => prev.filter(meme => meme.id !== memeId));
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
            <p className="text-gray-600">Please log in to view your liked memes.</p>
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
          <div className="flex items-center space-x-3 mb-4">
            <HeartIcon className="w-8 h-8 text-red-500" />
            <h1 className="text-3xl font-bold text-gray-900">Liked Memes</h1>
          </div>
          <p className="text-gray-600">
            Your collection of favorite memes that made you laugh
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-6">
            {error}
          </div>
        )}

        {/* Liked Memes Grid */}
        {likedMemes.length === 0 && !isLoading ? (
          <div className="text-center py-12">
            <HeartIcon className="mx-auto h-24 w-24 text-gray-400 mb-4" />
            <h3 className="text-xl font-medium text-gray-900 mb-2">No liked memes yet</h3>
            <p className="text-gray-500 mb-6">
              Start exploring and liking memes to build your personal collection of favorites!
            </p>
            <Link
              href="/memes"
              className="inline-flex items-center space-x-2 bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 transition-colors"
            >
              <span>Browse Memes</span>
            </Link>
          </div>
        ) : (
          <MixedMemeGrid
            memes={likedMemes}
            isLoading={isLoading}
            emptyMessage="You haven't liked any memes yet."
            searchable={true}
            onSearch={(query) => {
              // Filter memes locally by title or description
              if (!query) {
                loadLikedMemes();
                return;
              }
              
              const filtered = likedMemes.filter(meme => 
                meme.title.toLowerCase().includes(query.toLowerCase()) ||
                (meme.description && meme.description.toLowerCase().includes(query.toLowerCase()))
              );
              setLikedMemes(filtered);
            }}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}