// API client configuration and utilities
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 
  (process.env.NODE_ENV === 'production' 
    ? 'https://laugh-it-out-memes.up.railway.app/api' 
    : 'http://localhost:8000/api');

// GitHub API configuration
const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_REPO_OWNER = 'richarddushime';
const GITHUB_REPO_NAME = 'TheBigMemesStore';

// Import caching utilities
import { cachedFetch, githubCache } from './cache';

// Types for API responses
export interface TextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily?: string;
  fontWeight?: string;
  textAlign?: 'left' | 'center' | 'right';
}

export interface MemeData {
  meme_id: string;
  title: string;
  description?: string;
  image_url: string;
  like_count: number;
  is_liked_by_user?: boolean;
}

export interface User {
  user_id: string;
  username: string;
  email: string;
  bio?: string;
  profile_image_url?: string;
  is_verified: boolean;
  total_memes_created: number;
  total_likes_received: number;
  total_views_received: number;
  meme_count: number;
  created_at: string;
  last_login?: string;
  is_admin: boolean;
}

export interface AdminUser {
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

export interface Meme {
  meme_id: string;
  title: string;
  description?: string;
  image_url: string;
  text_overlays?: TextOverlay[];
  template?: Template;
  created_by?: User;
  created_by_username?: string;
  created_by_profile_image?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'PRIVATE' | 'ARCHIVED' | 'FLAGGED';
  like_count: number;
  share_count?: number;
  view_count?: number;
  views?: number;
  shares?: number;
  downloads?: number;
  tags?: string[];
  category?: string;
  is_featured: boolean;
  is_trending: boolean;
  is_approved?: boolean;
  is_liked_by_user: boolean;
  created_at: string;
  updated_at?: string;
  published_at?: string;
}

export interface AdminMeme {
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

export interface Template {
  template_id: string;
  name: string;
  description: string;
  image_url: string;
  category: string;
  tags: string[];
  is_active: boolean;
  created_at: string;
}

// GitHub Repository Meme interface
export interface GitHubMeme {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string;
  type: string;
  content?: string;
  encoding?: string;
  repository_owner?: string;
  repository_name?: string;
  repository_url?: string;
}

// Mixed Meme interface for combining local and GitHub memes
export interface MixedMeme {
  id: string;
  title: string;
  image_url: string;
  source: 'local' | 'github';
  originalMeme?: Meme;
  githubMeme?: GitHubMeme;
  like_count: number;
  is_liked_by_user: boolean;
  created_at: string;
  created_by_username?: string;
  created_by_profile_image?: string;
}

export interface MemeCollection {
  collection_id: string;
  name: string;
  description: string;
  created_by: User;
  is_public: boolean;
  memes_count: number;
  created_at: string;
  updated_at: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  profile_image?: File;
}

// API Error type
export interface ApiError {
  message: string;
  status: number;
  details?: string | Record<string, unknown>;
}

export interface GitHubSubmission {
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

// API Client class
class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
    // Try to get token from localStorage first, then sessionStorage
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
    }
  }

  // Set authentication token
  setToken(token: string, rememberMe: boolean = true) {
    this.accessToken = token;
    if (typeof window !== 'undefined') {
      if (rememberMe) {
        localStorage.setItem('access_token', token);
      } else {
        sessionStorage.setItem('access_token', token);
      }
    }
  }

