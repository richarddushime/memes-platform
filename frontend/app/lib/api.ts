// API client configuration and utilities
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Types for API responses
export interface User {
  user_id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  profile_image?: string;
  bio?: string;
  is_verified: boolean;
  total_memes_created: number;
  total_likes_received: number;
  created_at: string;
  updated_at: string;
}

export interface Meme {
  meme_id: string;
  title: string;
  description: string;
  image_url: string;
  text_overlays: any[];
  template?: Template;
  created_by: User;
  status: 'DRAFT' | 'PUBLISHED' | 'PRIVATE' | 'ARCHIVED' | 'FLAGGED';
  like_count: number;
  share_count: number;
  view_count: number;
  downloads: number;
  tags: string[];
  category: string;
  is_featured: boolean;
  is_trending: boolean;
  is_approved: boolean;
  is_liked_by_user: boolean;
  created_at: string;
  updated_at: string;
  published_at?: string;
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
  first_name?: string;
  last_name?: string;
}

// API Error type
export interface ApiError {
  message: string;
  status: number;
  details?: any;
}

// API Client class
class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
    // Try to get token from localStorage if available
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('access_token');
    }
  }

  // Set authentication token
  setToken(token: string) {
    this.accessToken = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', token);
    }
  }

  // Clear authentication token
  clearToken() {
    this.accessToken = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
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
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication methods
  async login(credentials: LoginCredentials): Promise<AuthTokens> {
    const response = await this.request<AuthTokens>('/auth/token/', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    this.setToken(response.access);
    if (typeof window !== 'undefined') {
      localStorage.setItem('refresh_token', response.refresh);
    }
    
    return response;
  }

  async register(userData: RegisterData): Promise<User> {
    return this.request<User>('/users_ops/auth/register/', {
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

    const response = await this.request<AuthTokens>('/auth/token/refresh/', {
      method: 'POST',
      body: JSON.stringify({ refresh: refreshToken }),
    });
    
    this.setToken(response.access);
    return response;
  }

  async logout(): Promise<void> {
    await this.request('/users_ops/auth/logout/', {
      method: 'POST',
    });
    this.clearToken();
  }

  // User methods
  async getCurrentUser(): Promise<User> {
    return this.request<User>('/users_ops/profile/me/');
  }

  async updateProfile(profileData: Partial<User>): Promise<User> {
    return this.request<User>('/users_ops/profile/update/', {
      method: 'PATCH',
      body: JSON.stringify(profileData),
    });
  }

  async getUserStats(userId: string): Promise<any> {
    return this.request(`/users_ops/users/${userId}/stats/`);
  }

  async getUsers(params?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<User[]> {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.append('search', params.search);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());

    const queryString = searchParams.toString();
    const endpoint = `/users_ops/users/${queryString ? `?${queryString}` : ''}`;
    
    return this.request<User[]>(endpoint);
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
    const endpoint = `/memes_ops/memes/${queryString ? `?${queryString}` : ''}`;
    
    return this.request<{ results: Meme[]; count: number; next?: string; previous?: string }>(endpoint);
  }

  async getMeme(memeId: string): Promise<Meme> {
    return this.request<Meme>(`/memes_ops/memes/${memeId}/`);
  }

  async createMeme(memeData: FormData): Promise<Meme> {
    const response = await fetch(`${this.baseUrl}/memes_ops/memes/`, {
      method: 'POST',
      headers: {
        'Authorization': this.accessToken ? `Bearer ${this.accessToken}` : '',
      },
      body: memeData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
  }

  async updateMeme(memeId: string, memeData: Partial<Meme>): Promise<Meme> {
    return this.request<Meme>(`/memes_ops/memes/${memeId}/`, {
      method: 'PATCH',
      body: JSON.stringify(memeData),
    });
  }

  async deleteMeme(memeId: string): Promise<void> {
    await this.request(`/memes_ops/memes/${memeId}/`, {
      method: 'DELETE',
    });
  }

  async likeMeme(memeId: string): Promise<void> {
    await this.request(`/memes_ops/memes/${memeId}/like/`, {
      method: 'POST',
    });
  }

  async unlikeMeme(memeId: string): Promise<void> {
    await this.request(`/memes_ops/memes/${memeId}/unlike/`, {
      method: 'POST',
    });
  }

  async shareMeme(memeId: string): Promise<void> {
    await this.request(`/memes_ops/memes/${memeId}/share/`, {
      method: 'POST',
    });
  }

  async recordView(memeId: string): Promise<void> {
    await this.request(`/memes_ops/memes/${memeId}/view/`, {
      method: 'POST',
    });
  }

  async getTrendingMemes(): Promise<Meme[]> {
    return this.request<Meme[]>('/memes_ops/trending/');
  }

  async getPopularMemes(): Promise<Meme[]> {
    return this.request<Meme[]>('/memes_ops/popular/');
  }

  async getUserMemes(): Promise<Meme[]> {
    return this.request<Meme[]>('/memes_ops/my-memes/');
  }

  async getLikedMemes(): Promise<Meme[]> {
    return this.request<Meme[]>('/memes_ops/liked-memes/');
  }

  // Collection methods
  async getCollections(): Promise<{ results: MemeCollection[] }> {
    return this.request<{ results: MemeCollection[] }>('/memes_ops/collections/');
  }

  async createCollection(collectionData: Partial<MemeCollection>): Promise<MemeCollection> {
    return this.request<MemeCollection>('/memes_ops/collections/', {
      method: 'POST',
      body: JSON.stringify(collectionData),
    });
  }

  async getTemplates(): Promise<Template[]> {
    return this.request<Template[]>('/core/templates/');
  }
}

// Create and export API client instance
export const apiClient = new ApiClient();

// Export API client class for custom instances
export { ApiClient };