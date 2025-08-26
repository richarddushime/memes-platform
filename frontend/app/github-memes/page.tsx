'use client';

import { useState, useEffect } from 'react';
import { GitHubMeme, apiClient } from '@/app/lib/api';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { MagnifyingGlassIcon, PhotoIcon, HeartIcon, ShareIcon } from '@heroicons/react/24/outline';
import GitHubMemeGalleryModal from '@/app/ui/memes/github-meme-gallery-modal';

export interface ExtendedGitHubMeme extends GitHubMeme {
  repository_owner?: string;
  repository_name?: string;
  repository_url?: string;
}

export default function GitHubMemesPage() {
  const [memes, setMemes] = useState<ExtendedGitHubMeme[]>([]);
  const [filteredMemes, setFilteredMemes] = useState<ExtendedGitHubMeme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [selectedMemeIndex, setSelectedMemeIndex] = useState(0);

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

      setMemes(allMemes);
      setFilteredMemes(allMemes);
    } catch (error: any) {
      setError(error.message || 'Failed to load GitHub memes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleImageClick = (index: number) => {
    setSelectedMemeIndex(index);
    setGalleryModalOpen(true);
  };

  const handleCloseGallery = () => {
    setGalleryModalOpen(false);
  };

  const getFileExtension = (filename: string) => {
    return filename.split('.').pop()?.toLowerCase() || '';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              GitHub Memes Gallery
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Browse the largest collection of programming memes from GitHub repositories
            </p>
          </div>

          {/* Search Bar */}
          <div className="max-w-md mx-auto mb-8">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search memes by filename..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
              />
            </div>
          </div>

          {/* Stats */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center space-x-6 bg-white rounded-lg px-6 py-4 shadow-sm">
              <div>
                <div className="text-2xl font-bold text-indigo-600">{memes.length}</div>
                <div className="text-sm text-gray-500">Total Memes</div>
              </div>
              <div className="w-px h-8 bg-gray-300"></div>
              <div>
                <div className="text-2xl font-bold text-green-600">{filteredMemes.length}</div>
                <div className="text-sm text-gray-500">Showing</div>
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-6 text-center">
            {error}
          </div>
        )}

        {/* Memes Grid */}
        {filteredMemes.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
            {filteredMemes.map((meme, index) => (
              <div
                key={meme.sha}
                className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden group"
              >
                {/* Image Container */}
                <div 
                  className="aspect-square bg-gray-100 relative overflow-hidden cursor-pointer"
                  onClick={() => handleImageClick(index)}
                >
                  <img
                    src={meme.download_url}
                    alt={meme.name}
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
                  

                </div>

                {/* Meme Info */}
                <div className="p-4">
                  <h3 className="font-medium text-gray-900 text-sm mb-2 truncate" title={meme.name}>
                    {meme.name}
                  </h3>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                    <span>{formatFileSize(meme.size)}</span>
                    <a
                      href={meme.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 transition-colors"
                    >
                      View on GitHub
                    </a>
                  </div>

                  {/* Like and Share Buttons */}
                  <div className="flex items-center justify-between mb-2">
                    <button className="flex items-center space-x-1 text-gray-500 hover:text-red-500 transition-colors">
                      <HeartIcon className="w-4 h-4" />
                      <span className="text-xs">Like</span>
                    </button>
                    <button className="flex items-center space-x-1 text-gray-500 hover:text-blue-500 transition-colors">
                      <ShareIcon className="w-4 h-4" />
                      <span className="text-xs">Share</span>
                    </button>
                  </div>

                  {/* Repository Tag */}
                  {meme.repository_owner && (
                    <div className="text-xs text-gray-400 mt-2">
                      by{' '}
                      <a
                        href={`https://github.com/${meme.repository_owner}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-gray-600 hover:text-indigo-600 transition-colors"
                      >
                        {meme.repository_owner}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="mx-auto h-24 w-24 text-gray-400 mb-4">
              <PhotoIcon className="w-full h-full" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchQuery ? 'No memes found' : 'No memes available'}
            </h3>
            <p className="text-gray-500">
              {searchQuery 
                ? `No memes match "${searchQuery}". Try a different search term.`
                : 'Unable to load memes from the GitHub repository.'
              }
            </p>
          </div>
        )}

        {/* Load More Info */}
        {filteredMemes.length > 0 && (
          <div className="text-center mt-8 text-gray-500">
            <p>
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
    </div>
  );
}
