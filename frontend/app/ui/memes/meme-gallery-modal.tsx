'use client';

import { useState, useEffect } from 'react';
import { MixedMeme } from '@/app/lib/api';
import { XMarkIcon, ChevronLeftIcon, ChevronRightIcon, HeartIcon, ShareIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { apiClient } from '@/app/lib/api';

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

  const currentMeme = memes[currentIndex];

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      setIsLiked(memes[initialIndex]?.is_liked_by_user || false);
      setLikeCount(memes[initialIndex]?.like_count || 0);
    }
  }, [isOpen, initialIndex, memes]);

  useEffect(() => {
    if (currentMeme) {
      setIsLiked(currentMeme.is_liked_by_user);
      setLikeCount(currentMeme.like_count);
    }
  }, [currentMeme]);

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : memes.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < memes.length - 1 ? prev + 1 : 0));
  };

  const handleLike = async () => {
    if (isLoading || !currentMeme) return;
    
    setIsLoading(true);
    try {
      if (isLiked) {
        await apiClient.unlikeMixedMeme(currentMeme.id, currentMeme.source);
        setLikeCount(prev => Math.max(0, prev - 1));
      } else {
        await apiClient.likeMixedMeme(currentMeme.id, currentMeme.source);
        setLikeCount(prev => prev + 1);
      }
      setIsLiked(!isLiked);
    } catch (error) {
      console.error('Failed to like/unlike meme:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (!currentMeme) return;
    
    try {
      await apiClient.shareMixedMeme(currentMeme.id, currentMeme.source);
      
      if (navigator.share) {
        await navigator.share({
          title: currentMeme.title,
          text: `Check out this meme: ${currentMeme.title}`,
          url: currentMeme.source === 'github' ? currentMeme.githubMeme?.html_url : window.location.href,
        });
      } else {
        const shareUrl = currentMeme.source === 'github' ? currentMeme.githubMeme?.html_url : window.location.href;
        await navigator.clipboard.writeText(shareUrl || '');
        // You could add a toast notification here
      }
    } catch (error) {
      console.error('Failed to share meme:', error);
    }
  };

  const handleDownload = async () => {
    if (!currentMeme) return;
    
    try {
      const filename = currentMeme.source === 'github' 
        ? currentMeme.githubMeme?.name || `${currentMeme.title}.jpg`
        : `${currentMeme.title}.jpg`;
      
      await apiClient.downloadMeme(currentMeme.image_url, filename);
    } catch (error) {
      console.error('Failed to download meme:', error);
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

  console.log('Rendering modal with meme:', currentMeme.title, 'at index:', currentIndex);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-75"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative max-w-4xl max-h-[90vh] w-full mx-4 bg-white rounded-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            <h2 className="text-lg font-semibold text-gray-900 truncate">
              {currentMeme.title}
            </h2>
            <span className="text-sm text-gray-500">
              {currentIndex + 1} of {memes.length}
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleLike}
              disabled={isLoading}
              className={`flex items-center space-x-1 px-3 py-1 rounded-md transition-colors ${
                isLiked 
                  ? 'bg-red-500 text-white hover:bg-red-600' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {isLiked ? (
                <HeartIconSolid className="w-4 h-4" />
              ) : (
                <HeartIcon className="w-4 h-4" />
              )}
              <span className="text-sm">{likeCount}</span>
            </button>
            
            <button
              onClick={handleShare}
              className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
              title="Share"
            >
              <ShareIcon className="w-5 h-5" />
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
              className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Image Container */}
        <div className="relative flex-1 flex items-center justify-center bg-gray-100">
          <img
            src={currentMeme.image_url}
            alt={currentMeme.title}
            className="max-w-full max-h-full object-contain"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const parent = target.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <div class="text-center text-gray-500">
                    <svg class="w-24 h-24 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p class="text-lg">Image not available</p>
                  </div>
                `;
              }
            }}
          />

          {/* Navigation Buttons */}
          {memes.length > 1 && (
            <>
              <button
                onClick={handlePrevious}
                className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2 bg-white bg-opacity-80 hover:bg-opacity-100 rounded-full shadow-lg transition-all duration-200"
              >
                <ChevronLeftIcon className="w-6 h-6 text-gray-700" />
              </button>
              
              <button
                onClick={handleNext}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2 bg-white bg-opacity-80 hover:bg-opacity-100 rounded-full shadow-lg transition-all duration-200"
              >
                <ChevronRightIcon className="w-6 h-6 text-gray-700" />
              </button>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div>
              {currentMeme.created_by_username && (
                <span>By {currentMeme.created_by_username}</span>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <span>Use arrow keys or click buttons to navigate</span>
              <span>Press ESC to close</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
