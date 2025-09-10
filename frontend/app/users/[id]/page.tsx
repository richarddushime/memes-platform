'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { User, Meme } from '@/app/lib/api';
import { apiClient } from '@/app/lib/api';
import UserProfile from '@/app/ui/users/user-profile';
import MemeGrid from '@/app/ui/memes/meme-grid';
import LoadingSpinner from '@/app/ui/common/loading-spinner';

export default function UserDetailPage() {
  const params = useParams();
  const userId = params.id as string;
  
  const [user, setUser] = useState<User | null>(null);
  const [userMemes, setUserMemes] = useState<Meme[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMemes, setIsLoadingMemes] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (userId) {
      loadUserData();
    }
  }, [userId]);

  const loadUserData = async () => {
    setIsLoading(true);
    setError('');

    try {
      // Load public user profile
      const userData = await apiClient.getUserProfile(userId);
      setUser(userData);
      
      // Load user's public memes
      // For now, we'll load all memes and filter client-side
      // In a real implementation, you'd have a specific endpoint for user's public memes
      const memesResponse = await apiClient.getMemes({ limit: 50 });
      const userMemes = memesResponse.results.filter(meme => 
        meme.created_by?.user_id === userId
      );
      setUserMemes(userMemes);
    } catch (error: any) {
      console.error('Error loading user data:', error);
      setError(error.message || 'Failed to load user data');
    } finally {
      setIsLoading(false);
      setIsLoadingMemes(false);
    }
  };

  if (isLoading) {
    return (

        <main className="flex-1 flex items-center justify-center">
          <LoadingSpinner size="large" />
        </main>

    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md mx-auto px-4">
            <div className="mb-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">User Not Found</h1>
              <p className="text-gray-600">
                {error ? 
                  (error.includes('Network error') ? 
                    'Unable to load the user profile. Please check your internet connection and try again.' :
                    error.includes('HTTP error') ?
                    'This user profile might be private or the user doesn\'t exist.' :
                    error) :
                  'This user profile might be private, the user doesn\'t exist, or the profile has been deactivated.'
                }
              </p>
            </div>
            <div className="space-y-3">
              <Link 
                href="/users" 
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
              >
                Browse All Users
              </Link>
              <div>
                <Link 
                  href="/memes" 
                  className="text-indigo-600 hover:text-indigo-700 text-sm"
                >
                  Or explore memes instead →
                </Link>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
 
      <main className="flex-1 container mx-auto px-4 py-8">
        {/* User Profile */}
        <div className="mb-12">
          <UserProfile userId={userId} isEditable={false} />
        </div>

        {/* User's Memes */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            {user.username}'s Memes
          </h2>
          
          <MemeGrid
            memes={userMemes}
            isLoading={isLoadingMemes}
            emptyMessage={`${user.username} hasn't created any public memes yet.`}
          />
        </div>
      </main>

  );
}