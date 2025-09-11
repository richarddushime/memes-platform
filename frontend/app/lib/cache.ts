// Cache utility for GitHub API responses
interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

// Security warning for token usage
const checkTokenSecurity = () => {
  const token = process.env.NEXT_PUBLIC_GITHUB_TOKEN;
  if (token && token.includes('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')) {
    console.warn('⚠️ SECURITY WARNING: Using hardcoded token from documentation. Please use environment-specific tokens!');
  }
};

interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: number;
}

class GitHubCache {
  private static instance: GitHubCache;
  private readonly CACHE_PREFIX = 'github_cache_';
  private readonly RATE_LIMIT_KEY = 'github_rate_limit';
  private readonly DEFAULT_TTL = 60 * 60 * 1000; // 1 hour in milliseconds

  static getInstance(): GitHubCache {
    if (!GitHubCache.instance) {
      GitHubCache.instance = new GitHubCache();
      checkTokenSecurity(); // Check for security issues on initialization
    }
    return GitHubCache.instance;
  }

  private getCacheKey(url: string): string {
    return `${this.CACHE_PREFIX}${btoa(url)}`;
  }

  private isExpired(item: CacheItem<any>): boolean {
    return Date.now() > item.expiresAt;
  }

  // Store data in cache
  set<T>(url: string, data: T, ttl: number = this.DEFAULT_TTL): void {
    try {
      const cacheKey = this.getCacheKey(url);
      const cacheItem: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        expiresAt: Date.now() + ttl,
      };
      
      localStorage.setItem(cacheKey, JSON.stringify(cacheItem));
    } catch (error) {
      console.warn('Failed to cache data:', error);
    }
  }

  // Retrieve data from cache
  get<T>(url: string): T | null {
    try {
      const cacheKey = this.getCacheKey(url);
      const cached = localStorage.getItem(cacheKey);
      
      if (!cached) return null;
      
      const cacheItem: CacheItem<T> = JSON.parse(cached);
      
      if (this.isExpired(cacheItem)) {
        this.delete(url);
        return null;
      }
      
      return cacheItem.data;
    } catch (error) {
      console.warn('Failed to retrieve cached data:', error);
      return null;
    }
  }

  // Delete specific cache entry
  delete(url: string): void {
    try {
      const cacheKey = this.getCacheKey(url);
      localStorage.removeItem(cacheKey);
    } catch (error) {
      console.warn('Failed to delete cached data:', error);
    }
  }

  // Clear all GitHub cache entries
  clear(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.CACHE_PREFIX)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.warn('Failed to clear cache:', error);
    }
  }

  // Store rate limit information
  setRateLimit(rateLimit: RateLimitInfo): void {
    try {
      localStorage.setItem(this.RATE_LIMIT_KEY, JSON.stringify({
        ...rateLimit,
        timestamp: Date.now(),
      }));
    } catch (error) {
      console.warn('Failed to cache rate limit info:', error);
    }
  }

  // Get rate limit information
  getRateLimit(): RateLimitInfo | null {
    try {
      const cached = localStorage.getItem(this.RATE_LIMIT_KEY);
      if (!cached) return null;
      
      const rateLimit = JSON.parse(cached);
      return rateLimit;
    } catch (error) {
      console.warn('Failed to retrieve rate limit info:', error);
      return null;
    }
  }

  // Check if we should make a request based on rate limits
  shouldMakeRequest(): boolean {
    const rateLimit = this.getRateLimit();
    if (!rateLimit) return true;
    
    // If we have remaining requests, allow the request
    if (rateLimit.remaining > 0) return true;
    
    // Check if the rate limit has reset
    const now = Date.now() / 1000; // Convert to seconds
    return now >= rateLimit.reset;
  }

  // Get cache statistics
  getStats(): { totalEntries: number; totalSize: number } {
    try {
      const keys = Object.keys(localStorage);
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      
      let totalSize = 0;
      cacheKeys.forEach(key => {
        const value = localStorage.getItem(key);
        if (value) {
          totalSize += value.length;
        }
      });
      
      return {
        totalEntries: cacheKeys.length,
        totalSize: totalSize,
      };
    } catch (error) {
      console.warn('Failed to get cache stats:', error);
      return { totalEntries: 0, totalSize: 0 };
    }
  }
}

export const githubCache = GitHubCache.getInstance();

// Utility function to create a cache-aware fetch
export async function cachedFetch<T>(
  url: string,
  options: RequestInit = {},
  ttl: number = 60 * 60 * 1000 // 1 hour default
): Promise<T> {
  const cache = githubCache;
  
  // Check cache first
  const cachedData = cache.get<T>(url);
  if (cachedData) {
    console.log('Cache hit for:', url);
    return cachedData;
  }
  
  // Check rate limits
  if (!cache.shouldMakeRequest()) {
    const rateLimit = cache.getRateLimit();
    if (rateLimit) {
      const resetTime = new Date(rateLimit.reset * 1000);
      throw new Error(`Rate limit exceeded. Try again after ${resetTime.toLocaleTimeString()}`);
    }
  }
  
  console.log('Cache miss, fetching:', url);
  
  try {
    const response = await fetch(url, options);
    
    // Store rate limit information
    const limit = response.headers.get('X-RateLimit-Limit');
    const remaining = response.headers.get('X-RateLimit-Remaining');
    const reset = response.headers.get('X-RateLimit-Reset');
    
    if (limit && remaining && reset) {
      cache.setRateLimit({
        limit: parseInt(limit),
        remaining: parseInt(remaining),
        reset: parseInt(reset),
      });
    }
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    // Cache the response
    cache.set(url, data, ttl);
    
    return data;
  } catch (error) {
    console.error('Fetch error:', error);
    throw error;
  }
}

export default githubCache;
