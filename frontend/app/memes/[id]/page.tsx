'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Meme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import UserCard from '@/app/ui/users/user-card';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { 
  HeartIcon, 
  ShareIcon, 
  EyeIcon,
  ArrowDownTrayIcon,
  CalendarIcon,
  TagIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { 
  formatLargeNumber, 
  getCategoryColor, 
  copyToClipboard, 
  formatDate,
} from '@/app/lib/utils';

export default function MemeDetailPage() {
  const params = useParams();
  const memeId = params.id as string;
  
  const [meme, setMeme] = useState<Meme | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isLiking, setIsLiking] = useState(false);

  const loadMeme = useCallback(async () => {
    if (!memeId || memeId === 'undefined') {
      setError('Invalid meme ID');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const memeData = await apiClient.getMeme(memeId);
      setMeme(memeData);
      setIsLiked(memeData.is_liked_by_user);
      setLikeCount(memeData.like_count || 0);
      
      // Record view
      await apiClient.recordView(memeId);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load meme';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [memeId]);

  useEffect(() => {
    if (memeId && memeId !== 'undefined') {
      loadMeme();
    }
  }, [memeId, loadMeme]);

  const handleLike = async () => {
    if (isLiking || !meme) return;

    setIsLiking(true);
    try {
      if (isLiked) {
        await apiClient.unlikeMeme(meme.meme_id);
        setLikeCount(prev => prev - 1);
        setIsLiked(false);
      } else {
        await apiClient.likeMeme(meme.meme_id);
        setLikeCount(prev => prev + 1);
        setIsLiked(true);
      }
      
      // Refresh meme data to ensure persistence
      try {
        const updatedMeme = await apiClient.getMeme(meme.meme_id);
        setMeme(updatedMeme);
        setIsLiked(updatedMeme.is_liked_by_user);
        setLikeCount(updatedMeme.like_count || 0);
      } catch (refreshError) {
        console.warn('Failed to refresh meme data after like:', refreshError);
        // Don't throw here as the like action was successful
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = async () => {
    if (!meme) return;
    
    try {
      await apiClient.shareMeme(meme.meme_id);
      const shareText = `Spread The Laughter
Check out this awesome memes! 😂
from our meme collection! 🎭

${meme.image_url}

🤣 There is more   funniest thing I've seen today!

Discover and explore memes from our community and have fun 

 ${window.location.origin}/ `;
      await copyToClipboard(shareText);
      // You could add a toast notification here
    } catch (error) {
      console.error('Failed to share meme:', error);
    }
  };

  if (isLoading) {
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

  if (error || !meme) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md mx-auto px-4">
            <div className="mb-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.29-1.009-5.824-2.709M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Oops! Meme Not Found</h1>
              <p className="text-gray-600">
                {error ? 
                  (error.includes('Network error') ? 
                    'Unable to load the meme. Please check your internet connection and try again.' :
                    error.includes('HTTP error') ?
                    'The meme you\'re looking for might have been removed or doesn\'t exist.' :
                    error) :
                  'The meme you\'re looking for might have been removed, made private, or doesn\'t exist yet.'
                }
              </p>
            </div>
            <div className="space-y-3">
              <Link 
                href="/memes" 
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
              >
                Browse All Memes
              </Link>
              <div>
                <Link 
                  href="/memes/trending" 
                  className="text-indigo-600 hover:text-indigo-700 text-sm"
                >
                  Or check out trending memes →
                </Link>
              </div>
            </div>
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
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            {/* Meme Image */}
            <div className="relative">
              {meme.image_url && meme.image_url.trim() !== '' ? (
                <Image
                  src={meme.image_url}
                  alt={meme.title}
                  width={800}
                  height={400}
                  className="w-full h-auto max-h-96 object-contain bg-gray-100"
                />
              ) : (
                <div className="w-full h-96 bg-gray-200 flex items-center justify-center">
                  <div className="text-center">
                    <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-gray-500">No image available</p>
                  </div>
                </div>
              )}
              
              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col space-y-2">
                {meme.category && (
                  <span className={`px-3 py-1 text-sm font-medium rounded-full border ${getCategoryColor(meme.category)}`}>
                    {meme.category}
                  </span>
                )}
                {meme.is_featured && (
                  <span className="px-3 py-1 text-sm font-medium rounded-full bg-yellow-100 text-yellow-800 border border-yellow-200">
                    Featured
                  </span>
                )}
                {meme.is_trending && (
                  <span className="px-3 py-1 text-sm font-medium rounded-full bg-red-100 text-red-800 border border-red-200">
                    Trending
                  </span>
                )}
              </div>
            </div>

            {/* Meme Info */}
            <div className="p-6">
              {/* Title and Description */}
              <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-3">{meme.title}</h1>
                {meme.description && (
                  <p className="text-gray-600 text-lg leading-relaxed">{meme.description}</p>
                )}
              </div>

              {/* Tags */}
              {meme.tags && meme.tags.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center space-x-2 mb-2">
                    <TagIcon className="w-5 h-5 text-gray-500" />
                    <span className="text-sm font-medium text-gray-700">Tags</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {meme.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 text-sm text-indigo-600 bg-indigo-50 rounded-full border border-indigo-200 hover:bg-indigo-100 transition-colors cursor-pointer"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Creator Info */}
              {meme.created_by && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Created by</h3>
                  <UserCard user={meme.created_by} size="medium" />
                </div>
              )}

              {/* Stats and Actions */}
              <div className="border-t border-gray-200 pt-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-6">
                    {/* Like Button */}
                    <button
                      onClick={handleLike}
                      disabled={isLiking}
                      className={`flex items-center space-x-2 px-4 py-2 rounded-md font-medium transition-colors ${
                        isLiked 
                          ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100' 
                          : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                      } ${isLiking ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {isLiked ? (
                        <HeartSolidIcon className="w-5 h-5" />
                      ) : (
                        <HeartIcon className="w-5 h-5" />
                      )}
                      <span>{formatLargeNumber(likeCount)} Likes</span>
                    </button>

                    {/* Share Button */}
                    <button
                      onClick={handleShare}
                      className="flex items-center space-x-2 px-4 py-2 rounded-md font-medium bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 transition-colors"
                    >
                      <ShareIcon className="w-5 h-5" />
                      <span>{formatLargeNumber(meme.share_count)} Shares</span>
                    </button>
                  </div>

                  {/* Download Button */}
                  <a
                    href={meme.image_url}
                    download={`${meme.title}.jpg`}
                    className="flex items-center space-x-2 px-4 py-2 rounded-md font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                  >
                    <ArrowDownTrayIcon className="w-5 h-5" />
                    <span>Download</span>
                  </a>
                </div>

                {/* Additional Stats */}
                <div className="grid grid-cols-3 gap-4 text-center py-4 bg-gray-50 rounded-lg">
                  <div>
                    <div className="flex items-center justify-center space-x-1 text-gray-600">
                      <EyeIcon className="w-5 h-5" />
                      <span className="font-semibold">{formatLargeNumber(meme.view_count)}</span>
                    </div>
                    <div className="text-sm text-gray-500">Views</div>
                  </div>
                  <div>
                    <div className="flex items-center justify-center space-x-1 text-gray-600">
                      <ArrowDownTrayIcon className="w-5 h-5" />
                      <span className="font-semibold">{formatLargeNumber(meme.downloads)}</span>
                    </div>
                    <div className="text-sm text-gray-500">Downloads</div>
                  </div>
                  <div>
                    <div className="flex items-center justify-center space-x-1 text-gray-600">
                      <CalendarIcon className="w-5 h-5" />
                      <span className="font-semibold">{formatDate(meme.created_at)}</span>
                    </div>
                    <div className="text-sm text-gray-500">Created</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}