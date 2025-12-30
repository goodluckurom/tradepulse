/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi, parseOAuthCallback, type User } from '../services/api';
import {
  secureStoreUser,
  secureGetUser,
  storeLastRefresh,
  needsRefresh,
  clearSecureStorage,
  hasStoredSession,
} from '../services/secureStorage';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; otpRequired?: boolean; email?: string; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (email: string, otp: string) => Promise<{ success: boolean; error?: string }>;
  resendOtp: (email: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auto-refresh interval (50 minutes = 3000000ms)
// Backend access token expires in 1 hour, so refresh at 50 min to be safe
const REFRESH_INTERVAL = 50 * 60 * 1000;

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Refresh access token  
  const refreshAccessToken = useCallback(async (): Promise<boolean> => {
    try {
      await authApi.refreshToken();
      storeLastRefresh();
      return true;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }, []);

  // Fetch user profile and store securely
  const fetchAndStoreUser = useCallback(async (): Promise<User | null> => {
    try {
      const profile = await authApi.getProfile();
      await secureStoreUser(profile);
      storeLastRefresh();
      return profile;
    } catch {
      return null;
    }
  }, []);

  // Main refresh logic
  const refreshUser = useCallback(async () => {
    try {
      // First try to get profile directly (cookies should be set)
      const profile = await fetchAndStoreUser();
      if (profile) {
        setUser(profile);
        return;
      }

      // If that fails, try to refresh the token
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        const profileAfterRefresh = await fetchAndStoreUser();
        if (profileAfterRefresh) {
          setUser(profileAfterRefresh);
          return;
        }
      }

      // All attempts failed - clear everything
      clearSecureStorage();
      setUser(null);
    } catch {
      clearSecureStorage();
      setUser(null);
    }
  }, [fetchAndStoreUser, refreshAccessToken]);

  // Auto-refresh timer
  const startRefreshTimer = useCallback(() => {
    // Clear existing timer
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
    }

    // Set up new timer
    refreshIntervalRef.current = setInterval(async () => {
      if (user) {
        console.log('[Auth] Auto-refreshing access token...');
        const success = await refreshAccessToken();
        if (!success) {
          // Refresh failed - session expired
          console.log('[Auth] Auto-refresh failed, logging out...');
          clearSecureStorage();
          setUser(null);
        }
      }
    }, REFRESH_INTERVAL);
  }, [user, refreshAccessToken]);

  // Stop refresh timer
  const stopRefreshTimer = useCallback(() => {
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
  }, []);

  // Initialize auth on mount
  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true);

      try {
        // Check for OAuth callback parameters
        const oauthResult = parseOAuthCallback();
        if (oauthResult?.accessToken && oauthResult?.refreshToken) {
          // Clean URL first
          window.history.replaceState({}, document.title, window.location.pathname);
          // Fetch user after OAuth
          await refreshUser();
          setIsLoading(false);
          return;
        }

        // Check if we have a stored session
        if (hasStoredSession()) {
          // Try to load cached user first for instant UI
          const cachedUser = await secureGetUser<User>();
          if (cachedUser) {
            setUser(cachedUser);
          }

          // Check if we need to refresh the token
          if (needsRefresh()) {
            console.log('[Auth] Token refresh needed, refreshing...');
            await refreshUser();
          } else {
            // Verify session is still valid
            await refreshUser();
          }
        }
      } catch (error) {
        console.error('[Auth] Init failed:', error);
        clearSecureStorage();
        setUser(null);
      }

      setIsLoading(false);
    };

    initAuth();
  }, [refreshUser]);

  // Start/stop refresh timer based on user state
  useEffect(() => {
    if (user) {
      startRefreshTimer();
    } else {
      stopRefreshTimer();
    }

    return () => {
      stopRefreshTimer();
    };
  }, [user, startRefreshTimer, stopRefreshTimer]);

  const login = async (email: string, password: string) => {
    try {
      const response = await authApi.login({ email, password });

      // Check if OTP is required (user not verified)
      if (response.otp_required) {
        return { success: true, otpRequired: true, email };
      }

      // Login successful - backend sets HTTP-only cookies
      if (response.success && response.user) {
        await secureStoreUser(response.user);
        storeLastRefresh();
        setUser(response.user);
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const response = await authApi.register({ name, email, password });
      return { success: response.success };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const verifyOtp = async (email: string, otp: string) => {
    try {
      const response = await authApi.verifyOtp({ email, otp });
      // Note: OTP verification only verifies the email
      // The user still needs to login to get tokens
      return { success: response.success };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const resendOtp = async (email: string) => {
    try {
      await authApi.resendOtp({ email });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  };

  const loginWithGoogle = () => {
    window.location.href = authApi.getGoogleOAuthUrl();
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore logout errors
    } finally {
      stopRefreshTimer();
      clearSecureStorage();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        verifyOtp,
        resendOtp,
        loginWithGoogle,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};


