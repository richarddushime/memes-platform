'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { MixedMeme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import MixedMemeGrid from '@/app/ui/memes/mixed-meme-grid';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import { FunnelIcon, CodeBracketIcon, PlusIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

export default function MemesPage() {
  const [memes, setMemes] = useState<MixedMeme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    category: '',
    tag: '',
    search: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [filteredMemes, setFilteredMemes] = useState<MixedMeme[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Filter memes based on search query and other filters
    let filtered = memes;
    
    if (filters.search.trim()) {
      const searchLower = filters.search.toLowerCase();
      filtered = memes.filter(meme => {
        const titleMatch = meme.title.toLowerCase().includes(searchLower);
        const descriptionMatch = meme.originalMeme?.description?.toLowerCase().includes(searchLower) || false;
        const categoryMatch = meme.originalMeme?.category?.toLowerCase().includes(searchLower) || false;
        const tagsMatch = meme.originalMeme?.tags?.some(tag => tag.toLowerCase().includes(searchLower)) || false;
        
        return titleMatch || descriptionMatch || categoryMatch || tagsMatch;
      });
    }
    
    if (filters.category) {
      filtered = filtered.filter(meme => meme.originalMeme?.category === filters.category);
    }
    
    if (filters.tag) {
      filtered = filtered.filter(meme => 
        meme.originalMeme?.tags?.some(tag => tag.toLowerCase().includes(filters.tag.toLowerCase())) || false
      );
    }
    
    setFilteredMemes(filtered);
  }, [memes, filters.search, filters.category, filters.tag]);

  useEffect(() => {
    // Load memes when filters change, filtering will be handled by the above useEffect
    loadMemes(true);
  }, [filters.category, filters.tag]);

  const loadMemes = async (reset = false) => {
    setIsLoading(true);
    setError('');

    try {
      // Load all memes at once to get the true total count
      const response = await apiClient.getMixedMemes({
        category: filters.category || undefined,
        tag: filters.tag || undefined,
        page: 1,
        limit: 1000, // Load all memes to get accurate total count
        includeGitHub: true,
      });

      setMemes(response.results);
      setFilteredMemes(response.results);

    } catch (error: any) {
      setError(error.message || 'Failed to load memes');
    } finally {
      setIsLoading(false);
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
              {/* Stats - Inline with buttons */}
              <div className="flex items-center space-x-4 bg-white rounded-lg px-4 py-2 shadow-sm border border-gray-200">
                <div className="text-center">
                  <div className="text-lg font-bold text-indigo-600">{memes.length}</div>
                  <div className="text-xs text-gray-500">Total</div>
                </div>
                <div className="w-px h-6 bg-gray-300"></div>
                <div className="text-center">
                  <div className="text-lg font-bold text-green-600">{filteredMemes.length}</div>
                  <div className="text-xs text-gray-500">Showing</div>
                </div>
              </div>
              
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

          {/* Search Bar */}
          <div className="max-w-md mx-auto mb-8">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search memes by filename..."
                value={filters.search}
                onChange={(e) => handleSearch(e.target.value)}
                className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
              />
            </div>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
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
          memes={filteredMemes}
          isLoading={isLoading}
          onLoadMore={undefined}
          hasMore={false}
          searchable={false}
          emptyMessage={filters.search.trim() ? "No search results found." : "No memes match your criteria. Try adjusting your filters."}
        />
      </main>

      <Footer />
    </div>
  );
}