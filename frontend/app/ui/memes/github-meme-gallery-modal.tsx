'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { ExtendedGitHubMeme } from '@/app/github-memes/page';
import { XMarkIcon, ChevronLeftIcon, ChevronRightIcon, HeartIcon, ShareIcon, ArrowDownTrayIcon, RocketLaunchIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { apiClient } from '@/app/lib/api';
import { useToastHelpers } from '@/app/ui/common/toast';

interface GitHubMemeGalleryModalProps {
  memes: ExtendedGitHubMeme[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
}

export default function GitHubMemeGalleryModal({
  memes,
  initialIndex,
  isOpen,
  onClose,
}: GitHubMemeGalleryModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const { success, error, warning } = useToastHelpers();

  // Touch/swipe functionality
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const currentMeme = memes[currentIndex];

  // Fetch like status when modal opens or current meme changes
  useEffect(() => {
    if (isOpen && currentMeme) {
      fetchLikeStatus();
    }
  }, [isOpen, currentIndex, currentMeme]);

  const fetchLikeStatus = async () => {
    if (!currentMeme) return;
    
    try {
      const memeId = currentMeme.sha.startsWith('github-') ? currentMeme.sha : `github-${currentMeme.sha}`;
      const likeData = await apiClient.getGitHubMemeLikeStatus(memeId);
      setLikeCount(likeData.like_count || 0);
      setIsLiked(likeData.is_liked_by_user || false);
    } catch (err) {
      console.warn('Failed to fetch like status:', err);
      // Fallback to initial values
      setLikeCount(currentMeme.like_count || 0);
      setIsLiked(currentMeme.is_liked_by_user || false);
    }
  };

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
      const memeId = currentMeme.sha.startsWith('github-') ? currentMeme.sha : `github-${currentMeme.sha}`;
      
      if (isLiked) {
        await apiClient.unlikeMixedMeme(memeId, 'github');
        success('💔 Unliked', 'Removed your like from this meme.');
      } else {
        await apiClient.likeMixedMeme(memeId, 'github', {
          meme_id: memeId,
          title: currentMeme.name,
          description: '',
          image_url: currentMeme.download_url,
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
      const shareText = `Spread The Laughter
Check out this awesome memes! 😂
from our meme collection! 🎭

${currentMeme.download_url}

🤣 There is more   funniest thing I've seen today!

Discover and explore memes from our community and have fun 

 ${window.location.origin}/ `;

      if (navigator.share) {
        await navigator.share({
          title: currentMeme.name,
          text: shareText,
          url: currentMeme.html_url,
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
      const memeId = currentMeme.sha.startsWith('github-') ? currentMeme.sha : `github-${currentMeme.sha}`;
      await apiClient.boostMixedMeme(memeId, 'github', {
        meme_id: memeId,
        title: currentMeme.name,
        description: '',
        image_url: currentMeme.download_url,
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
      const response = await fetch(currentMeme.download_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = currentMeme.name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      success('📥 Downloaded!', 'Meme downloaded successfully!');
    } catch (err: unknown) {
      console.error('Failed to download meme:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to download meme. Please try again.';
      error('Download Failed', errorMessage);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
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
  };

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen || !currentMeme) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors z-10"
      >
        <XMarkIcon className="w-8 h-8" />
      </button>

      {/* Navigation Buttons */}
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

      {/* Main Content */}
      <div className="relative max-w-4xl max-h-full mx-4">
        {/* Image */}
        <div 
          className="relative"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {currentMeme.download_url && currentMeme.download_url.trim() !== '' ? (
            <Image
              src={currentMeme.download_url}
              alt={currentMeme.name}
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
        </div>

        {/* Meme Info */}
        <div className="mt-4 text-white text-center">
          <h3 className="text-xl font-semibold mb-2">{currentMeme.name}</h3>
          <p className="text-sm text-gray-300 mb-4">
            {currentMeme.repository_owner && (
              <>
                by{' '}
                <a
                  href={`https://github.com/${currentMeme.repository_owner}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  {currentMeme.repository_owner}
                </a>
              </>
            )}
          </p>

          {/* Action Buttons */}
          <div className="flex items-center justify-center space-x-6">
            <button
              onClick={handleLike}
              disabled={isLoading}
              className="flex items-center space-x-2 text-white hover:text-red-400 transition-colors"
            >
              {isLiked ? (
                <HeartIconSolid className="w-6 h-6 text-red-400" />
              ) : (
                <HeartIcon className="w-6 h-6" />
              )}
              <span>{likeCount}</span>
            </button>

            <button
              onClick={handleBoost}
              disabled={isLoading}
              className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:from-orange-600 hover:to-red-600 transition-all duration-200 transform hover:scale-105 shadow-lg"
              title="Boost me! (10 likes)"
            >
              <RocketLaunchIcon className="w-5 h-5" />
              <span className="text-sm font-medium">Boost</span>
            </button>

            <button
              onClick={handleShare}
              className="flex items-center space-x-2 text-white hover:text-blue-400 transition-colors"
            >
              <ShareIcon className="w-6 h-6" />
              <span>Share</span>
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center space-x-2 text-white hover:text-green-400 transition-colors"
            >
              <ArrowDownTrayIcon className="w-6 h-6" />
              <span>Download</span>
            </button>
          </div>

          {/* Navigation Info */}
          <div className="mt-4 text-sm text-gray-400">
            {currentIndex + 1} of {memes.length}
          </div>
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
      </div>
    </div>
  );
}
