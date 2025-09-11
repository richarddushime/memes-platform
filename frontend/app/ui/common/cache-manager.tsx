'use client';

import { useState, useEffect } from 'react';
import { githubCache } from '@/app/lib/cache';
import { TrashIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

interface CacheStats {
  totalEntries: number;
  totalSize: number;
}

interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: number;
  timestamp?: number;
}

export default function CacheManager() {
  const [stats, setStats] = useState<CacheStats>({ totalEntries: 0, totalSize: 0 });
  const [rateLimit, setRateLimit] = useState<RateLimitInfo | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    updateStats();
    updateRateLimit();
    
    // Update stats every 30 seconds
    const interval = setInterval(() => {
      updateStats();
      updateRateLimit();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const updateStats = () => {
    const cacheStats = githubCache.getStats();
    setStats(cacheStats);
  };

  const updateRateLimit = () => {
    const rateLimitInfo = githubCache.getRateLimit();
    setRateLimit(rateLimitInfo);
  };

  const clearCache = () => {
    githubCache.clear();
    updateStats();
    updateRateLimit();
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTime = (timestamp: number): string => {
    return new Date(timestamp * 1000).toLocaleTimeString();
  };

  const getRateLimitStatus = () => {
    if (!rateLimit) return 'Unknown';
    
    const percentage = (rateLimit.remaining / rateLimit.limit) * 100;
    if (percentage > 50) return 'Good';
    if (percentage > 20) return 'Warning';
    return 'Critical';
  };

  const getRateLimitColor = () => {
    const status = getRateLimitStatus();
    switch (status) {
      case 'Good': return 'text-green-600';
      case 'Warning': return 'text-yellow-600';
      case 'Critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  if (!isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="fixed bottom-4 right-4 bg-white border border-gray-300 rounded-lg px-3 py-2 shadow-lg hover:shadow-xl transition-shadow z-50"
        title="Cache Manager"
      >
        <InformationCircleIcon className="w-5 h-5 text-gray-600" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white border border-gray-300 rounded-lg shadow-xl z-50 w-80">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-gray-900">Cache Manager</h3>
          <button
            onClick={() => setIsExpanded(false)}
            className="text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>

        {/* Cache Statistics */}
        <div className="space-y-2 mb-4">
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">Cached Entries:</span>
            <span className="font-medium">{stats.totalEntries}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">Cache Size:</span>
            <span className="font-medium">{formatBytes(stats.totalSize)}</span>
          </div>
        </div>

        {/* Rate Limit Information */}
        {rateLimit && (
          <div className="space-y-2 mb-4 p-2 bg-gray-50 rounded">
            <div className="flex justify-between text-xs">
              <span className="text-gray-600">Rate Limit:</span>
              <span className={`font-medium ${getRateLimitColor()}`}>
                {getRateLimitStatus()}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-600">Remaining:</span>
              <span className="font-medium">
                {rateLimit.remaining} / {rateLimit.limit}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-600">Resets:</span>
              <span className="font-medium">
                {formatTime(rateLimit.reset)}
              </span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex space-x-2">
          <button
            onClick={updateStats}
            className="flex-1 bg-gray-100 text-gray-700 px-3 py-1.5 rounded text-xs font-medium hover:bg-gray-200 transition-colors"
          >
            Refresh
          </button>
          <button
            onClick={clearCache}
            className="flex-1 bg-red-100 text-red-700 px-3 py-1.5 rounded text-xs font-medium hover:bg-red-200 transition-colors flex items-center justify-center space-x-1"
          >
            <TrashIcon className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>

        {/* Info */}
        <div className="mt-3 text-xs text-gray-500">
          <p>Cache reduces API calls and improves loading speed. Data is cached for 1 hour.</p>
        </div>
      </div>
    </div>
  );
}
