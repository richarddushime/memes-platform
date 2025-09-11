'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { GitHubMeme, apiClient } from '@/app/lib/api';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import CacheManager from '@/app/ui/common/cache-manager';
import { MagnifyingGlassIcon, PhotoIcon, HeartIcon, RocketLaunchIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import GitHubMemeGalleryModal from '@/app/ui/memes/github-meme-gallery-modal';
import { useToastHelpers } from '@/app/ui/common/toast';

export interface ExtendedGitHubMeme extends GitHubMeme {
  repository_owner?: string;
  repository_name?: string;
  repository_url?: string;
  like_count?: number;
  is_liked_by_user?: boolean;
}

export default function GitHubMemesPage() {
  const [memes, setMemes] = useState<ExtendedGitHubMeme[]>([]);
  const [filteredMemes, setFilteredMemes] = useState<ExtendedGitHubMeme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [selectedMemeIndex, setSelectedMemeIndex] = useState(0);
  const [loadingStates, setLoadingStates] = useState<{ [key: string]: boolean }>({});
  const { success, error: showError, warning } = useToastHelpers();

  useEffect(() => {
    loadAllGitHubMemes();
  }, []);

  useEffect(() => {
    // Filter memes based on search query
    const filtered = memes.filter(meme =>
      meme.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredMemes(filtered);
  }, [memes, searchQuery]);

  const loadAllGitHubMemes = async () => {
    setIsLoading(true);
    setError('');

    try {
      const allMemes: ExtendedGitHubMeme[] = [];

      // Load main repository memes
      try {
        const mainRepoMemes = await apiClient.getGitHubMemes();
        // Add repository info for main repo
        const extendedMainMemes = mainRepoMemes.map(meme => ({
          ...meme,
          repository_owner: 'richarddushime',
          repository_name: 'TheBigMemesStore',
          repository_url: 'https://github.com/richarddushime/TheBigMemesStore'
        }));
        allMemes.push(...extendedMainMemes);
      } catch (error) {
        console.warn('Failed to load main repository memes:', error);
      }

      // Load approved submissions
      try {
        const approvedRepos = await apiClient.getApprovedGitHubRepositories();
        
        for (const repo of approvedRepos) {
          try {
            const repoMemes = await apiClient.getGitHubRepoMemes(
              repo.repository_owner, 
              repo.repository_name,
              repo.repository_path
            );
            
            // Add repository info to each meme
            const extendedRepoMemes = repoMemes.map(meme => ({
              ...meme,
              repository_owner: repo.repository_owner,
              repository_name: repo.repository_name,
              repository_url: repo.repository_url
            }));
            
            allMemes.push(...extendedRepoMemes);
          } catch (repoError) {
            console.warn(`Failed to load memes from ${repo.repository_owner}/${repo.repository_name}:`, repoError);
          }
        }
      } catch (error) {
        console.warn('Failed to load approved repositories:', error);
      }

      // Load like counts and status for all memes
      const memesWithLikes = await Promise.all(
        allMemes.map(async (meme) => {
          try {
            const memeId = `github-${meme.sha}`;
            const likeData = await apiClient.getGitHubMemeLikeStatus(memeId);
            return {
              ...meme,
              like_count: likeData.like_count || 0,
              is_liked_by_user: likeData.is_liked_by_user || false
            };
          } catch (error) {
            console.warn(`Failed to load like data for meme ${meme.sha}:`, error);
            return {
              ...meme,
              like_count: 0,
              is_liked_by_user: false
            };
          }
        })
      );

      // Sort memes by like count in descending order (most liked first)
      const sortedMemes = memesWithLikes.sort((a, b) => (b.like_count || 0) - (a.like_count || 0));
      setMemes(sortedMemes);
      setFilteredMemes(sortedMemes);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load GitHub memes';
      setError(errorMessage);
      
      // Show user-friendly error message
      if (errorMessage.includes('rate limit exceeded')) {
        warning('GitHub API Rate Limit', 'Too many requests to GitHub. Please wait a moment and try again, or add a GitHub token to increase limits.');
      } else if (errorMessage.includes('403')) {
        warning('GitHub API Access Denied', 'Unable to access GitHub repositories. This might be due to rate limiting. Consider adding a GitHub token for better access.');
      } else {
        showError('Failed to load memes', errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };


  const handleCloseGallery = () => {
    setGalleryModalOpen(false);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleLike = async (meme: ExtendedGitHubMeme) => {
    const memeId = `github-${meme.sha}`;
    setLoadingStates(prev => ({ ...prev, [`like-${memeId}`]: true }));

    try {
      if (meme.is_liked_by_user) {
        await apiClient.unlikeGitHubMeme(memeId);
        setMemes(prev => {
          const updated = prev.map(m => 
            m.sha === meme.sha 
              ? { ...m, is_liked_by_user: false, like_count: (m.like_count || 0) - 1 }
              : m
          );
          // Re-sort by like count after update
          return updated.sort((a, b) => (b.like_count || 0) - (a.like_count || 0));
        });
        success('Meme unliked! 💔');
      } else {
        await apiClient.likeGitHubMeme(memeId, {
          meme_id: memeId,
          title: meme.name,
          description: '',
          image_url: meme.download_url,
          like_count: meme.like_count || 0,
          is_liked_by_user: meme.is_liked_by_user || false,
        });
        setMemes(prev => {
          const updated = prev.map(m => 
            m.sha === meme.sha 
              ? { ...m, is_liked_by_user: true, like_count: (m.like_count || 0) + 1 }
              : m
          );
          // Re-sort by like count after update
          return updated.sort((a, b) => (b.like_count || 0) - (a.like_count || 0));
        });
        success('Meme liked! ❤️');
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update like status';
      showError(errorMessage);
    } finally {
      setLoadingStates(prev => ({ ...prev, [`like-${memeId}`]: false }));
    }
  };

  const handleBoost = async (meme: ExtendedGitHubMeme) => {
    const memeId = `github-${meme.sha}`;
    setLoadingStates(prev => ({ ...prev, [`boost-${memeId}`]: true }));

    try {
      await apiClient.boostMixedMeme(memeId, 'github', {
        meme_id: memeId,
        title: meme.name,
        description: '',
        image_url: meme.download_url,
        like_count: meme.like_count || 0,
        is_liked_by_user: meme.is_liked_by_user || false,
      });
      setMemes(prev => {
        const updated = prev.map(m => 
          m.sha === meme.sha 
            ? { ...m, like_count: (m.like_count || 0) + 10 }
            : m
        );
        // Re-sort by like count after update
        return updated.sort((a, b) => (b.like_count || 0) - (a.like_count || 0));
      });
      success('Meme boosted with 10 likes! 🚀');
    } catch (error: unknown) {
      if (error instanceof Error && error.message?.includes('already liked or boosted')) {
        warning('You have already liked or boosted this meme! 🎯');
      } else {
        const errorMessage = error instanceof Error ? error.message : 'Failed to boost meme';
        showError(errorMessage);
      }
    } finally {
      setLoadingStates(prev => ({ ...prev, [`boost-${memeId}`]: false }));
    }
  };

  const handleShare = async (meme: ExtendedGitHubMeme) => {
    try {
      const shareText = `Spread The Laughter
Check out this awesome memes! 😂
from our meme collection! 🎭

${meme.download_url}

🤣 There is more   funniest thing I've seen today!

Discover and explore memes from our community and have fun 

 ${window.location.origin}/ `;

      const shareData = {
        title: 'Check out this awesome meme! 😂',
        text: shareText,
        url: window.location.href
      };

      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        success('Meme shared successfully! 🎉');
      } else {
        await navigator.clipboard.writeText(shareText);
        success('Meme link copied to clipboard! 📋');
      }
    } catch (error: unknown) {
      if (error instanceof Error && error.name !== 'AbortError') {
        showError('Failed to share meme');
      }
    }
  };

  const handleDownload = async (meme: ExtendedGitHubMeme) => {
    try {
      if (meme.download_url) {
        const response = await fetch(meme.download_url);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = meme.name;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        success('Meme downloaded! 💾');
      }
    } catch (err: unknown) {
      showError('Failed to download meme');
    }
  };

  const openGalleryModal = (index: number) => {
    setSelectedMemeIndex(index);
    setGalleryModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex justify-center items-center">
          <LoadingSpinner size="large" />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="text-center mb-6 sm:mb-8 md:mb-12 px-2 sm:px-4">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-3 sm:mb-4">
              GitHub Memes Gallery
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Browse the largest collection of programming memes from GitHub repositories
            </p>
          </div>

          {/* Search Bar */}
          <div className="max-w-sm sm:max-w-md mx-auto mb-4 sm:mb-6 md:mb-8 px-2 sm:px-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search memes by filename..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="block w-full pl-9 sm:pl-10 pr-3 py-2.5 sm:py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 text-sm sm:text-base"
              />
            </div>
          </div>

          {/* Stats */}
          <div className="text-center mb-4 sm:mb-6 md:mb-8 px-2 sm:px-4">
            <div className="inline-flex items-center space-x-3 sm:space-x-4 md:space-x-6 bg-white rounded-lg px-3 sm:px-4 md:px-6 py-2 sm:py-3 md:py-4 shadow-sm">
              <div>
                <div className="text-lg sm:text-xl md:text-2xl font-bold text-indigo-600">{memes.length}</div>
                <div className="text-xs text-gray-500">Total</div>
              </div>
              <div className="w-px h-5 sm:h-6 md:h-8 bg-gray-300"></div>
              <div>
                <div className="text-lg sm:text-xl md:text-2xl font-bold text-green-600">{filteredMemes.length}</div>
                <div className="text-xs text-gray-500">Showing</div>
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-6 text-center">
            <p className="mb-3">{error}</p>
            <button
              onClick={loadAllGitHubMemes}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Try Again
            </button>
            {error.includes('rate limit') && (
              <p className="mt-2 text-sm text-red-500">
                💡 Tip: Add a GitHub token to increase rate limits. See GITHUB_SETUP.md for instructions.
              </p>
            )}
          </div>
        )}

        {/* Memes Grid */}
        {filteredMemes.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4 md:gap-5 lg:gap-6">
            {filteredMemes.map((meme, index) => {
              const memeId = `github-${meme.sha}`;
              const isLikeLoading = loadingStates[`like-${memeId}`];
              const isBoostLoading = loadingStates[`boost-${memeId}`];
              
              return (
                <div
                  key={meme.sha}
                  className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden group"
                >
                  {/* Image Container */}
                  <div 
                    className="aspect-square bg-gray-100 relative overflow-hidden cursor-pointer"
                    onClick={() => openGalleryModal(index)}
                  >
                  {meme.download_url && meme.download_url.trim() !== '' ? (
                    <Image
                      src={meme.download_url}
                      alt={meme.name}
                      width={300}
                      height={300}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      loading="lazy"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent) {
                          parent.innerHTML = `
                            <div class="w-full h-full flex items-center justify-center bg-gray-200">
                              <div class="text-center text-gray-500">
                                <PhotoIcon class="w-12 h-12 mx-auto mb-2" />
                                <p class="text-sm">Image not available</p>
                              </div>
                            </div>
                          `;
                        }
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-200">
                      <div className="text-center">
                        <PhotoIcon className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">No Image</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Meme Info */}
                <div className="p-3 sm:p-2 md:p-3 lg:p-4">
                  <h3 className="font-medium text-gray-900 text-xs sm:text-sm mb-1 sm:mb-2 truncate" title={meme.name}>
                    {meme.name}
                  </h3>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1 sm:mb-2">
                    <span className="text-xs truncate flex-1 mr-2">{formatFileSize(meme.size)}</span>
                    <a
                      href={meme.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 transition-colors text-xs whitespace-nowrap"
                    >
                      GitHub
                    </a>
                  </div>

                  {/* Like Count */}
                  {meme.like_count !== undefined && meme.like_count > 0 && (
                    <div className="text-xs text-gray-500 mb-1 text-center">
                      {meme.like_count} {meme.like_count === 1 ? 'like' : 'likes'}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center justify-center space-x-2 mb-1 sm:mb-2">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLike(meme);
                      }}
                      disabled={isLikeLoading}
                      className={`flex items-center space-x-1 px-2 py-1 rounded-md transition-colors ${
                        meme.is_liked_by_user 
                          ? 'text-red-500 bg-red-50' 
                          : 'text-gray-500 hover:text-red-500 hover:bg-red-50'
                      }`}
                      title={meme.is_liked_by_user ? 'Unlike' : 'Like'}
                    >
                      {meme.is_liked_by_user ? (
                        <HeartSolidIcon className="w-4 h-4" />
                      ) : (
                        <HeartIcon className="w-4 h-4" />
                      )}
                      <span className="text-xs">Like</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBoost(meme);
                      }}
                      disabled={isBoostLoading}
                      className="flex items-center space-x-1 px-2 py-1 rounded-md bg-gradient-to-r from-orange-500 to-red-500 text-white hover:from-orange-600 hover:to-red-600 transition-all duration-200 transform hover:scale-105"
                      title="Boost me! (10 likes)"
                    >
                      <RocketLaunchIcon className="w-3 h-3" />
                      <span className="text-xs font-medium">Boost</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShare(meme);
                      }}
                      className="flex items-center space-x-1 px-2 py-1 rounded-md bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 transition-all duration-200 transform hover:scale-105"
                      title="Share with friends"
                    >
                      <span className="text-xs">😂</span>
                      <span className="text-xs font-medium">Share</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownload(meme);
                      }}
                      className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                      title="Download"
                    >
                      <ArrowDownTrayIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                    </button>
                  </div>

                  {/* Repository Tag */}
                  {meme.repository_owner && (
                    <div className="text-xs text-gray-400 mt-0.5 sm:mt-1 truncate">
                      by{' '}
                      <a
                        href={`https://github.com/${meme.repository_owner}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-gray-600 hover:text-indigo-600 transition-colors truncate"
                        title={meme.repository_owner}
                      >
                        {meme.repository_owner}
                      </a>
                    </div>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 sm:py-12 px-4">
            <div className="mx-auto h-16 w-16 sm:h-24 sm:w-24 text-gray-400 mb-4">
              <PhotoIcon className="w-full h-full" />
            </div>
            <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">
              {searchQuery ? 'No memes found' : 'No memes available'}
            </h3>
            <p className="text-sm sm:text-base text-gray-500 max-w-md mx-auto">
              {searchQuery 
                ? `No memes match "${searchQuery}". Try a different search term.`
                : 'Unable to load memes from the GitHub repository.'
              }
            </p>
          </div>
        )}

        {/* Load More Info */}
        {filteredMemes.length > 0 && (
          <div className="text-center mt-6 sm:mt-8 text-gray-500 px-4">
            <p className="text-sm sm:text-base">
              Showing {filteredMemes.length} of {memes.length} memes from the repository
            </p>
          </div>
        )}

        {/* Gallery Modal */}
        {galleryModalOpen && (
          <GitHubMemeGalleryModal
            memes={filteredMemes}
            initialIndex={selectedMemeIndex}
            isOpen={galleryModalOpen}
            onClose={handleCloseGallery}
          />
        )}
      </main>

      <Footer />
      <CacheManager />
    </div>
  );
}
