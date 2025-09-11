'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/app/lib/auth-provider';
import { apiClient } from '@/app/lib/api';
import Navbar from '@/app/ui/navbar';
import Footer from '@/app/ui/footer';
import {
  ShieldCheckIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  UsersIcon,
  PhotoIcon,
  CodeBracketIcon,
  StarIcon,
  CogIcon,
  ShareIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';

interface GitHubSubmission {
  submission_id: string;
  repository_url: string;
  description: string;
  contact_email?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'INTEGRATED';
  admin_notes?: string;
  repository_name?: string;
  repository_owner?: string;
  repository_description?: string;
  repository_stars?: number;
  repository_language?: string;
  submitted_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

interface AdminUser {
  user_id: string;
  username: string;
  email: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  is_verified: boolean;
  total_memes_created: number;
  total_likes_received: number;
  created_at: string;
  last_login?: string;
}

interface AdminMeme {
  meme_id: string;
  title: string;
  description?: string;
  image_url?: string;
  status: string;
  is_approved: boolean;
  is_featured: boolean;
  like_count: number;
  view_count: number;
  created_by_username?: string;
  created_at: string;
  updated_at?: string;
}

type TabType = 'overview' | 'users' | 'memes' | 'submissions';

export default function AdminDashboard() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  
  // Data states
  const [submissions, setSubmissions] = useState<GitHubSubmission[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [memes, setMemes] = useState<AdminMeme[]>([]);
  const [comprehensiveStats, setComprehensiveStats] = useState<{
    total_users: number;
    total_memes: number;
    total_submissions: number;
    pending_submissions: number;
    approved_submissions: number;
    rejected_submissions: number;
    total_likes: number;
    total_views: number;
    total_shares?: number;
    total_downloads?: number;
    active_users_today: number;
    memes_created_today: number;
    breakdown: {
      local_memes: number;
      github_memes: number;
      local_likes: number;
      github_likes: number;
      local_shares?: number;
      github_shares?: number;
      local_downloads?: number;
      github_downloads?: number;
    };
  } | null>(null);
  
  // Loading states
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingMemes, setLoadingMemes] = useState(false);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  
  // Error states
  const [error, setError] = useState('');
  
  // Confirmation states
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'user' | 'meme' | 'submission' | null;
    id: string;
    name: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      await Promise.all([
        loadSubmissions(),
        loadUsers(),
        loadMemes(),
        loadComprehensiveStats()
      ]);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load data';
      setError(errorMessage);
    }
  }, []);

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.push('/users/login?redirect=/admin');
        return;
      }
      if (!isAdmin) {
        router.push('/');
        return;
      }
      loadData();
    }
  }, [isAuthenticated, isAdmin, isLoading, router, loadData]);

  const loadSubmissions = async () => {
    try {
      setLoadingSubmissions(true);
      const response = await apiClient.getGitHubSubmissions();
      setSubmissions(response);
    } catch (error: unknown) {
      console.error('Failed to load submissions:', error);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const loadUsers = async () => {
    try {
      setLoadingUsers(true);
      const response = await apiClient.getAllUsers();
      setUsers(response);
    } catch (error: unknown) {
      console.error('Failed to load users:', error);
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadMemes = async () => {
    try {
      setLoadingMemes(true);
      const response = await apiClient.getAllMemes();
      setMemes(response);
    } catch (error: unknown) {
      console.error('Failed to load memes:', error);
    } finally {
      setLoadingMemes(false);
    }
  };

  const loadComprehensiveStats = async () => {
    try {
      setLoadingStats(true);
      const response = await apiClient.getComprehensiveStats();
      
      // Debug the response structure
      console.log('Comprehensive stats response:', response);
      
      // Validate the response structure
      if (response && typeof response === 'object') {
        // Ensure required fields exist with fallback values
        const validatedStats = {
          total_users: response.total_users || 0,
          total_memes: response.total_memes || 0,
          total_submissions: response.total_submissions || 0,
          pending_submissions: response.pending_submissions || 0,
          approved_submissions: response.approved_submissions || 0,
          rejected_submissions: response.rejected_submissions || 0,
          total_likes: response.total_likes || 0,
          total_views: response.total_views || 0,
          total_shares: response.total_shares,
          total_downloads: response.total_downloads,
          active_users_today: response.active_users_today || 0,
          memes_created_today: response.memes_created_today || 0,
          breakdown: {
            local_memes: response.breakdown?.local_memes || 0,
            github_memes: response.breakdown?.github_memes || 0,
            local_likes: response.breakdown?.local_likes || 0,
            github_likes: response.breakdown?.github_likes || 0,
            local_shares: response.breakdown?.local_shares,
            github_shares: response.breakdown?.github_shares,
            local_downloads: response.breakdown?.local_downloads,
            github_downloads: response.breakdown?.github_downloads,
          }
        };
        
        setComprehensiveStats(validatedStats);
      } else {
        console.warn('Invalid stats response structure:', response);
        setComprehensiveStats(null);
      }
    } catch (error: unknown) {
      console.error('Failed to load comprehensive stats:', error);
      setComprehensiveStats(null);
    } finally {
      setLoadingStats(false);
    }
  };

  const handleSubmissionStatusUpdate = async (submissionId: string, status: string, notes?: string) => {
    try {
      await apiClient.updateGitHubSubmissionStatus(submissionId, status, notes);
      await loadSubmissions();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update submission status';
      setError(errorMessage);
    }
  };

  const handleUserDelete = async (userId: string) => {
    try {
      await apiClient.deleteUser(userId);
      await loadUsers();
      setDeleteConfirm(null);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete user';
      setError(errorMessage);
    }
  };

  const handleUserStatusUpdate = async (userId: string, updates: { is_active?: boolean; is_verified?: boolean; is_staff?: boolean }) => {
    try {
      await apiClient.updateUserStatus(userId, updates);
      await loadUsers();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update user status';
      setError(errorMessage);
    }
  };

  const handleMemeApproval = async (memeId: string, isApproved: boolean) => {
    try {
      await apiClient.updateMemeStatus(memeId, { is_approved: isApproved });
      await loadMemes();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update meme approval';
      setError(errorMessage);
    }
  };

  const handleMemeFeature = async (memeId: string, isFeatured: boolean) => {
    try {
      await apiClient.updateMemeStatus(memeId, { is_featured: isFeatured });
      await loadMemes();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update meme feature';
      setError(errorMessage);
    }
  };

  const handleMemeDelete = async (memeId: string) => {
    try {
      await apiClient.deleteMemeAdmin(memeId);
      await loadMemes();
      setDeleteConfirm(null);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete meme';
      setError(errorMessage);
    }
  };

  const handleSubmissionDelete = async (submissionId: string) => {
    try {
      await apiClient.deleteGitHubSubmission(submissionId);
      await loadSubmissions();
      setDeleteConfirm(null);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete submission';
      setError(errorMessage);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'text-yellow-600 bg-yellow-100';
      case 'APPROVED':
        return 'text-green-600 bg-green-100';
      case 'REJECTED':
        return 'text-red-600 bg-red-100';
      case 'INTEGRATED':
        return 'text-blue-600 bg-blue-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <ClockIcon className="w-4 h-4" />;
      case 'APPROVED':
        return <CheckCircleIcon className="w-4 h-4" />;
      case 'REJECTED':
        return <XCircleIcon className="w-4 h-4" />;
      case 'INTEGRATED':
        return <ShieldCheckIcon className="w-4 h-4" />;
      default:
        return <ExclamationTriangleIcon className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex justify-center items-center py-12">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <ShieldCheckIcon className="w-8 h-8 text-indigo-600" />
              <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            </div>
            <p className="text-gray-600">
              Manage users, memes, and GitHub repository submissions
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {/* Tabs */}
          <div className="mb-8">
            <nav className="flex space-x-8">
              {[
                { id: 'overview', name: 'Overview', icon: ShieldCheckIcon },
                { id: 'users', name: 'Users', icon: UsersIcon },
                { id: 'memes', name: 'Memes', icon: PhotoIcon },
                { id: 'submissions', name: 'Submissions', icon: CodeBracketIcon },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as TabType)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Platform Statistics Section - Moved to Top */}
          {comprehensiveStats && comprehensiveStats.total_memes !== undefined ? (
            <div className="mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Platform Statistics</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-blue-100 text-sm font-medium">Memes Created</p>
                        <p className="text-3xl font-bold">{comprehensiveStats.total_memes.toLocaleString()}</p>
                        <p className="text-blue-100 text-xs mt-1">
                          {comprehensiveStats.breakdown.local_memes.toLocaleString()} local + {comprehensiveStats.breakdown.github_memes.toLocaleString()} GitHub
                        </p>
                      </div>
                      <PhotoIcon className="w-12 h-12 text-blue-200" />
                    </div>
                  </div>
                  
                  <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-green-100 text-sm font-medium">Likes Given</p>
                        <p className="text-3xl font-bold">{comprehensiveStats.total_likes.toLocaleString()}</p>
                        <p className="text-green-100 text-xs mt-1">
                          {comprehensiveStats.breakdown.local_likes.toLocaleString()} local + {comprehensiveStats.breakdown.github_likes.toLocaleString()} GitHub
                        </p>
                      </div>
                      <StarIcon className="w-12 h-12 text-green-200" />
                    </div>
                  </div>
                  
                  <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-6 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-purple-100 text-sm font-medium">Active Users</p>
                        <p className="text-3xl font-bold">{comprehensiveStats.active_users_today.toLocaleString()}</p>
                        <p className="text-purple-100 text-xs mt-1">
                          of {comprehensiveStats.total_users.toLocaleString()} total users
                        </p>
                      </div>
                      <UsersIcon className="w-12 h-12 text-purple-200" />
                    </div>
                  </div>
                  
                  <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg p-6 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-orange-100 text-sm font-medium">Total Views</p>
                        <p className="text-3xl font-bold">{comprehensiveStats.total_views.toLocaleString()}</p>
                        <p className="text-orange-100 text-xs mt-1">Local memes only</p>
                      </div>
                      <EyeIcon className="w-12 h-12 text-orange-200" />
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-lg p-6 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-cyan-100 text-sm font-medium">Total Shares</p>
                        <p className="text-3xl font-bold">{(comprehensiveStats.total_shares || 0).toLocaleString()}</p>
                        <p className="text-cyan-100 text-xs mt-1">
                          {comprehensiveStats.total_shares !== undefined ? (
                            <>
                              {(comprehensiveStats.breakdown?.local_shares || 0).toLocaleString()} local + {(comprehensiveStats.breakdown?.github_shares || 0).toLocaleString()} GitHub
                            </>
                          ) : (
                            'Stats coming soon'
                          )}
                        </p>
                      </div>
                      <ShareIcon className="w-12 h-12 text-cyan-200" />
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-pink-500 to-pink-600 rounded-lg p-6 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-pink-100 text-sm font-medium">Total Downloads</p>
                        <p className="text-3xl font-bold">{(comprehensiveStats.total_downloads || 0).toLocaleString()}</p>
                        <p className="text-pink-100 text-xs mt-1">
                          {comprehensiveStats.total_downloads !== undefined ? (
                            <>
                              {(comprehensiveStats.breakdown?.local_downloads || 0).toLocaleString()} local + {(comprehensiveStats.breakdown?.github_downloads || 0).toLocaleString()} GitHub
                            </>
                          ) : (
                            'Stats coming soon'
                          )}
                        </p>
                      </div>
                      <ArrowDownTrayIcon className="w-12 h-12 text-pink-200" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Platform Statistics</h2>
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-500">Loading statistics...</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions Card */}
          <div className="mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <a
                  href="https://laugh-it-out-memes.up.railway.app/admin/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center space-y-2 bg-indigo-600 text-white px-4 py-4 rounded-lg hover:bg-indigo-700 transition-colors text-center"
                >
                  <CogIcon className="w-6 h-6" />
                  <span className="text-sm font-medium">Django Admin Panel</span>
                  <span className="text-xs opacity-80">Full database access</span>
                </a>
                <button
                  onClick={() => setActiveTab('users')}
                  className="flex flex-col items-center justify-center space-y-2 bg-green-600 text-white px-4 py-4 rounded-lg hover:bg-green-700 transition-colors text-center"
                >
                  <UsersIcon className="w-6 h-6" />
                  <span className="text-sm font-medium">Manage Users</span>
                  <span className="text-xs opacity-80">View, edit, deactivate</span>
                </button>
                <button
                  onClick={() => setActiveTab('memes')}
                  className="flex flex-col items-center justify-center space-y-2 bg-blue-600 text-white px-4 py-4 rounded-lg hover:bg-blue-700 transition-colors text-center"
                >
                  <PhotoIcon className="w-6 h-6" />
                  <span className="text-sm font-medium">Manage Memes</span>
                  <span className="text-xs opacity-80">Approve, feature, delete</span>
                </button>
                <button
                  onClick={() => setActiveTab('submissions')}
                  className="flex flex-col items-center justify-center space-y-2 bg-purple-600 text-white px-4 py-4 rounded-lg hover:bg-purple-700 transition-colors text-center"
                >
                  <CodeBracketIcon className="w-6 h-6" />
                  <span className="text-sm font-medium">Review Submissions</span>
                  <span className="text-xs opacity-80">GitHub repositories</span>
                </button>
              </div>
            </div>
          </div>

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <UsersIcon className="w-8 h-8 text-blue-500" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Users</p>
                      <p className="text-2xl font-bold text-gray-900">{users.length}</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <PhotoIcon className="w-8 h-8 text-green-500" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600"> Memes Created</p>
                      <p className="text-2xl font-bold text-gray-900">{memes.length}</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <ClockIcon className="w-8 h-8 text-yellow-500" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Pending Submissions</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {submissions.filter(s => s.status === 'PENDING').length}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <StarIcon className="w-8 h-8 text-purple-500" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Featured Memes</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {memes.filter(m => m.is_featured).length}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
                </div>
                <div className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">Recent Users</p>
                        <p className="text-sm text-gray-500">
                          {users.slice(0, 3).map(u => u.username).join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">Recent Memes</p>
                        <p className="text-sm text-gray-500">
                          {memes.slice(0, 3).map(m => m.title).join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">Pending Reviews</p>
                        <p className="text-sm text-gray-500">
                          {submissions.filter(s => s.status === 'PENDING').length} submissions need review
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">User Management</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Staff users cannot be deactivated for security reasons
                </p>
              </div>
              
              {loadingUsers ? (
                <div className="flex justify-center items-center py-12">
                  <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Stats
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {users.map((user) => (
                        <tr key={user.user_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {user.username}
                              </div>
                              <div className="text-sm text-gray-500">{user.email}</div>
                              <div className="text-xs text-gray-400">
                                Joined {new Date(user.created_at).toLocaleDateString()}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }`}>
                                  {user.is_active ? 'Active' : 'Inactive'}
                                </span>
                                {user.is_staff && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                    Staff
                                  </span>
                                )}
                                {user.is_verified && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    Verified
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div>
                              <div>Memes: {user.total_memes_created}</div>
                              <div>Likes: {user.total_likes_received}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleUserStatusUpdate(user.user_id, { is_active: !user.is_active })}
                                className={`text-sm px-2 py-1 rounded ${
                                  user.is_active 
                                    ? 'text-red-600 hover:text-red-900' 
                                    : 'text-green-600 hover:text-green-900'
                                }`}
                              >
                                {user.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                onClick={() => handleUserStatusUpdate(user.user_id, { is_verified: !user.is_verified })}
                                className={`text-sm px-2 py-1 rounded ${
                                  user.is_verified 
                                    ? 'text-yellow-600 hover:text-yellow-900' 
                                    : 'text-blue-600 hover:text-blue-900'
                                }`}
                              >
                                {user.is_verified ? 'Unverify' : 'Verify'}
                              </button>
                              <button
                                onClick={() => setDeleteConfirm({ type: 'user', id: user.user_id, name: user.username })}
                                className={`text-red-600 hover:text-red-900 ${
                                  user.is_staff ? 'opacity-50 cursor-not-allowed' : 'hover:text-red-900'
                                }`}
                                disabled={user.is_staff}
                                title={user.is_staff ? "Cannot deactivate staff users" : "Deactivate user"}
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Memes Tab */}
          {activeTab === 'memes' && (
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Meme Management</h2>
              </div>
              
              {loadingMemes ? (
                <div className="flex justify-center items-center py-12">
                  <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Meme
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Stats
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {memes.map((meme) => (
                        <tr key={meme.meme_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              {meme.image_url && (
                                <Image
                                  src={meme.image_url}
                                  alt={meme.title}
                                  width={48}
                                  height={48}
                                  className="w-12 h-12 rounded object-cover mr-4"
                                />
                              )}
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {meme.title}
                                </div>
                                <div className="text-sm text-gray-500">
                                  by {meme.created_by_username || 'Unknown'}
                                </div>
                                <div className="text-xs text-gray-400">
                                  {new Date(meme.created_at).toLocaleDateString()}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  meme.is_approved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {meme.is_approved ? 'Approved' : 'Pending'}
                                </span>
                                {meme.is_featured && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                    Featured
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div>
                              <div>Likes: {meme.like_count}</div>
                              <div>Views: {meme.view_count}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleMemeApproval(meme.meme_id, !meme.is_approved)}
                                className={`text-sm px-2 py-1 rounded ${
                                  meme.is_approved 
                                    ? 'text-yellow-600 hover:text-yellow-900' 
                                    : 'text-green-600 hover:text-green-900'
                                }`}
                              >
                                {meme.is_approved ? 'Unapprove' : 'Approve'}
                              </button>
                              <button
                                onClick={() => handleMemeFeature(meme.meme_id, !meme.is_featured)}
                                className={`text-sm px-2 py-1 rounded ${
                                  meme.is_featured 
                                    ? 'text-gray-600 hover:text-gray-900' 
                                    : 'text-purple-600 hover:text-purple-900'
                                }`}
                              >
                                {meme.is_featured ? 'Unfeature' : 'Feature'}
                              </button>
                              <button
                                onClick={() => setDeleteConfirm({ type: 'meme', id: meme.meme_id, name: meme.title })}
                                className="text-red-600 hover:text-red-900"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Submissions Tab */}
          {activeTab === 'submissions' && (
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">GitHub Repository Submissions</h2>
              </div>
              
              {loadingSubmissions ? (
                <div className="flex justify-center items-center py-12">
                  <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : submissions.length === 0 ? (
                <div className="text-center py-12">
                  <ShieldCheckIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No submissions found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Repository
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Description
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Submitted
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {submissions.map((submission) => (
                        <tr key={submission.submission_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {submission.repository_owner}/{submission.repository_name}
                              </div>
                              <div className="text-sm text-gray-500">
                                <a 
                                  href={submission.repository_url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-indigo-600 hover:text-indigo-900"
                                >
                                  View Repository
                                </a>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-900 max-w-xs truncate">
                              {submission.description}
                            </div>
                            {submission.contact_email && (
                              <div className="text-sm text-gray-500">
                                Contact: {submission.contact_email}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(submission.status)}`}>
                              {getStatusIcon(submission.status)}
                              <span className="ml-1">{submission.status}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(submission.submitted_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex space-x-2">
                              {submission.status === 'PENDING' && (
                                <>
                                  <button
                                    onClick={() => handleSubmissionStatusUpdate(submission.submission_id, 'APPROVED')}
                                    className="text-green-600 hover:text-green-900"
                                  >
                                    <CheckCircleIcon className="w-5 h-5" />
                                  </button>
                                  <button
                                    onClick={() => handleSubmissionStatusUpdate(submission.submission_id, 'REJECTED')}
                                    className="text-red-600 hover:text-red-900"
                                  >
                                    <XCircleIcon className="w-5 h-5" />
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => window.open(submission.repository_url, '_blank')}
                                className="text-indigo-600 hover:text-indigo-900"
                              >
                                <EyeIcon className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirm({ type: 'submission', id: submission.submission_id, name: `${submission.repository_owner}/${submission.repository_name}` })}
                                className="text-red-600 hover:text-red-900"
                              >
                                <TrashIcon className="w-5 h-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mt-4">
                {deleteConfirm.type === 'user' ? 'Confirm Deactivate' : 'Confirm Delete'}
              </h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  {deleteConfirm.type === 'user' 
                    ? 'Are you sure you want to deactivate this user? They will no longer be able to access the platform.'
                    : deleteConfirm.type === 'meme'
                    ? 'Are you sure you want to delete this meme?'
                    : 'Are you sure you want to delete this submission?'
                  }
                </p>
                <p className="text-sm font-medium text-gray-900 mt-2">
                  {deleteConfirm.name}
                </p>
              </div>
              <div className="flex justify-center space-x-4 mt-4">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (deleteConfirm.type === 'user') {
                      handleUserDelete(deleteConfirm.id);
                    } else if (deleteConfirm.type === 'meme') {
                      handleMemeDelete(deleteConfirm.id);
                    } else if (deleteConfirm.type === 'submission') {
                      handleSubmissionDelete(deleteConfirm.id);
                    }
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  {deleteConfirm.type === 'user' ? 'Deactivate' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <Footer />
    </div>
  );
}