  // Clear authentication token
  clearToken() {
    this.accessToken = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      sessionStorage.removeItem('access_token');
      sessionStorage.removeItem('refresh_token');
    }
  }

  // Get authentication headers
  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    return headers;
  }

  // Generic API request method
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const config: RequestInit = {
      headers: this.getHeaders(),
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        console.error('API Error:', {
          status: response.status,
          statusText: response.statusText,
          url,
          errorData: Object.keys(errorData).length > 0 ? errorData : 'No error details'
        });
        
        // Provide more specific error messages based on status codes
        let errorMessage = errorData.message || errorData.detail;
        
        if (!errorMessage) {
          switch (response.status) {
            case 400:
              errorMessage = 'Invalid request. Please check your input and try again.';
              break;
            case 401:
              errorMessage = 'Authentication required. Please log in to continue.';
              break;
            case 403:
              errorMessage = 'Access denied. You don\'t have permission to perform this action.';
              break;
            case 404:
              errorMessage = 'The requested resource was not found.';
              break;
            case 409:
              errorMessage = 'This resource already exists or conflicts with existing data.';
              break;
            case 422:
              errorMessage = 'Invalid data provided. Please check your input and try again.';
              break;
            case 429:
              errorMessage = 'Too many requests. Please wait a moment and try again.';
              break;
            case 500:
              errorMessage = 'Server error. Please try again later.';
              break;
            case 502:
            case 503:
            case 504:
              errorMessage = 'Service temporarily unavailable. Please try again later.';
              break;
            default:
              errorMessage = `Request failed with status ${response.status}. Please try again.`;
          }
        }
        
        throw new Error(errorMessage);
      }

      return await response.json();
    } catch (error) {
      // Provide more specific error messages
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error(`Network error: Unable to connect to ${this.baseUrl}. Please check your internet connection and try again.`);
      }
      
      throw error;
    }
  }

  // Authentication methods
  async login(credentials: LoginCredentials, rememberMe: boolean = true): Promise<{ message: string; user: User; tokens: AuthTokens }> {
    const response = await this.request<{ message: string; user: User; tokens: AuthTokens }>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    this.setToken(response.tokens.access, rememberMe);
    if (typeof window !== 'undefined') {
      if (rememberMe) {
        localStorage.setItem('refresh_token', response.tokens.refresh);
      } else {
        sessionStorage.setItem('refresh_token', response.tokens.refresh);
      }
    }
    
    return response;
  }

  async register(userData: RegisterData): Promise<{ message: string; user: User; tokens: AuthTokens }> {
    return this.request<{ message: string; user: User; tokens: AuthTokens }>('/auth/register/', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async refreshToken(): Promise<AuthTokens> {
    const refreshToken = typeof window !== 'undefined' 
      ? localStorage.getItem('refresh_token') 
      : null;
    
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await this.request<AuthTokens>('/auth/refresh/', {
      method: 'POST',
      body: JSON.stringify({ refresh: refreshToken }),
    });
    
    this.setToken(response.access);
    return response;
  }

  async logout(): Promise<void> {
    await this.request('/auth/logout/', {
      method: 'POST',
    });
    this.clearToken();
  }

  // User methods
  async getCurrentUser(): Promise<User> {
    return this.request<User>('/profile/me/');
  }

  async updateProfile(profileData: Partial<User>): Promise<User> {
    return this.request<User>('/profile/update/', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  async getUserStats(userId: string): Promise<any> {
    return this.request(`/users/${userId}/stats/`);
  }

  async getUsers(params?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ results: User[]; count: number; next?: string; previous?: string }> {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.append('search', params.search);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());

    const queryString = searchParams.toString();
    const endpoint = `/users/${queryString ? `?${queryString}` : ''}`;
    
    return this.request<{ results: User[]; count: number; next?: string; previous?: string }>(endpoint);
  }

  async getUserProfile(userId: string): Promise<User> {
    return this.request<User>(`/users/${userId}/`);
  }

  // Meme methods
  async getMemes(params?: {
    category?: string;
    tag?: string;
    page?: number;
    limit?: number;
  }): Promise<{ results: Meme[]; count: number; next?: string; previous?: string }> {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.append('category', params.category);
    if (params?.tag) searchParams.append('tag', params.tag);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());

    const queryString = searchParams.toString();
    const endpoint = `/memes/${queryString ? `?${queryString}` : ''}`;
    
    return this.request<{ results: Meme[]; count: number; next?: string; previous?: string }>(endpoint);
  }

  async getMeme(memeId: string): Promise<Meme> {
    return this.request<Meme>(`/memes/${memeId}/`);
  }

  async createMeme(memeData: FormData): Promise<Meme> {
    if (!this.accessToken) {
      throw new Error('Authentication required. Please log in to create memes.');
    }

    const response = await fetch(`${this.baseUrl}/memes/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
      },
      body: memeData,
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.detail || errorMessage;
      } catch {
        // If we can't parse the error response, use the default message
      }
      throw new Error(errorMessage);
    }

    return await response.json();
  }

  async updateMeme(memeId: string, memeData: Partial<Meme>): Promise<Meme> {
    return this.request<Meme>(`/memes/${memeId}/`, {
      method: 'PATCH',
      body: JSON.stringify(memeData),
    });
  }

  async deleteMeme(memeId: string): Promise<void> {
    await this.request(`/memes/${memeId}/`, {
      method: 'DELETE',
    });
  }

  async likeMeme(memeId: string): Promise<void> {
    // Use anonymous like endpoint (no authentication required)
    await this.request(`/memes/${memeId}/like-anonymous/`, {
      method: 'POST',
    });
  }

  async unlikeMeme(memeId: string): Promise<void> {
    // Use anonymous unlike endpoint (no authentication required)
    await this.request(`/memes/${memeId}/unlike-anonymous/`, {
      method: 'POST',
    });
  }

  async shareMeme(memeId: string): Promise<void> {
    await this.request(`/memes/${memeId}/share/`, {
      method: 'POST',
    });
  }

  async recordView(memeId: string): Promise<void> {
    await this.request(`/memes/${memeId}/view/`, {
      method: 'POST',
    });
  }

  async getTrendingMemes(): Promise<Meme[]> {
    const response = await this.request<Array<{ meme: Meme; trend_score: number; growth_rate: number; time_period: string }>>('/trending/');
    return response.map(item => item.meme);
  }

  async getTrendingMemesWithGitHub(): Promise<any[]> {
    return this.request('/trending-with-github/');
  }

  async getPopularMemes(): Promise<Meme[]> {
    return this.request<Meme[]>('/popular/');
  }

  async getPopularMemesWithGitHub(): Promise<any[]> {
    return this.request('/popular-with-github/');
  }

  async getLikedMemesWithGitHub(): Promise<any[]> {
    return this.request('/liked-memes-with-github/');
  }

  async getUserMemes(): Promise<Meme[]> {
    return this.request<Meme[]>('/my-memes/');
  }

  async getLikedMemes(): Promise<Meme[]> {
    return this.request<Meme[]>('/liked-memes/');
  }

  // Collection methods
  async getCollections(): Promise<{ results: MemeCollection[]; count: number; next?: string; previous?: string }> {
    return this.request<{ results: MemeCollection[]; count: number; next?: string; previous?: string }>('/collections/');
  }

  async createCollection(collectionData: Partial<MemeCollection>): Promise<MemeCollection> {
    return this.request<MemeCollection>('/collections/', {
      method: 'POST',
      body: JSON.stringify(collectionData),
    });
  }

  async getCollection(collectionId: string): Promise<MemeCollection> {
    return this.request<MemeCollection>(`/collections/${collectionId}/`);
  }

  async updateCollection(collectionId: string, collectionData: Partial<MemeCollection>): Promise<MemeCollection> {
    return this.request<MemeCollection>(`/collections/${collectionId}/`, {
      method: 'PUT',
      body: JSON.stringify(collectionData),
    });
  }

  async deleteCollection(collectionId: string): Promise<void> {
    await this.request(`/collections/${collectionId}/`, {
      method: 'DELETE',
    });
  }

  async getCollectionMemes(collectionId: string): Promise<Meme[]> {
    return this.request<Meme[]>(`/collections/${collectionId}/memes/`);
  }

  async addMemeToCollection(collectionId: string, memeId: string): Promise<void> {
    await this.request(`/collections/${collectionId}/memes/${memeId}/add/`, {
      method: 'POST',
    });
  }

  async removeMemeFromCollection(collectionId: string, memeId: string): Promise<void> {
    await this.request(`/collections/${collectionId}/memes/${memeId}/remove/`, {
      method: 'DELETE',
    });
  }

  // Template methods
  async getTemplates(): Promise<{ results: Template[]; count: number; next?: string; previous?: string }> {
    return this.request<{ results: Template[]; count: number; next?: string; previous?: string }>('/templates/');
  }

  async getTemplate(templateId: string): Promise<Template> {
    return this.request<Template>(`/templates/${templateId}/`);
  }

  async createTemplate(templateData: FormData): Promise<Template> {
    const response = await fetch(`${this.baseUrl}/templates/`, {
      method: 'POST',
      headers: {
        'Authorization': this.accessToken ? `Bearer ${this.accessToken}` : '',
      },
      body: templateData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  }

  async getFeaturedTemplates(): Promise<Template[]> {
    return this.request<Template[]>('/templates/featured/');
  }

  async getPopularTemplates(): Promise<Template[]> {
    return this.request<Template[]>('/templates/popular/');
  }

  async useTemplate(templateId: string): Promise<Template> {
    return this.request<Template>(`/templates/${templateId}/use/`, {
      method: 'POST',
    });
  }

  // Search methods
  async searchMemes(query: string): Promise<Meme[]> {
    return this.request<Meme[]>(`/search/memes/?q=${encodeURIComponent(query)}`);
  }

  async searchUnified(query: string): Promise<any[]> {
    return this.request<any[]>(`/search/unified/?q=${encodeURIComponent(query)}`);
  }

  async searchTemplates(query: string): Promise<Template[]> {
    return this.request<Template[]>(`/search/templates/?q=${encodeURIComponent(query)}`);
  }

  async searchUsers(query: string): Promise<User[]> {
    return this.request<User[]>(`/search/users/?q=${encodeURIComponent(query)}`);
  }

  // GitHub Repository methods
  async getGitHubMemes(): Promise<GitHubMeme[]> {
    try {
      const url = `${GITHUB_API_BASE}/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents`;
      
      const headers: HeadersInit = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'MemesWebApp/1.0',
      };

      // Add GitHub token if available
      const githubToken = process.env.NEXT_PUBLIC_GITHUB_TOKEN;
      if (githubToken) {
        headers['Authorization'] = `token ${githubToken}`;
      }

      // Use cached fetch with 1 hour TTL
      const contents = await cachedFetch<GitHubMeme[]>(
        url,
        { headers },
        60 * 60 * 1000 // 1 hour cache
      );
      
      // Filter for image files only
      const imageFiles = contents.filter((item: GitHubMeme) => {
        const extension = item.name.toLowerCase().split('.').pop();
        return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '');
      });

      return imageFiles;
    } catch (error) {
      console.error('Failed to fetch GitHub memes:', error);
      
      // If it's a rate limit error, try to get cached data as fallback
      if (error instanceof Error && error.message.includes('rate limit')) {
        const cachedData = githubCache.get<GitHubMeme | GitHubMeme[]>(
          `${GITHUB_API_BASE}/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents`
        );
        
        if (cachedData) {
          
          // Handle both single file and array responses
          if (Array.isArray(cachedData)) {
            const imageFiles = cachedData.filter((item: GitHubMeme) => {
              const extension = item.name.toLowerCase().split('.').pop();
              return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '');
            });
            return imageFiles;
          } else {
            // Single file case
            const singleFile = cachedData as GitHubMeme;
            const extension = singleFile.name.toLowerCase().split('.').pop();
            if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
              return [singleFile];
            }
            return [];
          }
        }
      }
      
      throw error;
    }
  }

  // Get approved GitHub repositories
  async getApprovedGitHubRepositories(): Promise<any[]> {
    try {
      const response = await this.request<any[]>('/github-repositories/', {
        method: 'GET',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to get approved GitHub repositories:', error);
      throw error;
    }
  }

  // Get memes from a specific GitHub repository
  async getGitHubRepoMemes(owner: string, repo: string, path?: string): Promise<GitHubMeme[]> {
    try {
      const apiPath = path ? `contents/${encodeURIComponent(path)}` : 'contents';
      const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/${apiPath}`;
      
      const headers: HeadersInit = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'MemesWebApp/1.0',
      };

      // Add GitHub token if available
      const githubToken = process.env.NEXT_PUBLIC_GITHUB_TOKEN;
      if (githubToken) {
        headers['Authorization'] = `token ${githubToken}`;
      }

      // Use cached fetch with 1 hour TTL
      const contents = await cachedFetch<GitHubMeme | GitHubMeme[]>(
        url,
        { headers },
        60 * 60 * 1000 // 1 hour cache
      );
      
      // If it's a single file, return it as an array
      if (!Array.isArray(contents)) {
        const singleFile = contents as GitHubMeme;
        const extension = singleFile.name.toLowerCase().split('.').pop();
        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
          return [singleFile];
        }
        return [];
      }
      
      // Filter for image files only
      const imageFiles = contents.filter((item: GitHubMeme) => {
        const extension = item.name.toLowerCase().split('.').pop();
        return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '');
      });

      return imageFiles;
    } catch (error) {
      console.error('Failed to fetch GitHub repo memes:', error);
      
      // If it's a rate limit error, try to get cached data as fallback
      if (error instanceof Error && error.message.includes('rate limit')) {
        const apiPath = path ? `contents/${encodeURIComponent(path)}` : 'contents';
        const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/${apiPath}`;
        const cachedData = githubCache.get<GitHubMeme | GitHubMeme[]>(url);
        
        if (cachedData) {
          // If it's a single file, return it as an array
          if (!Array.isArray(cachedData)) {
            const singleFile = cachedData as GitHubMeme;
            const extension = singleFile.name.toLowerCase().split('.').pop();
            if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
              return [singleFile];
            }
            return [];
          }
          
          const imageFiles = cachedData.filter((item: GitHubMeme) => {
            const extension = item.name.toLowerCase().split('.').pop();
            return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '');
          });
          return imageFiles;
        }
      }
      
      throw error;
    }
  }

  async getGitHubMemeContent(path: string): Promise<string> {
    try {
      const headers: HeadersInit = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'MemesWebApp/1.0',
      };

      // Add GitHub token if available
      const githubToken = process.env.NEXT_PUBLIC_GITHUB_TOKEN;
      if (githubToken) {
        headers['Authorization'] = `token ${githubToken}`;
      }

      const response = await fetch(
        `${GITHUB_API_BASE}/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${encodeURIComponent(path)}`,
        { headers }
      );

      if (!response.ok) {
        if (response.status === 403) {
          const rateLimitRemaining = response.headers.get('X-RateLimit-Remaining');
          const rateLimitReset = response.headers.get('X-RateLimit-Reset');
          
          if (rateLimitRemaining === '0') {
            const resetTime = rateLimitReset ? new Date(parseInt(rateLimitReset) * 1000) : new Date();
            throw new Error(`GitHub API rate limit exceeded. Try again after ${resetTime.toLocaleTimeString()}. Consider adding a GitHub token to increase rate limits.`);
          } else {
            throw new Error(`GitHub API error: ${response.status}. This might be due to rate limiting or repository access issues.`);
          }
        }
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const content = await response.json();
      return content.download_url;
    } catch (error) {
      console.error('Failed to fetch GitHub meme content:', error);
      throw error;
    }
  }

  // Mixed memes methods
  async getMixedMemes(params?: {
    category?: string;
    tag?: string;
    page?: number;
    limit?: number;
    includeGitHub?: boolean;
  }): Promise<{ results: MixedMeme[]; count: number; next?: string; previous?: string }> {
    try {
      let localMixedMemes: MixedMeme[] = [];
      let githubMixedMemes: MixedMeme[] = [];

      // Try to get local memes, but don't fail if it doesn't work
      try {
        const localMemesResponse = await this.getMemes({
          category: params?.category,
          tag: params?.tag,
          page: params?.page,
          limit: params?.limit,
        });

        // Convert local memes to mixed format
        localMixedMemes = localMemesResponse.results.map((meme: Meme) => ({
          id: meme.meme_id,
          title: meme.title,
          image_url: meme.image_url,
          source: 'local' as const,
          originalMeme: meme,
          like_count: meme.like_count,
          is_liked_by_user: meme.is_liked_by_user,
          created_at: meme.created_at,
          created_by_username: meme.created_by_username,
          created_by_profile_image: meme.created_by_profile_image,
        }));
      } catch (localError) {
        console.warn('Failed to fetch local memes, falling back to GitHub memes only:', localError);
        // Continue with empty local memes array
      }

      // Get GitHub memes if requested
      if (params?.includeGitHub !== false) {
        try {
          const allGitHubMemes: GitHubMeme[] = [];
          
          // Get main repository memes
          try {
            const mainRepoMemes = await this.getGitHubMemes();
            
            // Add repository information to main repo memes
            const mainRepoMemesWithInfo = mainRepoMemes.map(meme => ({
              ...meme,
              repository_owner: 'richarddushime',
              repository_name: 'TheBigMemesStore',
              repository_url: 'https://github.com/richarddushime/TheBigMemesStore'
            }));
            
            allGitHubMemes.push(...mainRepoMemesWithInfo);
          } catch (mainRepoError) {
            console.warn('Failed to fetch main repository memes:', mainRepoError);
          }
          
          // Get approved submissions
          try {
            const approvedRepos = await this.getApprovedGitHubRepositories();
            
            for (const repo of approvedRepos) {
              try {
                const repoMemes = await this.getGitHubRepoMemes(
                  repo.repository_owner, 
                  repo.repository_name,
                  repo.repository_path
                );
                
                // Add repository information to each meme
                const memesWithRepoInfo = repoMemes.map(meme => ({
                  ...meme,
                  repository_owner: repo.repository_owner,
                  repository_name: repo.repository_name,
                  repository_url: repo.repository_url
                }));
                
                allGitHubMemes.push(...memesWithRepoInfo);
              } catch (repoError) {
                console.warn(`Failed to load memes from ${repo.repository_owner}/${repo.repository_name}:`, repoError);
              }
            }
          } catch (approvedError) {
            console.warn('Failed to fetch approved repositories:', approvedError);
          }
          
          // Convert GitHub memes to mixed format
          githubMixedMemes = await Promise.all(allGitHubMemes.map(async (meme: GitHubMeme) => {
            try {
              // Get actual like count and status for this GitHub meme
              const likeStatus = await this.getGitHubMemeLikeStatus(`github-${meme.sha}`);
              return {
                id: `github-${meme.sha}`,
                title: meme.name.replace(/\.[^/.]+$/, ''), // Remove file extension
                image_url: meme.download_url,
                source: 'github' as const,
                githubMeme: meme,
                like_count: likeStatus.like_count,
                is_liked_by_user: likeStatus.is_liked_by_user,
                created_at: new Date().toISOString(), // Use current date for GitHub memes
                created_by_username: meme.repository_owner || 'Unknown', // Set the repository owner as username
              };
            } catch (error) {
              // If we can't get like status, use defaults
              return {
                id: `github-${meme.sha}`,
                title: meme.name.replace(/\.[^/.]+$/, ''), // Remove file extension
                image_url: meme.download_url,
                source: 'github' as const,
                githubMeme: meme,
                like_count: 0,
                is_liked_by_user: false,
                created_at: new Date().toISOString(),
                created_by_username: meme.repository_owner || 'Unknown',
              };
            }
          }));
        } catch (githubError) {
          console.warn('Failed to fetch GitHub memes:', githubError);
          // Continue with empty GitHub memes array
        }
      }

      // Combine memes and remove duplicates based on ID
      const allMemes = [...localMixedMemes, ...githubMixedMemes];
      const uniqueMemes = this.removeDuplicates(allMemes);
      
      // If no memes available, return empty result
      if (uniqueMemes.length === 0) {
        return {
          results: [],
          count: 0,
          next: undefined,
          previous: undefined,
        };
      }
      
      // Create a deterministic shuffle based on page number
      const shuffledMemes = this.deterministicShuffle(uniqueMemes, params?.page || 1);

      // Apply pagination
      const page = params?.page || 1;
      const limit = params?.limit || 12;
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedMemes = shuffledMemes.slice(startIndex, endIndex);

      return {
        results: paginatedMemes,
        count: uniqueMemes.length,
        next: endIndex < uniqueMemes.length ? `page=${page + 1}` : undefined,
        previous: page > 1 ? `page=${page - 1}` : undefined,
      };
    } catch (error) {
      console.error('Failed to fetch mixed memes:', error);
      // Return empty result instead of throwing
      return {
        results: [],
        count: 0,
        next: undefined,
        previous: undefined,
      };
    }
  }

  // Helper method to remove duplicates based on ID
  private removeDuplicates(memes: MixedMeme[]): MixedMeme[] {
    const seen = new Set();
    return memes.filter(meme => {
      if (seen.has(meme.id)) {
        return false;
      }
      seen.add(meme.id);
      return true;
    });
  }

  // Helper method to create deterministic shuffle based on page
  private deterministicShuffle<T>(array: T[], seed: number): T[] {
    const shuffled = [...array];
    // Use seed to create consistent shuffle for each page
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor((seed * (i + 1)) % (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  // Helper method to shuffle array
  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  // Like/Unlike mixed meme
  async likeMixedMeme(memeId: string, source: 'local' | 'github', memeData?: MemeData): Promise<void> {
    if (source === 'local') {
      await this.likeMeme(memeId);
    } else {
      // For GitHub memes, use the new GitHub meme like endpoint
      await this.request(`/github-memes/${memeId}/like/`, {
        method: 'POST',
        body: JSON.stringify({
          title: memeData?.title || 'GitHub Meme',
          url: memeData?.image_url || '',
          repository_owner: ''
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }
  }

  async unlikeMixedMeme(memeId: string, source: 'local' | 'github'): Promise<void> {
    if (source === 'local') {
      await this.unlikeMeme(memeId);
    } else {
      // For GitHub memes, use the new GitHub meme unlike endpoint
      await this.request(`/github-memes/${memeId}/unlike/`, {
        method: 'POST',
      });
    }
  }

  async boostMixedMeme(memeId: string, source: 'local' | 'github', memeData?: MemeData): Promise<void> {
    if (source === 'local') {
      // For local memes, we could implement a boost feature
      // For now, just like the meme 10 times
      // First check if already liked, if so, unlike first, then like 10 times
      try {
        // Try to unlike first (this will fail silently if not liked)
        await this.unlikeMeme(memeId);
      } catch {
        // Ignore error if meme wasn't liked
      }
      
      // Now like 10 times
      for (let i = 0; i < 10; i++) {
        await this.likeMeme(memeId);
      }
    } else {
      // For GitHub memes, use the boost endpoint
      // Handle both MixedMeme and ExtendedGitHubMeme data structures
      const title = memeData?.title || 'GitHub Meme';
      const url = memeData?.image_url || '';
      const repository_owner = '';
      
      await this.request(`/github-memes/${memeId}/boost/`, {
        method: 'POST',
        body: JSON.stringify({
          title,
          url,
          repository_owner
        }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }
  }

  // Get like status for GitHub memes
  async getGitHubMemeLikeStatus(githubMemeId: string): Promise<{like_count: number, is_liked_by_user: boolean}> {
    return this.request(`/github-memes/${githubMemeId}/likes/`);
  }

  // Share mixed meme
  async shareMixedMeme(memeId: string, source: 'local' | 'github'): Promise<void> {
    if (source === 'local') {
      await this.shareMeme(memeId);
    } else {
      // For GitHub memes, we could implement social sharing
    }
  }

  // Download meme
  async downloadMeme(imageUrl: string, filename: string): Promise<void> {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download meme:', error);
      throw error;
    }
  }

  // Submit GitHub repository for review
  async submitGitHubRepository(submission: {
    repository_url: string;
    description: string;
    contact_email?: string;
  }): Promise<{ message: string; submission_id: string }> {
    try {
      const response = await this.request<{ message: string; submission_id: string }>('/github-submissions/', {
        method: 'POST',
        body: JSON.stringify(submission),
      });
      
      return response;
    } catch (error: unknown) {
      console.error('Failed to submit GitHub repository:', error);
      
      // Extract status and message from error response
      if (error && typeof error === 'object' && 'response' in error) {
        const errorResponse = error as { response: { status: number; data?: { message?: string } } };
        const errorData = {
          status: errorResponse.response.status,
          message: errorResponse.response.data?.message || (error instanceof Error ? error.message : 'Failed to submit repository')
        };
        throw errorData;
      }
      
      throw error;
    }
  }

  // Admin: Get GitHub repository submissions
  async getGitHubSubmissions(): Promise<GitHubSubmission[]> {
    try {
      const response = await this.request<GitHubSubmission[]>('/github-submissions/list/', {
        method: 'GET',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to get GitHub submissions:', error);
      throw error;
    }
  }

  // Admin: Update GitHub submission status
  async updateGitHubSubmissionStatus(
    submissionId: string, 
    status: string, 
    notes?: string
  ): Promise<any> {
    try {
      const response = await this.request<any>(`/github-submissions/${submissionId}/update-status/`, {
        method: 'PATCH',
        body: JSON.stringify({ status, admin_notes: notes }),
      });
      
      return response;
    } catch (error) {
      console.error('Failed to update submission status:', error);
      throw error;
    }
  }

  // Admin: Delete GitHub submission
  async deleteGitHubSubmission(submissionId: string): Promise<any> {
    try {
      const response = await this.request<any>(`/github-submissions/${submissionId}/delete/`, {
        method: 'DELETE',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to delete submission:', error);
      throw error;
    }
  }

  // Admin: Get all users
  async getAllUsers(): Promise<any[]> {
    try {
      const response = await this.request<any[]>('/admin/users/', {
        method: 'GET',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to get users:', error);
      throw error;
    }
  }

  // Admin: Delete user (actually deactivates)
  async deleteUser(userId: string): Promise<any> {
    try {
      const response = await this.request<any>(`/admin/users/${userId}/delete/`, {
        method: 'DELETE',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to deactivate user:', error);
      throw error;
    }
  }

  // Admin: Update user status
  async updateUserStatus(
    userId: string, 
    updates: { is_active?: boolean; is_verified?: boolean; is_staff?: boolean }
  ): Promise<any> {
    try {
      const response = await this.request<any>(`/admin/users/${userId}/update-status/`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      
      return response;
    } catch (error) {
      console.error('Failed to update user status:', error);
      throw error;
    }
  }

  // Admin: Get all memes
  async getAllMemes(): Promise<any[]> {
    try {
      const response = await this.request<any[]>('/admin/memes/', {
        method: 'GET',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to get memes:', error);
      throw error;
    }
  }

  // Admin: Delete meme
  async deleteMemeAdmin(memeId: string): Promise<any> {
    try {
      const response = await this.request<any>(`/admin/memes/${memeId}/delete/`, {
        method: 'DELETE',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to delete meme:', error);
      throw error;
    }
  }

  // Admin: Update meme status
  async updateMemeStatus(
    memeId: string, 
    updates: { is_approved?: boolean; is_featured?: boolean; status?: string }
  ): Promise<any> {
    try {
      const response = await this.request<any>(`/admin/memes/${memeId}/update-status/`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      
      return response;
    } catch (error) {
      console.error('Failed to update meme status:', error);
      throw error;
    }
  }

  async likeGitHubMeme(memeId: string, memeData?: MemeData): Promise<void> {
    try {
      const body = memeData ? {
        title: memeData.title || 'GitHub Meme',
        url: memeData.image_url || '',
        repository_owner: ''
      } : {};
      
      await this.request(`/github-memes/${memeId}/like/`, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    } catch (error) {
      console.error('Failed to like GitHub meme:', error);
      throw error;
    }
  }

  async unlikeGitHubMeme(memeId: string): Promise<void> {
    try {
      await this.request(`/github-memes/${memeId}/unlike/`, {
        method: 'DELETE',
      });
    } catch (error) {
      console.error('Failed to unlike GitHub meme:', error);
      throw error;
    }
  }

  async shareGitHubMeme(memeId: string): Promise<void> {
    try {
      await this.request(`/github-memes/${memeId}/share/`, {
        method: 'POST',
      });
    } catch (error) {
      console.error('Failed to share GitHub meme:', error);
      throw error;
    }
  }

  // Public: Get platform statistics (accessible to everyone)
  async getPublicStats(): Promise<any> {
    try {
      const response = await this.request<any>('/stats/public/', {
        method: 'GET',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to get public stats:', error);
      throw error;
    }
  }

  // Admin: Get comprehensive platform statistics
  async getComprehensiveStats(): Promise<any> {
    try {
      const response = await this.request<any>('/admin/stats/comprehensive/', {
        method: 'GET',
      });
      
      return response;
    } catch (error) {
      console.error('Failed to get comprehensive stats:', error);
      throw error;
    }
  }
}

// Create and export API client instance
export const apiClient = new ApiClient();

// Export API client class for custom instances
export { ApiClient };