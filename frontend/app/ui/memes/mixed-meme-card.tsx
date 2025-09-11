'use client';

import { useState } from 'react';
import Image from 'next/image';
import { MixedMeme, apiClient } from '@/app/lib/api';
import { HeartIcon, ArrowDownTrayIcon, UserIcon, RocketLaunchIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { PhotoIcon } from '@heroicons/react/24/outline';
import { useToastHelpers } from '@/app/ui/common/toast';

interface MixedMemeCardProps {
  meme: MixedMeme;
  onLikeChange?: (memeId: string, isLiked: boolean) => void;
  showActions?: boolean;
  size?: 'small' | 'medium' | 'large';
  onImageClick?: () => void;
}

export default function MixedMemeCard({
  meme,
  onLikeChange,
  showActions = true,
  size = 'medium',
  onImageClick,
}: MixedMemeCardProps) {
  const [isLiked, setIsLiked] = useState(meme.is_liked_by_user);
  const [likeCount, setLikeCount] = useState(meme.like_count);
  const [isLoading, setIsLoading] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const { success, error, warning } = useToastHelpers();

  const handleLike = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      if (isLiked) {
        const response = await apiClient.unlikeMixedMeme(meme.id, meme.source);
        
        // Update like count from response if available
        if (response && typeof response === 'object' && 'new_like_count' in response) {
          setLikeCount(response.new_like_count);
        } else {
          setLikeCount(prev => Math.max(0, prev - 1));
        }
        
        setIsLiked(false);
        onLikeChange?.(meme.id, false);
        success('💔 Unliked', 'Removed your like from this meme.');
      } else {
        const response = await apiClient.likeMixedMeme(meme.id, meme.source, {
          meme_id: meme.id,
          title: meme.title,
          description: '',
          image_url: meme.image_url,
          like_count: meme.like_count || 0,
          is_liked_by_user: meme.is_liked_by_user || false,
        });
        
        // Update like count from response if available
        if (response && typeof response === 'object' && 'new_like_count' in response) {
          setLikeCount(response.new_like_count);
        } else {
          setLikeCount(prev => prev + 1);
        }
        
        setIsLiked(true);
        onLikeChange?.(meme.id, true);
        success('❤️ Liked!', 'Added your like to this meme!');
      }
    } catch (err: unknown) {
      console.error('Failed to like/unlike meme:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to like/unlike meme. Please try again.';
      error('Like Failed', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBoost = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      const response = await apiClient.boostMixedMeme(meme.id, meme.source, {
        meme_id: meme.id,
        title: meme.title,
        description: '',
        image_url: meme.image_url,
        like_count: meme.like_count || 0,
        is_liked_by_user: meme.is_liked_by_user || false,
      });
      
      // Update like count from response if available
      if (response && typeof response === 'object' && 'new_like_count' in response) {
        setLikeCount(response.new_like_count);
      } else {
        setLikeCount(prev => prev + 10);
      }
      
      // Mark as liked after boost (boost always marks as liked)
      setIsLiked(true);
      onLikeChange?.(meme.id, true);
      success('🚀 Boosted!', 'Added 10 likes to this meme!');
    } catch (err: unknown) {
      console.error('Failed to boost meme:', err);
      
      // Check if it's already liked/boosted
      if (err instanceof Error && err.message?.includes('already liked or boosted')) {
        warning('Already Boosted!', 'You have already liked or boosted this meme.');
      } else {
        const errorMessage = err instanceof Error ? err.message : 'Failed to boost meme. Please try again.';
        error('Boost Failed', errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await apiClient.shareMixedMeme(meme.id, meme.source);

      // Create the new share message format
      const shareUrl = meme.source === 'github' ? meme.githubMeme?.url : window.location.href;
      const imageUrl = meme.source === 'github' ? meme.githubMeme?.download_url : meme.image_url;
      const shareText = `Spread The Laughter
Check out this awesome memes! 😂
from our meme collection! 🎭

${imageUrl}

🤣 There is more   funniest thing I've seen today!

Discover and explore memes from our community and have fun 

 ${window.location.origin}/ `;

      // Try to use native sharing if available
      if (navigator.share) {
        await navigator.share({
          title: `😂 ${meme.title} - Hilarious Meme!`,
          text: shareText,
          url: shareUrl,
        });
        success('📤 Shared!', 'Meme shared successfully!');
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(shareText);
        setShowShareMenu(true);
        setTimeout(() => setShowShareMenu(false), 2000);
        success('📋 Copied!', 'Meme link copied to clipboard!');
      }
    } catch (err: unknown) {
      console.error('Failed to share meme:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to share meme. Please try again.';
      error('Share Failed', errorMessage);
    }
  };

  const handleDownload = async () => {
    try {
      const filename = meme.source === 'github' 
        ? meme.githubMeme?.name || `${meme.title}.jpg`
        : `${meme.title}.jpg`;
      
      await apiClient.downloadMeme(meme.image_url, filename);
      success('📥 Downloaded!', 'Meme downloaded successfully!');
    } catch (err: unknown) {
      console.error('Failed to download meme:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to download meme. Please try again.';
      error('Download Failed', errorMessage);
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'small':
        return 'max-w-xs';
      case 'large':
        return 'max-w-lg';
      default:
        return 'max-w-sm';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group ${getSizeClasses()}`}>
      {/* Image Container */}
      <div className="aspect-square bg-gray-100 relative overflow-hidden">
        {meme.image_url && meme.image_url.trim() !== '' ? (
          <Image
            src={meme.image_url}
            alt={meme.title}
            width={300}
            height={300}
            className="w-full h-full object-cover cursor-pointer"
            loading="lazy"
            onClick={(e) => {
              e.stopPropagation();
              // Image clicked
              onImageClick?.();
            }}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const parent = target.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <div class="w-full h-full flex items-center justify-center bg-gray-200">
                    <div class="text-center text-gray-500">
                      <svg class="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p class="text-sm">Image not available</p>
                    </div>
                  </div>
                `;
              }
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-200 cursor-pointer" onClick={onImageClick}>
            <div className="text-center">
              <PhotoIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No Image</p>
            </div>
          </div>
        )}

      </div>

      {/* Meme Info */}
      <div className="p-3 sm:p-2 md:p-3 lg:p-4">
        <h3 className="font-medium text-gray-900 text-xs sm:text-sm mb-1 sm:mb-2 truncate" title={meme.title}>
          {meme.title}
        </h3>
        
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1 sm:mb-2">
          <span className="text-xs">{formatDate(meme.created_at)}</span>
          {meme.created_by_username && (
            <span className="flex items-center text-xs">
              <UserIcon className="w-3 h-3 mr-1" />
              {meme.source === 'github' && meme.githubMeme ? (
                <a
                  href={`https://github.com/${meme.created_by_username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-gray-600 hover:text-indigo-600 transition-colors"
                >
                  {meme.created_by_username}
                </a>
              ) : (
                <span className="font-medium text-gray-600 hover:text-indigo-600 transition-colors cursor-pointer">
                  {meme.created_by_username}
                </span>
              )}
            </span>
          )}
        </div>

        {/* Action Bar */}
        {showActions && (
          <div className="flex items-center justify-between pt-1 sm:pt-2 border-t border-gray-100">
            <div className="flex items-center space-x-2 sm:space-x-4">
              <button
                onClick={handleLike}
                disabled={isLoading}
                className={`flex items-center space-x-1 text-xs sm:text-sm transition-colors ${
                  isLiked 
                    ? 'text-red-500 hover:text-red-600' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {isLiked ? (
                  <HeartIconSolid className="w-3 h-3 sm:w-4 sm:h-4" />
                ) : (
                  <HeartIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                )}
                <span className="text-xs sm:text-sm">{likeCount}</span>
              </button>
            </div>

            <div className="flex items-center space-x-1 sm:space-x-2">
              <button
                onClick={handleBoost}
                className="flex items-center space-x-1 px-2 py-1 rounded-md bg-gradient-to-r from-orange-500 to-red-500 text-white hover:from-orange-600 hover:to-red-600 transition-all duration-200 transform hover:scale-105"
                title="Boost me! (10 likes)"
                disabled={isLoading}
              >
                <RocketLaunchIcon className="w-3 h-3" />
                <span className="text-xs font-medium">Boost</span>
              </button>
              
              <button
                onClick={handleShare}
                className="flex items-center space-x-1 px-2 py-1 rounded-md bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 transition-all duration-200 transform hover:scale-105"
                title="Share with friends"
              >
                <span className="text-xs">😂</span>
                <span className="text-xs font-medium">Share</span>
              </button>
              
              <button
                onClick={handleDownload}
                className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                title="Download"
              >
                <ArrowDownTrayIcon className="w-3 h-3 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Share Success Message */}
        {showShareMenu && (
          <div className="absolute bottom-2 left-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded text-center">
            Link copied to clipboard!
          </div>
        )}
      </div>
    </div>
  );
}
