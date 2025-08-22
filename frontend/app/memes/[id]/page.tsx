'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Meme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import { useAuth } from '@/app/lib/auth-provider';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import UserCard from '@/app/ui/users/user-card';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { 
  HeartIcon, 
  ShareIcon, 
  EyeIcon,
  ArrowDownTrayIcon,
  UserIcon,
  CalendarIcon,
  TagIcon,
  FolderIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { 
  formatRelativeTime, 
  formatLargeNumber, 
  getCategoryColor, 
  copyToClipboard, 
  generateShareUrl,
  formatDate,
} from '@/app/lib/utils';

export default function MemeDetailPage() {
  const params = useParams();
  const memeId = params.id as string;
  const { isAuthenticated } = useAuth();
  
  const [meme, setMeme] = useState<Meme | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isLiking, setIsLiking] = useState(false);

  useEffect(() => {
    if (memeId && memeId !== 'undefined') {
      loadMeme();
    }
  }, [memeId]);

  const loadMeme = async () => {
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
    } catch (error: any) {
      setError(error.message || 'Failed to load meme');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLike = async () => {
    if (!isAuthenticated || isLiking || !meme) return;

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
      const shareUrl = generateShareUrl(meme.meme_id);
      await copyToClipboard(shareUrl);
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
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Meme Not Found</h1>
            <p className="text-gray-600">{error || 'The requested meme could not be found.'}</p>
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
              <img
                src={meme.image_url}
                alt={meme.title}
                className="w-full h-auto max-h-96 object-contain bg-gray-100"
              />
              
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
                      disabled={!isAuthenticated || isLiking}
                      className={`flex items-center space-x-2 px-4 py-2 rounded-md font-medium transition-colors ${
                        isLiked 
                          ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100' 
                          : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                      } ${!isAuthenticated ? 'opacity-50 cursor-not-allowed' : ''}`}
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