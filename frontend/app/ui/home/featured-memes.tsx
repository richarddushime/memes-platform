'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MixedMeme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import MixedMemeCard from '@/app/ui/memes/mixed-meme-card';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import MemeGalleryModal from '@/app/ui/memes/meme-gallery-modal';
import GitHubMemeGalleryModal from '@/app/ui/memes/github-meme-gallery-modal';

export default function FeaturedMemes() {
  const [featuredMemes, setFeaturedMemes] = useState<MixedMeme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedMemeIndex, setSelectedMemeIndex] = useState<number | null>(null);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);

  useEffect(() => {
    loadFeaturedMemes();
  }, []);

  const openGalleryModal = (index: number) => {
    setSelectedMemeIndex(index);
    setIsGalleryOpen(true);
  };

  const closeGalleryModal = () => {
    setIsGalleryOpen(false);
    setSelectedMemeIndex(null);
  };

  const loadFeaturedMemes = async () => {
    try {
      // Get trending and popular memes for featured content
      const [trendingMemes, popularMemes] = await Promise.all([
        apiClient.getTrendingMemesWithGitHub(),
        apiClient.getPopularMemesWithGitHub(),
      ]);


      // Combine trending and popular memes, prioritizing trending ones
      // Take first 3 trending and first 3 popular, avoiding duplicates
      const combinedMemes = [...trendingMemes];
      const trendingIds = new Set(trendingMemes.map(meme => meme.id));
      
      // Add popular memes that aren't already in trending
      for (const popularMeme of popularMemes) {
        if (!trendingIds.has(popularMeme.id) && combinedMemes.length < 6) {
          combinedMemes.push(popularMeme);
        }
      }

      // If we still need more memes, fill with regular mixed memes
      if (combinedMemes.length < 6) {
        try {
          const regularMemes = await apiClient.getMixedMemes({ 
            includeGitHub: true, 
            limit: 6 - combinedMemes.length 
          });
          
          const existingIds = new Set(combinedMemes.map(meme => meme.id));
          for (const regularMeme of regularMemes.results) {
            if (!existingIds.has(regularMeme.id) && combinedMemes.length < 6) {
              combinedMemes.push(regularMeme);
            }
          }
        } catch (regularError) {
          console.warn('Failed to load regular memes for featured section:', regularError);
        }
      }

      setFeaturedMemes(combinedMemes.slice(0, 6));
    } catch (error: unknown) {
      console.error('Featured Memes - Error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load featured memes';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  if (error) {
    return null; // Silently fail for home page component
  }

  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Featured Memes
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Check out the most popular and trending memes from our community that are making everyone laugh right now!
          </p>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="large" />
          </div>
        ) : featuredMemes.length > 0 ? (
          <>
            {/* Memes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {featuredMemes.map((meme, index) => (
                <MixedMemeCard
                  key={meme.id || `meme-${index}`}
                  meme={meme}
                  size="medium"
                  onImageClick={() => openGalleryModal(index)}
                />
              ))}
            </div>

            {/* View All Buttons */}
            <div className="text-center space-y-4">
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/memes/trending"
                  className="inline-flex items-center space-x-2 bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 transition-colors"
                >
                  <span>🔥 See What&apos;s Trending</span>
                  <ArrowRightIcon className="w-5 h-5" />
                </Link>
                <Link
                  href="/memes"
                  className="inline-flex items-center space-x-2 bg-gray-600 text-white px-6 py-3 rounded-md font-medium hover:bg-gray-700 transition-colors"
                >
                  <span>Browse All Memes</span>
                  <ArrowRightIcon className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">No featured memes available at the moment.</p>
            <Link
              href="/memes"
              className="inline-flex items-center space-x-2 mt-4 text-indigo-600 hover:text-indigo-700 font-medium"
            >
              <span>Browse all memes</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Gallery Modals */}
      {isGalleryOpen && selectedMemeIndex !== null && featuredMemes[selectedMemeIndex] && (
        <>
          {featuredMemes[selectedMemeIndex].source === 'github' ? (
            <GitHubMemeGalleryModal
              isOpen={isGalleryOpen}
              onClose={closeGalleryModal}
              memes={featuredMemes.filter(meme => meme.source === 'github').map(meme => ({
                name: meme.githubMeme?.name || meme.title || 'GitHub Meme',
                path: meme.githubMeme?.path || '',
                sha: meme.id || meme.githubMeme?.sha || '',
                size: meme.githubMeme?.size || 0,
                url: meme.githubMeme?.url || meme.image_url || '',
                html_url: meme.githubMeme?.html_url || '',
                git_url: meme.githubMeme?.git_url || '',
                download_url: meme.githubMeme?.download_url || meme.image_url || '',
                type: meme.githubMeme?.type || 'file',
                repository_owner: meme.githubMeme?.repository_owner || meme.created_by_username || 'GitHub',
                repository_name: meme.githubMeme?.repository_name || '',
                repository_url: meme.githubMeme?.repository_url || '',
                like_count: meme.like_count,
                is_liked_by_user: meme.is_liked_by_user
              }))}
              initialIndex={featuredMemes.filter(meme => meme.source === 'github').findIndex(meme => meme.id === featuredMemes[selectedMemeIndex].id)}
            />
          ) : (
            <MemeGalleryModal
              isOpen={isGalleryOpen}
              onClose={closeGalleryModal}
              memes={featuredMemes.filter(meme => meme.source === 'local')}
              initialIndex={featuredMemes.filter(meme => meme.source === 'local').findIndex(meme => meme.id === featuredMemes[selectedMemeIndex].id)}
            />
          )}
        </>
      )}
    </section>
  );
}