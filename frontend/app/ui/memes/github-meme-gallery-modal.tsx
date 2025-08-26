'use client';

import { useState, useEffect } from 'react';
import { ExtendedGitHubMeme } from '@/app/github-memes/page';
import { XMarkIcon, ChevronLeftIcon, ChevronRightIcon, HeartIcon, ShareIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';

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

  const currentMeme = memes[currentIndex];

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

  const handleLike = async () => {
    if (isLoading || !currentMeme) return;
    
    setIsLoading(true);
    try {
      // For GitHub memes, we could store likes in localStorage or a separate service
      // For now, we'll just toggle the local state
      setIsLiked(!isLiked);
      setLikeCount(prev => isLiked ? Math.max(0, prev - 1) : prev + 1);
    } catch (error) {
      console.error('Failed to like/unlike meme:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (!currentMeme) return;
    
    try {
      if (navigator.share) {
        await navigator.share({
          title: currentMeme.name,
          text: `Check out this meme: ${currentMeme.name}`,
          url: currentMeme.html_url,
        });
      } else {
        await navigator.clipboard.writeText(currentMeme.html_url);
        // You could add a toast notification here
      }
    } catch (error) {
      console.error('Failed to share meme:', error);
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
      <button
        onClick={handlePrevious}
        className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 transition-colors z-10"
      >
        <ChevronLeftIcon className="w-12 h-12" />
      </button>

      <button
        onClick={handleNext}
        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 transition-colors z-10"
      >
        <ChevronRightIcon className="w-12 h-12" />
      </button>

      {/* Main Content */}
      <div className="relative max-w-4xl max-h-full mx-4">
        {/* Image */}
        <div className="relative">
          <img
            src={currentMeme.download_url}
            alt={currentMeme.name}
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
      </div>
    </div>
  );
}
