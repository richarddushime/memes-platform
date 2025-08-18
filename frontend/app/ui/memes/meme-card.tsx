'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  HeartIcon, 
  ShareIcon, 
  EyeIcon,
  ArrowDownTrayIcon,
  ChatBubbleLeftIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { Meme } from '@/app/lib/api';
import { useAuth } from '@/app/lib/auth-provider';
import { apiClient } from '@/app/lib/api';
import { formatRelativeTime, formatLargeNumber, getCategoryColor, copyToClipboard, generateShareUrl } from '@/app/lib/utils';

interface MemeCardProps {
  meme: Meme;
  onLikeChange?: (memeId: string, isLiked: boolean) => void;
  showActions?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export default function MemeCard({ 
  meme, 
  onLikeChange, 
  showActions = true, 
  size = 'medium' 
}: MemeCardProps) {
  const { isAuthenticated } = useAuth();
  const [isLiked, setIsLiked] = useState(meme.is_liked_by_user);
  const [likeCount, setLikeCount] = useState(meme.like_count);
  const [isLiking, setIsLiking] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const handleLike = async () => {
    if (!isAuthenticated || isLiking) return;

    setIsLiking(true);
    try {
      if (isLiked) {
        await apiClient.unlikeMeme(meme.meme_id);
        setLikeCount(prev => prev - 1);
        setIsLiked(false);
        onLikeChange?.(meme.meme_id, false);
      } else {
        await apiClient.likeMeme(meme.meme_id);
        setLikeCount(prev => prev + 1);
        setIsLiked(true);
        onLikeChange?.(meme.meme_id, true);
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = async () => {
    try {
      await apiClient.shareMeme(meme.meme_id);
      const shareUrl = generateShareUrl(meme.meme_id);
      await copyToClipboard(shareUrl);
      setShowShareMenu(false);
      // You could add a toast notification here
    } catch (error) {
      console.error('Failed to share meme:', error);
    }
  };

  const handleView = async () => {
    try {
      await apiClient.recordView(meme.meme_id);
    } catch (error) {
      console.error('Failed to record view:', error);
    }
  };

  const cardSizeClasses = {
    small: 'max-w-sm',
    medium: 'max-w-md',
    large: 'max-w-lg',
  };

  const imageSizeClasses = {
    small: 'h-48',
    medium: 'h-64',
    large: 'h-80',
  };

  return (
    <div className={`bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-200 ${cardSizeClasses[size]}`}>
      {/* Meme Image */}
      <div className={`relative ${imageSizeClasses[size]} bg-gray-100`}>
        <Link href={`/memes/${meme.meme_id}`} onClick={handleView}>
          <img
            src={meme.image_url}
            alt={meme.title}
            className="w-full h-full object-cover cursor-pointer hover:opacity-95 transition-opacity"
            loading="lazy"
          />
        </Link>
        
        {/* Category badge */}
        {meme.category && (
          <div className="absolute top-2 left-2">
            <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getCategoryColor(meme.category)}`}>
              {meme.category}
            </span>
          </div>
        )}

        {/* Featured/Trending badges */}
        {meme.is_featured && (
          <div className="absolute top-2 right-2">
            <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800 border border-yellow-200">
              Featured
            </span>
          </div>
        )}
        {meme.is_trending && (
          <div className="absolute top-8 right-2">
            <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800 border border-red-200">
              Trending
            </span>
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="p-4">
        {/* Title */}
        <Link href={`/memes/${meme.meme_id}`}>
          <h3 className="text-lg font-semibold text-gray-900 mb-2 hover:text-indigo-600 transition-colors cursor-pointer line-clamp-2">
            {meme.title}
          </h3>
        </Link>

        {/* Description */}
        {meme.description && (
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">
            {meme.description}
          </p>
        )}

        {/* Tags */}
        {meme.tags && meme.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {meme.tags.slice(0, 3).map((tag, index) => (
              <span
                key={index}
                className="px-2 py-1 text-xs text-gray-600 bg-gray-100 rounded-md"
              >
                #{tag}
              </span>
            ))}
            {meme.tags.length > 3 && (
              <span className="px-2 py-1 text-xs text-gray-500">
                +{meme.tags.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Creator info */}
        <div className="flex items-center justify-between mb-3">
          <Link 
            href={`/users/${meme.created_by.user_id}`}
            className="flex items-center space-x-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
          >
            {meme.created_by.profile_image ? (
              <img
                src={meme.created_by.profile_image}
                alt={meme.created_by.username}
                className="w-6 h-6 rounded-full object-cover"
              />
            ) : (
              <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center">
                <UserIcon className="w-4 h-4 text-gray-600" />
              </div>
            )}
            <span>{meme.created_by.username}</span>
            {meme.created_by.is_verified && (
              <span className="text-blue-500">✓</span>
            )}
          </Link>
          <span className="text-xs text-gray-500">
            {formatRelativeTime(meme.created_at)}
          </span>
        </div>

        {/* Actions */}
        {showActions && (
          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
            <div className="flex items-center space-x-4">
              {/* Like button */}
              <button
                onClick={handleLike}
                disabled={!isAuthenticated || isLiking}
                className={`flex items-center space-x-1 text-sm transition-colors ${
                  isLiked 
                    ? 'text-red-500 hover:text-red-600' 
                    : 'text-gray-500 hover:text-red-500'
                } ${!isAuthenticated ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isLiked ? (
                  <HeartSolidIcon className="w-5 h-5" />
                ) : (
                  <HeartIcon className="w-5 h-5" />
                )}
                <span>{formatLargeNumber(likeCount)}</span>
              </button>

              {/* Share button */}
              <div className="relative">
                <button
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  className="flex items-center space-x-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <ShareIcon className="w-5 h-5" />
                  <span>{formatLargeNumber(meme.share_count)}</span>
                </button>

                {/* Share dropdown */}
                {showShareMenu && (
                  <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-10 min-w-32">
                    <button
                      onClick={handleShare}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Copy Link
                    </button>
                  </div>
                )}
              </div>

              {/* View count */}
              <div className="flex items-center space-x-1 text-sm text-gray-500">
                <EyeIcon className="w-5 h-5" />
                <span>{formatLargeNumber(meme.view_count)}</span>
              </div>
            </div>

            {/* Download count */}
            <div className="flex items-center space-x-1 text-sm text-gray-500">
              <ArrowDownTrayIcon className="w-5 h-5" />
              <span>{formatLargeNumber(meme.downloads)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}