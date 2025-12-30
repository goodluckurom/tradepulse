// API Service for backend communication
const API_BASE_URL = 'http://localhost:3000';

// Types
export interface User {
  id: string;
  email: string;
  name: string;
  email_verified: boolean;
  avatar_url?: string;
  created_at: string;
  last_login_at?: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface ApiError {
  error: string;
  message?: string;
}

// Helper to get stored tokens
const getAccessToken = (): string | null => {
  return localStorage.getItem('access_token');
};

// Generic fetch wrapper with auth
async function fetchWithAuth<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAccessToken();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include', // For cookies
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(error.error || error.message || 'Request failed');
  }
  
  // Handle empty responses
  const text = await response.text();
  if (!text) {
    return {} as T;
  }
  return JSON.parse(text) as T;
}

// Response types matching backend
interface RegisterResponse {
  success: boolean;
  message: string;
  otp_required: boolean;
}

interface LoginResponse {
  success: boolean;
  user: User;
  otp_required?: boolean;
  error?: string;
}

interface VerifyOtpResponse {
  success: boolean;
  message: string;
}

interface MessageResponse {
  success: boolean;
  message: string;
}

// Auth API - matches backend routes exactly
export const authApi = {
  // POST /auth/register
  register: async (data: { email: string; password: string; name: string }): Promise<RegisterResponse> => {
    return fetchWithAuth<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  // POST /auth/login
  login: async (data: { email: string; password: string }): Promise<LoginResponse> => {
    return fetchWithAuth<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  // POST /auth/verify-otp
  verifyOtp: async (data: { email: string; otp: string }): Promise<VerifyOtpResponse> => {
    return fetchWithAuth<VerifyOtpResponse>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  // POST /auth/resend-otp
  resendOtp: async (data: { email: string }): Promise<MessageResponse> => {
    return fetchWithAuth<MessageResponse>('/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  // POST /auth/forgot-password
  forgotPassword: async (data: { email: string }): Promise<MessageResponse> => {
    return fetchWithAuth<MessageResponse>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  // POST /auth/reset-password
  resetPassword: async (data: { email: string; otp: string; new_password: string }): Promise<MessageResponse> => {
    return fetchWithAuth<MessageResponse>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  // GET /api/profile (protected)
  getProfile: async (): Promise<User> => {
    return fetchWithAuth<User>('/api/profile', {
      method: 'GET',
    });
  },
  
  // POST /auth/refresh-token (public - uses refresh cookie)
  refreshToken: async (): Promise<AuthTokens> => {
    return fetchWithAuth<AuthTokens>('/auth/refresh-token', {
      method: 'POST',
    });
  },
  
  // POST /api/logout (protected)
  logout: async (): Promise<MessageResponse> => {
    return fetchWithAuth<MessageResponse>('/api/logout', {
      method: 'POST',
    });
  },
  
  // POST /api/change-password (protected)
  changePassword: async (data: { old_password: string; new_password: string }): Promise<MessageResponse> => {
    return fetchWithAuth<MessageResponse>('/api/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  // OAuth - returns URL to redirect to
  getGoogleOAuthUrl: (): string => {
    return `${API_BASE_URL}/auth/google`;
  },
};

// Store tokens helper (for OAuth callback)
export const storeTokens = (tokens: AuthTokens) => {
  localStorage.setItem('access_token', tokens.access_token);
  localStorage.setItem('refresh_token', tokens.refresh_token);
  localStorage.setItem('token_expiry', String(Date.now() + tokens.expires_in * 1000));
};

// Clear tokens helper
export const clearTokens = () => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('token_expiry');
};

// Check if token is expired
export const isTokenExpired = (): boolean => {
  const expiry = localStorage.getItem('token_expiry');
  if (!expiry) return true;
  return Date.now() > parseInt(expiry);
};

// Parse OAuth callback URL (for handling /auth/google/callback redirect)
export const parseOAuthCallback = (): { accessToken?: string; refreshToken?: string; error?: string } | null => {
  const params = new URLSearchParams(window.location.search);
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const error = params.get('error');
  
  if (accessToken && refreshToken) {
    return { accessToken, refreshToken };
  } else if (error) {
    return { error };
  }
  return null;
};

// ==================== ALERTS API ====================

export interface Alert {
  id: string;
  user_id: string;
  symbol: string;
  condition: 'above' | 'below' | 'cross_above' | 'cross_below';
  price: number;
  is_active: boolean;
  is_triggered: boolean;
  triggered_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAlertRequest {
  symbol: string;
  condition: 'above' | 'below' | 'cross_above' | 'cross_below';
  price: number;
}

export interface UpdateAlertRequest {
  condition?: 'above' | 'below' | 'cross_above' | 'cross_below';
  price?: number;
  is_active?: boolean;
}

export const alertsApi = {
  // Get all user alerts
  getAlerts: () => fetchWithAuth<{ alerts: Alert[] }>('/api/alerts'),
  
  // Create new alert
  createAlert: (data: CreateAlertRequest) =>
    fetchWithAuth<{ alert: Alert; message: string }>('/api/alerts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  // Update alert
  updateAlert: (id: string, data: UpdateAlertRequest) =>
    fetchWithAuth<{ alert: Alert; message: string }>(`/api/alerts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  // Delete alert
  deleteAlert: (id: string) =>
    fetchWithAuth<{ message: string }>(`/api/alerts/${id}`, {
      method: 'DELETE',
    }),
};

// ==================== MARKETS API ====================

export interface MarketSymbol {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  price?: number;
  change24h?: number;
  volume24h?: number;
}

export const marketsApi = {
  // Get available trading pairs
  getPairs: () => fetchWithAuth<{ pairs: string[] }>('/api/market/pairs'),
  
  // WebSocket URL for live data
  getWebSocketUrl: () => `ws://localhost:3000/ws`,
};

