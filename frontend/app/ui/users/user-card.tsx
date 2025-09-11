'use client';

import Link from 'next/link';
import Image from 'next/image';
import { User } from '@/app/lib/api';
import { UserIcon } from '@heroicons/react/24/outline';
import { formatLargeNumber } from '@/app/lib/utils';

interface UserCardProps {
  user: User;
  showStats?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export default function UserCard({ user, showStats = true, size = 'medium' }: UserCardProps) {
  // Handle case where user is undefined
  if (!user) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
            <UserIcon className="w-6 h-6 text-gray-500" />
          </div>
          <div className="flex-1">
            <p className="text-gray-500 text-sm">User not available</p>
          </div>
        </div>
      </div>
    );
  }
  const sizeClasses = {
    small: {
      container: 'p-3',
      image: 'w-10 h-10',
      name: 'text-sm',
      username: 'text-xs',
      stats: 'text-xs',
    },
    medium: {
      container: 'p-4',
      image: 'w-12 h-12',
      name: 'text-base',
      username: 'text-sm',
      stats: 'text-sm',
    },
    large: {
      container: 'p-6',
      image: 'w-16 h-16',
      name: 'text-lg',
      username: 'text-base',
      stats: 'text-base',
    },
  };

  const classes = sizeClasses[size];

  return (
    <Link href={`/users/${user.user_id}`}>
      <div className={`bg-white rounded-lg border border-gray-200 hover:shadow-md transition-shadow cursor-pointer ${classes.container}`}>
        <div className="flex items-center space-x-3">
          {/* Profile Image */}
          {user.profile_image_url ? (
            <Image
              src={user.profile_image_url}
              alt={user.username}
              width={64}
              height={64}
              className={`${classes.image} rounded-full object-cover`}
            />
          ) : (
            <div className={`${classes.image} bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold`}>
              <span className={`${size === 'small' ? 'text-sm' : size === 'medium' ? 'text-base' : 'text-lg'}`}>
                {user.username.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {/* User Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-1">
              <h3 className={`font-semibold text-gray-900 truncate ${classes.name}`}>
                {user.username}
              </h3>
              {user.is_verified && (
                <span className="text-blue-500 flex-shrink-0" title="Verified user">✓</span>
              )}
            </div>
            
            <p className={`text-gray-600 truncate ${classes.username}`}>
              @{user.username}
            </p>

            {user.bio && size !== 'small' && (
              <p className={`text-gray-500 mt-1 line-clamp-2 ${classes.stats}`}>
                {user.bio}
              </p>
            )}

            {showStats && (
              <div className={`flex items-center space-x-4 mt-2 ${classes.stats}`}>
                <div className="text-gray-600">
                  <span className="font-medium">{formatLargeNumber(user.total_memes_created)}</span>
                  <span className="text-gray-500 ml-1">memes</span>
                </div>
                <div className="text-gray-600">
                  <span className="font-medium">{formatLargeNumber(user.total_likes_received)}</span>
                  <span className="text-gray-500 ml-1">likes</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}