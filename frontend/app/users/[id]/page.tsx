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

        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">User Not Found</h1>
            <p className="text-gray-600">{error || 'The requested user could not be found.'}</p>
          </div>
        </main>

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