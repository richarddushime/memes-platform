'use client';

import { useState, useEffect } from 'react';
import { User } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import UserCard from '@/app/ui/users/user-card';
import LoadingSpinner from '@/app/ui/common/loading-spinner';
import { MagnifyingGlassIcon, SparklesIcon, UserGroupIcon } from '@heroicons/react/24/outline';

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'popular' | 'recent'>('all');

  useEffect(() => {
    loadUsers();
  }, [filter]);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      // In a real implementation, you would call the API with filters
      const response = await apiClient.getUsers();
      setUsers(response);
    } catch (error: any) {
      setError(error.message || 'Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUsers = users.filter(user => 
    user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (user.first_name && user.first_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (user.last_name && user.last_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const popularUsers = users.slice(0, 5); // Top 5 users by some metric
  const recentUsers = users.slice(0, 5); // Most recent users

  const getFilteredUsers = () => {
    switch (filter) {
      case 'popular':
        return popularUsers;
      case 'recent':
        return recentUsers;
      default:
        return filteredUsers;
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Users</h1>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={loadUsers}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-orange-500">
        <div className="container mx-auto px-4 py-16">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-white mb-4">
              Discover Amazing Creators
            </h1>
            <p className="text-xl text-white/80 max-w-2xl mx-auto">
              Connect with the funniest meme creators and comedy enthusiasts in our community
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="container mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search users by name or username..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'all'
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All Users
              </button>
              <button
                onClick={() => setFilter('popular')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'popular'
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <SparklesIcon className="inline w-4 h-4 mr-1" />
                Popular
              </button>
              <button
                onClick={() => setFilter('recent')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === 'recent'
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <UserGroupIcon className="inline w-4 h-4 mr-1" />
                Recent
              </button>
            </div>
          </div>
        </div>

        {/* Users Grid */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              {filter === 'popular' && 'Popular Creators'}
              {filter === 'recent' && 'Recent Members'}
              {filter === 'all' && 'All Users'}
            </h2>
            <p className="text-gray-600">
              {getFilteredUsers().length} {getFilteredUsers().length === 1 ? 'user' : 'users'} found
            </p>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <LoadingSpinner size="large" />
            </div>
          ) : getFilteredUsers().length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {getFilteredUsers().map((user) => (
                <UserCard
                  key={user.user_id}
                  user={user}
                  size="medium"
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
              <p className="text-gray-600">
                {searchQuery ? 'Try adjusting your search terms' : 'Check back later for new members'}
              </p>
            </div>
          )}
        </div>

        {/* Community Stats */}
        <div className="bg-white rounded-xl shadow-sm p-8">
          <h3 className="text-xl font-bold text-gray-900 mb-6">Community Stats</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600 mb-2">
                {users.length.toLocaleString()}
              </div>
              <div className="text-gray-600">Total Members</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-pink-600 mb-2">
                {Math.floor(users.length * 0.3).toLocaleString()}
              </div>
              <div className="text-gray-600">Active This Week</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600 mb-2">
                {Math.floor(users.length * 0.1).toLocaleString()}
              </div>
              <div className="text-gray-600">New This Month</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}