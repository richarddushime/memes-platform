'use client';

import { useState } from 'react';
import { MixedMeme, apiClient } from '@/app/lib/api';
import { HeartIcon, ShareIcon, ArrowDownTrayIcon, CodeBracketIcon, UserIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { PhotoIcon } from '@heroicons/react/24/outline';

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

  const handleLike = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      if (isLiked) {
        await apiClient.unlikeMixedMeme(meme.id, meme.source);
        setLikeCount(prev => Math.max(0, prev - 1));
      } else {
        await apiClient.likeMixedMeme(meme.id, meme.source);
        setLikeCount(prev => prev + 1);
      }
      setIsLiked(!isLiked);
      onLikeChange?.(meme.id, !isLiked);
    } catch (error) {
      console.error('Failed to like/unlike meme:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await apiClient.shareMixedMeme(meme.id, meme.source);
      
      // Try to use native sharing if available
      if (navigator.share) {
        await navigator.share({
          title: meme.title,
          text: `Check out this meme: ${meme.title}`,
          url: meme.source === 'github' ? meme.githubMeme?.html_url : window.location.href,
        });
      } else {
        // Fallback: copy to clipboard
        const shareUrl = meme.source === 'github' ? meme.githubMeme?.html_url : window.location.href;
        await navigator.clipboard.writeText(shareUrl || '');
        setShowShareMenu(true);
        setTimeout(() => setShowShareMenu(false), 2000);
      }
    } catch (error) {
      console.error('Failed to share meme:', error);
    }
  };

  const handleDownload = async () => {
    try {
      const filename = meme.source === 'github' 
        ? meme.githubMeme?.name || `${meme.title}.jpg`
        : `${meme.title}.jpg`;
      
      await apiClient.downloadMeme(meme.image_url, filename);
    } catch (error) {
      console.error('Failed to download meme:', error);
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
        <img
          src={meme.image_url}
          alt={meme.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200 cursor-pointer"
          loading="lazy"
          onClick={(e) => {
            e.stopPropagation();
            console.log('Image clicked!', meme.title);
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

        {/* Action Buttons Overlay */}
        {showActions && (
          <div 
            className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex space-x-2 pointer-events-auto">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleLike();
                }}
                disabled={isLoading}
                className={`p-2 rounded-full transition-colors ${
                  isLiked 
                    ? 'bg-red-500 text-white hover:bg-red-600' 
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {isLiked ? (
                  <HeartIconSolid className="w-5 h-5" />
                ) : (
                  <HeartIcon className="w-5 h-5" />
                )}
              </button>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleShare();
                }}
                className="p-2 rounded-full bg-white text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <ShareIcon className="w-5 h-5" />
              </button>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownload();
                }}
                className="p-2 rounded-full bg-white text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <ArrowDownTrayIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Meme Info */}
      <div className="p-4">
        <h3 className="font-medium text-gray-900 text-sm mb-2 truncate" title={meme.title}>
          {meme.title}
        </h3>
        
        <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
          <span>{formatDate(meme.created_at)}</span>
          {meme.created_by_username && (
            <span className="flex items-center">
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
          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleLike}
                disabled={isLoading}
                className={`flex items-center space-x-1 text-sm transition-colors ${
                  isLiked 
                    ? 'text-red-500 hover:text-red-600' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {isLiked ? (
                  <HeartIconSolid className="w-4 h-4" />
                ) : (
                  <HeartIcon className="w-4 h-4" />
                )}
                <span>{likeCount}</span>
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleShare}
                className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                title="Share"
              >
                <ShareIcon className="w-4 h-4" />
              </button>
              
              <button
                onClick={handleDownload}
                className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                title="Download"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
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
