'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { MixedMeme } from '@/app/lib/api';
import { XMarkIcon, ChevronLeftIcon, ChevronRightIcon, HeartIcon, ArrowDownTrayIcon, RocketLaunchIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { apiClient } from '@/app/lib/api';
import { useToastHelpers } from '@/app/ui/common/toast';

interface MemeGalleryModalProps {
  memes: MixedMeme[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
}

export default function MemeGalleryModal({
  memes,
  initialIndex,
  isOpen,
  onClose,
}: MemeGalleryModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isLiked, setIsLiked] = useState(memes[initialIndex]?.is_liked_by_user || false);
  const [likeCount, setLikeCount] = useState(memes[initialIndex]?.like_count || 0);
  const [isLoading, setIsLoading] = useState(false);
  const { success, error, warning } = useToastHelpers();

  // Touch/swipe functionality
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const currentMeme = memes[currentIndex];

  const fetchLikeStatus = useCallback(async () => {
    if (!currentMeme) return;
    
    try {
      // For local memes, we can get the status from the meme data
      // For GitHub memes, we need to fetch from API
      if (currentMeme.source === 'github') {
        const memeId = currentMeme.id.startsWith('github-') ? currentMeme.id : `github-${currentMeme.id}`;
        const likeData = await apiClient.getGitHubMemeLikeStatus(memeId);
        setLikeCount(likeData.like_count || 0);
        setIsLiked(likeData.is_liked_by_user || false);
      } else {
        // For local memes, use the data from the meme object
        setLikeCount(currentMeme.like_count || 0);
        setIsLiked(currentMeme.is_liked_by_user || false);
      }
    } catch (err) {
      console.warn('Failed to fetch like status:', err);
      // Fallback to initial values
      setLikeCount(currentMeme.like_count || 0);
      setIsLiked(currentMeme.is_liked_by_user || false);
    }
  }, [currentMeme]);

  // Fetch like status when modal opens or current meme changes
  useEffect(() => {
    if (isOpen && currentMeme) {
      fetchLikeStatus();
    }
  }, [isOpen, currentIndex, currentMeme, fetchLikeStatus]);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
    }
  }, [isOpen, initialIndex]);


  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : memes.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < memes.length - 1 ? prev + 1 : 0));
  };

  // Touch/swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe && memes.length > 1) {
      handleNext();
    }
    if (isRightSwipe && memes.length > 1) {
      handlePrevious();
    }
  };

  const handleLike = async () => {
    if (isLoading || !currentMeme) return;
    
    setIsLoading(true);
    try {
      if (isLiked) {
        await apiClient.unlikeMixedMeme(currentMeme.id, currentMeme.source);
        success('💔 Unliked', 'Removed your like from this meme.');
      } else {
        await apiClient.likeMixedMeme(currentMeme.id, currentMeme.source, {
          meme_id: currentMeme.id,
          title: currentMeme.title,
          description: '',
          image_url: currentMeme.image_url,
          like_count: currentMeme.like_count || 0,
          is_liked_by_user: currentMeme.is_liked_by_user || false,
        });
        success('❤️ Liked!', 'Added your like to this meme!');
      }
      
      // Refresh like status after operation
      await fetchLikeStatus();
    } catch (err: unknown) {
      console.error('Failed to like/unlike meme:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to like/unlike meme. Please try again.';
      error('Like Failed', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (!currentMeme) return;

    try {
      await apiClient.shareMixedMeme(currentMeme.id, currentMeme.source);

      // Create the new share message format
      const shareUrl = currentMeme.source === 'github' ? currentMeme.githubMeme?.url : window.location.href;
      const imageUrl = currentMeme.source === 'github' ? currentMeme.githubMeme?.download_url : currentMeme.image_url;
      const shareText = `Spread The Laughter
Check out this awesome memes! 😂
from our meme collection! 🎭

${imageUrl}

🤣 There is more   funniest thing I've seen today!

Discover and explore memes from our community and have fun 

 ${window.location.origin}/ `;

      if (navigator.share) {
        await navigator.share({
          title: `😂 ${currentMeme.title} - Hilarious Meme!`,
          text: shareText,
          url: shareUrl,
        });
        success('📤 Shared!', 'Meme shared successfully!');
      } else {
        await navigator.clipboard.writeText(shareText);
        success('📋 Copied!', 'Meme link copied to clipboard!');
      }
    } catch (err: unknown) {
      console.error('Failed to share meme:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to share meme. Please try again.';
      error('Share Failed', errorMessage);
    }
  };

  const handleBoost = async () => {
    if (isLoading || !currentMeme) return;
    
    setIsLoading(true);
    try {
      await apiClient.boostMixedMeme(currentMeme.id, currentMeme.source, {
        meme_id: currentMeme.id,
        title: currentMeme.title,
        description: '',
        image_url: currentMeme.image_url,
        like_count: currentMeme.like_count || 0,
        is_liked_by_user: currentMeme.is_liked_by_user || false,
      });
      success('🚀 Boosted!', 'Added 10 likes to this meme!');
      
      // Refresh like status after operation
      await fetchLikeStatus();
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

  const handleDownload = async () => {
    if (!currentMeme) return;
    
    try {
      const filename = currentMeme.source === 'github' 
        ? currentMeme.githubMeme?.name || `${currentMeme.title}.jpg`
        : `${currentMeme.title}.jpg`;
      
      await apiClient.downloadMeme(currentMeme.image_url, filename);
      success('📥 Downloaded!', 'Meme downloaded successfully!');
    } catch (err: unknown) {
      console.error('Failed to download meme:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to download meme. Please try again.';
      error('Download Failed', errorMessage);
    }
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!isOpen) return;
    
    switch (e.key) {
      case 'Escape':
        onClose();
        break;
      case 'ArrowLeft':
        handlePrevious();
        break;
      case 'ArrowRight':
        handleNext();
        break;
    }
  }, [isOpen, onClose]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen || !currentMeme) return null;

      // Rendering modal with meme

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-90"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative max-w-4xl max-h-[90vh] w-full mx-4 bg-gray-900 rounded-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center space-x-4">
            <h2 className="text-lg font-semibold text-white truncate">
              {currentMeme.title}
            </h2>
            <span className="text-sm text-gray-300">
              {currentIndex + 1} of {memes.length}
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleLike}
              disabled={isLoading}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 transform hover:scale-105 shadow-lg ${
                isLiked 
                  ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white hover:from-red-600 hover:to-pink-600' 
                  : 'bg-gradient-to-r from-gray-600 to-gray-700 text-white hover:from-gray-700 hover:to-gray-800'
              }`}
            >
              {isLiked ? (
                <HeartIconSolid className="w-5 h-5" />
              ) : (
                <HeartIcon className="w-5 h-5" />
              )}
              <span className="text-sm font-medium">{likeCount}</span>
            </button>
            
            <button
              onClick={handleBoost}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:from-orange-600 hover:to-red-600 transition-all duration-200 transform hover:scale-105 shadow-lg"
              title="Boost me! (10 likes)"
              disabled={isLoading}
            >
              <RocketLaunchIcon className="w-5 h-5" />
              <span className="text-sm font-medium">Boost</span>
            </button>
            
            <button
              onClick={handleShare}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-200 transform hover:scale-105 shadow-lg"
              title="Share with friends"
            >
              <span className="text-lg">😂</span>
              <span className="text-sm font-medium">Share Laugh</span>
            </button>
            
            <button
              onClick={handleDownload}
              className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
              title="Download"
            >
              <ArrowDownTrayIcon className="w-5 h-5" />
            </button>
            
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Image Container */}
        <div 
          className="relative flex-1 flex items-center justify-center bg-gray-800"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {currentMeme.image_url && currentMeme.image_url.trim() !== '' ? (
            <Image
              src={currentMeme.image_url}
              alt={currentMeme.title}
              width={800}
              height={600}
              className="max-w-full max-h-[80vh] object-contain rounded-lg"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent) {
                  parent.innerHTML = `
                    <div class="w-full h-64 flex items-center justify-center bg-gray-800 rounded-lg">
                      <div class="text-center text-white">
                        <p class="text-lg">Image not available</p>
                      </div>
                    </div>
                  `;
                }
              }}
            />
          ) : (
            <div className="w-full h-64 flex items-center justify-center bg-gray-800 rounded-lg">
              <div className="text-center text-white">
                <p className="text-lg">No image available</p>
              </div>
            </div>
          )}

          {/* Navigation Buttons - Hidden on mobile, shown below on desktop */}
          {memes.length > 1 && (
            <>
              {/* Desktop Navigation - Side buttons */}
              <button
                onClick={handlePrevious}
                className="hidden md:block absolute left-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 transition-colors z-10"
              >
                <ChevronLeftIcon className="w-12 h-12" />
              </button>
              
              <button
                onClick={handleNext}
                className="hidden md:block absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 transition-colors z-10"
              >
                <ChevronRightIcon className="w-12 h-12" />
              </button>
            </>
          )}
        </div>

        {/* Mobile Navigation Buttons */}
        {memes.length > 1 && (
          <div className="md:hidden flex items-center justify-center space-x-4 p-4 border-t border-gray-700">
            <button
              onClick={handlePrevious}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 transition-all duration-200 transform hover:scale-105 shadow-lg"
            >
              <ChevronLeftIcon className="w-5 h-5" />
              <span className="text-sm font-medium">Previous</span>
            </button>
            
            <span className="text-sm text-gray-300">
              {currentIndex + 1} of {memes.length}
            </span>
            
            <button
              onClick={handleNext}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 transition-all duration-200 transform hover:scale-105 shadow-lg"
            >
              <span className="text-sm font-medium">Next</span>
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-gray-700">
          <div className="flex items-center justify-between text-sm text-gray-300">
            <div>
              {currentMeme.created_by_username && (
                <span>By {currentMeme.created_by_username}</span>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <span className="hidden md:inline">Use arrow keys or click buttons to navigate</span>
              <span className="md:hidden">Swipe left/right to navigate</span>
              <span>Press ESC to close</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
