// API client configuration and utilities
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost' 
    ? 'https://laugh-it-out-memes.up.railway.app/api' 
    : 'http://localhost:8000/api');

// Types for API responses
export interface User {
  user_id: string;
  username: string;
  email: string;
  bio?: string;
  profile_image_url?: string;
  is_verified: boolean;
  total_memes_created: number;
  total_likes_received: number;
  meme_count: number;
  created_at: string;
  last_login?: string;
}

export interface Meme {
  meme_id: string;
  title: string;
  description?: string;
  image_url: string;
  text_overlays?: any[];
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
  password_confirm: string;
  profile_image?: File;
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

    // Debug logging
    console.log('API Request:', {
      url,
      method: config.method || 'GET',
      headers: config.headers,
      body: config.body
    });

    try {
      const response = await fetch(url, config);
      
      console.log('API Response:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error Response:', errorData);
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication methods
  async login(credentials: LoginCredentials): Promise<{ message: string; user: User; tokens: AuthTokens }> {
    const response = await this.request<{ message: string; user: User; tokens: AuthTokens }>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    this.setToken(response.tokens.access);
    if (typeof window !== 'undefined') {
      localStorage.setItem('refresh_token', response.tokens.refresh);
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
    const response = await fetch(`${this.baseUrl}/memes/`, {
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
    await this.request(`/memes/${memeId}/like/`, {
      method: 'POST',
    });
  }

  async unlikeMeme(memeId: string): Promise<void> {
    await this.request(`/memes/${memeId}/unlike/`, {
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

  async getPopularMemes(): Promise<Meme[]> {
    return this.request<Meme[]>('/popular/');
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

  async searchTemplates(query: string): Promise<Template[]> {
    return this.request<Template[]>(`/search/templates/?q=${encodeURIComponent(query)}`);
  }

  async searchUsers(query: string): Promise<User[]> {
    return this.request<User[]>(`/search/users/?q=${encodeURIComponent(query)}`);
  }
}

// Create and export API client instance
export const apiClient = new ApiClient();

// Export API client class for custom instances
export { ApiClient };