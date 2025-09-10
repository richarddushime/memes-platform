// Authentication utilities and context
import { createContext, useContext, useEffect, useState } from 'react';
import { apiClient, User, LoginCredentials, RegisterData } from './api';

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Auth hook for managing authentication state
export function useAuthState() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user;

  // Check if user is logged in on mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('access_token');
      if (token) {
        const userData = await apiClient.getCurrentUser();
        setUser(userData);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      // Clear invalid token
      apiClient.clearToken();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials: LoginCredentials) => {
    try {
      setIsLoading(true);
      await apiClient.login(credentials);
      const userData = await apiClient.getCurrentUser();
      setUser(userData);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterData) => {
    try {
      setIsLoading(true);
      await apiClient.register(userData);
      // After registration, automatically log in
      await login({ email: userData.email, password: userData.password });
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiClient.logout();
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      apiClient.clearToken();
      setUser(null);
    }
  };

  const refreshUser = async () => {
    try {
      if (isAuthenticated) {
        const userData = await apiClient.getCurrentUser();
        setUser(userData);
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
      // If refresh fails, log out
      await logout();
    }
  };

  return {
    user,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshUser,
  };
}

// Utility function to handle API errors
export function handleApiError(error: unknown): string {
  if (error && typeof error === 'object' && 'response' in error && 
      error.response && typeof error.response === 'object' && 'data' in error.response &&
      error.response.data && typeof error.response.data === 'object' && 'message' in error.response.data) {
    return String(error.response.data.message);
  }
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String(error.message);
    
    // Provide more user-friendly messages for common error patterns
    if (message.includes('Network error')) {
      return 'Unable to connect to the server. Please check your internet connection and try again.';
    }
    if (message.includes('HTTP error! status: 401')) {
      return 'Your session has expired. Please log in again.';
    }
    if (message.includes('HTTP error! status: 403')) {
      return 'You don\'t have permission to perform this action.';
    }
    if (message.includes('HTTP error! status: 404')) {
      return 'The requested resource was not found.';
    }
    if (message.includes('HTTP error! status: 500')) {
      return 'Server error occurred. Please try again later.';
    }
    
    return message;
  }
  return 'An unexpected error occurred. Please try again.';
}