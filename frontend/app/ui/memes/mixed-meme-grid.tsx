'use client';

import { useState, useEffect } from 'react';
import { MixedMeme } from '@/app/lib/api';
import MixedMemeCard from './mixed-meme-card';
import MemeGalleryModal from './meme-gallery-modal';
import LoadingSpinner from '../common/loading-spinner';
import { MagnifyingGlassIcon, PhotoIcon } from '@heroicons/react/24/outline';

interface MixedMemeGridProps {
  memes: MixedMeme[];
  isLoading?: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  searchable?: boolean;
  onSearch?: (query: string) => void;
  emptyMessage?: string;
  title?: string;
}

export default function MixedMemeGrid({
  memes,
  isLoading = false,
  onLoadMore,
  hasMore = false,
  searchable = false,
  onSearch,
  emptyMessage = "No memes found",
  title,
}: MixedMemeGridProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [selectedMemeIndex, setSelectedMemeIndex] = useState(0);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    onSearch?.(query);
  };

  const handleMemeUpdate = (memeId: string, isLiked: boolean) => {
    // This could be used to update the parent component's state
    // For now, the individual MixedMemeCard handles its own state
  };

  const handleImageClick = (index: number) => {
    console.log('Opening gallery for meme at index:', index);
    setSelectedMemeIndex(index);
    setGalleryModalOpen(true);
  };

  const handleCloseGallery = () => {
    setGalleryModalOpen(false);
  };

  if (isLoading && memes.length === 0) {
    return (
      <div className="flex justify-center items-center py-12">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Header */}
      {(title || searchable) && (
        <div className="mb-8">
          {title && (
            <h2 className="text-3xl font-bold text-gray-900 mb-4">{title}</h2>
          )}
          
          {searchable && (
            <div className="relative max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search memes..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
              />
            </div>
          )}
        </div>
      )}

      {/* Memes Grid */}
      {memes.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
          {memes.map((meme, index) => (
            <MixedMemeCard
              key={meme.id || `meme-${index}`}
              meme={meme}
              onLikeChange={handleMemeUpdate}
              showActions={true}
              size="medium"
              onImageClick={() => handleImageClick(index)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="mx-auto h-24 w-24 text-gray-400 mb-4">
            <PhotoIcon className="w-full h-full" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No memes yet</h3>
          <p className="text-gray-500">{emptyMessage}</p>
        </div>
      )}

      {/* Load More Button */}
      {hasMore && !isLoading && (
        <div className="flex justify-center mt-8">
          <button
            onClick={onLoadMore}
            className="bg-indigo-600 text-white px-6 py-2 rounded-md font-medium hover:bg-indigo-700 transition-colors"
          >
            Load More
          </button>
        </div>
      )}

      {/* Loading indicator for pagination */}
      {isLoading && memes.length > 0 && (
        <div className="flex justify-center mt-8">
          <LoadingSpinner size="medium" />
        </div>
      )}

      {/* Gallery Modal */}
      <MemeGalleryModal
        memes={memes}
        initialIndex={selectedMemeIndex}
        isOpen={galleryModalOpen}
        onClose={handleCloseGallery}
      />
      
      {/* Debug info */}
      {galleryModalOpen && (
        <div className="fixed top-4 right-4 bg-red-500 text-white p-2 rounded z-[10000]">
          Modal is open! Index: {selectedMemeIndex}
        </div>
      )}
    </div>
  );
}
