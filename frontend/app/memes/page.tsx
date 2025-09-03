'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MixedMeme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import MixedMemeGrid from '@/app/ui/memes/mixed-meme-grid';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import { FunnelIcon, CodeBracketIcon, PlusIcon } from '@heroicons/react/24/outline';

export default function MemesPage() {
  const [memes, setMemes] = useState<MixedMeme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    category: '',
    tag: '',
    search: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [searchResults, setSearchResults] = useState<MixedMeme[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (filters.search.trim()) {
      // If there's a search query, perform search
      performSearch(filters.search);
    } else {
      // If no search query, load regular memes
      loadMemes(true);
    }
  }, [filters.search]);

  useEffect(() => {
    if (!filters.search.trim()) {
      loadMemes(true);
    }
  }, [filters.category, filters.tag]);

  const loadMemes = async (reset = false) => {
    setIsLoading(true);
    setError('');

    try {
      const currentPage = reset ? 1 : page;
      const response = await apiClient.getMixedMemes({
        category: filters.category || undefined,
        tag: filters.tag || undefined,
        page: currentPage,
        limit: 12,
        includeGitHub: true,
      });

      if (reset) {
        setMemes(response.results);
        setPage(1);
      } else {
        setMemes(prev => [...prev, ...response.results]);
      }

      setHasMore(!!response.next);
      if (!reset) {
        setPage(prev => prev + 1);
      }
    } catch (error: any) {
      setError(error.message || 'Failed to load memes');
    } finally {
      setIsLoading(false);
    }
  };

  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      // Search for memes using the unified backend API
      const searchResults = await apiClient.searchUnified(query);
      
      // Convert search results to mixed meme format
      const mixedSearchResults = searchResults.map((meme: any) => ({
        id: meme.id,
        title: meme.title,
        image_url: meme.image_url || '',
        source: meme.source as 'local' | 'github',
        originalMeme: meme,
        like_count: meme.like_count || 0,
        is_liked_by_user: meme.is_liked_by_user || false,
        created_at: meme.created_at,
        created_by_username: meme.created_by_username || 'Unknown',
        created_by_profile_image: meme.created_by_profile_image || '',
      }));

      setSearchResults(mixedSearchResults);
    } catch (error: any) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleLoadMore = () => {
    if (!isLoading && hasMore && !filters.search.trim()) {
      loadMemes(false);
    }
  };

  const handleSearch = (query: string) => {
    setFilters(prev => ({ ...prev, search: query }));
  };

  const handleFilterChange = (filterType: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [filterType]: value }));
  };

  const clearFilters = () => {
    setFilters({ category: '', tag: '', search: '' });
    setSearchResults([]);
  };

  const categories = [
    'funny', 'meme', 'reaction', 'wholesome', 'dark', 'trending', 'classic', 'original'
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Browse Memes</h1>
              <p className="text-gray-600 mt-1">Discover and explore memes from our community and GitHub repository</p>
            </div>
            <div className="flex items-center space-x-3">
              <Link
                href="/github-memes"
                className="flex items-center space-x-2 bg-indigo-600 text-white rounded-md px-4 py-2 text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                <CodeBracketIcon className="w-4 h-4" />
                <span>GitHub Memes</span>
              </Link>
              <Link
                href="/contribute"
                className="flex items-center space-x-2 bg-green-600 text-white rounded-md px-4 py-2 text-sm font-medium hover:bg-green-700 transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Contribute</span>
              </Link>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2 bg-white border border-gray-300 rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <FunnelIcon className="w-4 h-4" />
                <span>Filters</span>
              </button>
            </div>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Search Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Search
                  </label>
                  <input
                    type="text"
                    value={filters.search}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Search memes..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 placeholder-gray-500"
                  />
                </div>
                {/* Category Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                  >
                    <option value="">All Categories</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tag Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tag
                  </label>
                  <input
                    type="text"
                    value={filters.tag}
                    onChange={(e) => handleFilterChange('tag', e.target.value)}
                    placeholder="Enter a tag..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 placeholder-gray-500"
                  />
                </div>

                {/* Clear Filters */}
                <div className="flex items-end">
                  <button
                    onClick={clearFilters}
                    className="w-full bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 transition-colors"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md mb-6">
            {error}
          </div>
        )}

        {/* Memes Grid */}
        <MixedMemeGrid
          memes={filters.search.trim() ? searchResults : memes}
          isLoading={isLoading || isSearching}
          onLoadMore={handleLoadMore}
          hasMore={hasMore}
          searchable={true}
          onSearch={handleSearch}
          emptyMessage={filters.search.trim() ? "No search results found." : "No memes match your criteria. Try adjusting your filters."}
        />
      </main>

      <Footer />
    </div>
  );
}