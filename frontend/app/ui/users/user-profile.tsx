'use client';

import { useState, useEffect } from 'react';
import { User } from '@/app/lib/api';
import { useAuth } from '@/app/lib/auth-provider';
import { apiClient } from '@/app/lib/api';
import { 
  UserIcon, 
  PencilIcon, 
  CheckIcon,
  XMarkIcon,
  CameraIcon,
} from '@heroicons/react/24/outline';
import { formatDate, formatLargeNumber } from '@/app/lib/utils';
import LoadingSpinner from '../common/loading-spinner';

interface UserProfileProps {
  userId?: string; // If not provided, shows current user's profile
  isEditable?: boolean;
}

export default function UserProfile({ userId, isEditable = false }: UserProfileProps) {
  const { user: currentUser, refreshUser } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState('');
  
  const [editData, setEditData] = useState({
    first_name: '',
    last_name: '',
    bio: '',
  });

  // Determine if this is the current user's profile
  const isOwnProfile = !userId || (currentUser && userId === currentUser.user_id);
  const canEdit = isEditable && isOwnProfile;

  useEffect(() => {
    loadUserProfile();
  }, [userId]);

  const loadUserProfile = async () => {
    setIsLoading(true);
    try {
      let userData: User;
      
      if (!userId || isOwnProfile) {
        // Load current user's profile
        userData = await apiClient.getCurrentUser();
      } else {
        // Load specific user's profile (this would need to be implemented in the API)
        userData = await apiClient.getCurrentUser(); // Fallback for now
      }
      
      setUser(userData);
      setEditData({
        first_name: userData.first_name || '',
        last_name: userData.last_name || '',
        bio: userData.bio || '',
      });
    } catch (error) {
      console.error('Failed to load user profile:', error);
      setError('Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditToggle = () => {
    if (isEditing) {
      // Cancel editing
      setIsEditing(false);
      if (user) {
        setEditData({
          first_name: user.first_name || '',
          last_name: user.last_name || '',
          bio: user.bio || '',
        });
      }
    } else {
      setIsEditing(true);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    setError('');

    try {
      const updatedUser = await apiClient.updateProfile(editData);
      setUser(updatedUser);
      setIsEditing(false);
      await refreshUser(); // Update the global user state
    } catch (error: any) {
      setError(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditData(prev => ({ ...prev, [name]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">{error || 'User not found'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md overflow-hidden">
      {/* Profile Header */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-8">
        <div className="flex items-center space-x-6">
          {/* Profile Image */}
          <div className="relative">
            {user.profile_image ? (
              <img
                src={user.profile_image}
                alt={user.username}
                className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center border-4 border-white shadow-lg">
                <UserIcon className="w-12 h-12 text-gray-400" />
              </div>
            )}
            
            {canEdit && (
              <button className="absolute bottom-0 right-0 bg-indigo-600 text-white p-2 rounded-full hover:bg-indigo-700 transition-colors">
                <CameraIcon className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* User Info */}
          <div className="flex-1 text-white">
            <div className="flex items-center justify-between">
              <div>
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="flex space-x-2">
                      <input
                        name="first_name"
                        value={editData.first_name}
                        onChange={handleInputChange}
                        placeholder="First name"
                        className="px-3 py-1 text-gray-900 rounded-md text-lg font-semibold"
                      />
                      <input
                        name="last_name"
                        value={editData.last_name}
                        onChange={handleInputChange}
                        placeholder="Last name"
                        className="px-3 py-1 text-gray-900 rounded-md text-lg font-semibold"
                      />
                    </div>
                  </div>
                ) : (
                  <h1 className="text-2xl font-bold">
                    {user.get_full_name?.() || `${user.first_name} ${user.last_name}`.trim() || user.username}
                  </h1>
                )}
                
                <div className="flex items-center space-x-2 mt-1">
                  <p className="text-indigo-100">@{user.username}</p>
                  {user.is_verified && (
                    <span className="text-blue-300" title="Verified user">✓</span>
                  )}
                </div>
              </div>

              {canEdit && (
                <div className="flex items-center space-x-2">
                  {isEditing ? (
                    <>
                      <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="bg-green-600 text-white p-2 rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
                      >
                        {isSaving ? (
                          <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        ) : (
                          <CheckIcon className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={handleEditToggle}
                        className="bg-gray-600 text-white p-2 rounded-md hover:bg-gray-700 transition-colors"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={handleEditToggle}
                      className="bg-white/20 text-white p-2 rounded-md hover:bg-white/30 transition-colors"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Bio */}
            <div className="mt-4">
              {isEditing ? (
                <textarea
                  name="bio"
                  value={editData.bio}
                  onChange={handleInputChange}
                  placeholder="Tell us about yourself..."
                  rows={3}
                  className="w-full px-3 py-2 text-gray-900 rounded-md resize-none"
                />
              ) : (
                <p className="text-indigo-100">
                  {user.bio || 'No bio available'}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Profile Stats */}
      <div className="px-6 py-6">
        <div className="grid grid-cols-3 gap-6 text-center">
          <div>
            <div className="text-2xl font-bold text-gray-900">
              {formatLargeNumber(user.total_memes_created)}
            </div>
            <div className="text-sm text-gray-500">Memes Created</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              {formatLargeNumber(user.total_likes_received)}
            </div>
            <div className="text-sm text-gray-500">Likes Received</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              {formatDate(user.created_at)}
            </div>
            <div className="text-sm text-gray-500">Member Since</div>
          </div>
        </div>
      </div>
    </div>
  );
}