import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, AuthTokens } from '../types';
import { api } from '../services/api';
import { socketService } from '../services/socket';
import {
  getAccessToken,
  getSavedUser,
  saveTokens,
  updateSavedUser,
  clearAllTokens,
  getRefreshToken,
} from '../services/tokenStorage';

interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  loginWithTokens: (tokens: AuthTokens, user: User, persist?: boolean) => void;
  logout: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    return getSavedUser();
  });

  const [tokens, setTokens] = useState<AuthTokens | null>(() => {
    const access = getAccessToken();
    const refresh = getRefreshToken();
    if (!access || !refresh) return null;
    return { accessToken: access, refreshToken: refresh };
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const savedTheme = localStorage.getItem('minichat_theme');
    return (savedTheme as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('minichat_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const checkAuth = async () => {
      const accessToken = getAccessToken();
      if (accessToken) {
        try {
          const res = await api.get('/users/me');
          if (res.data) {
            setUser(res.data);
            updateSavedUser(res.data);
            socketService.connect(accessToken);
          }
        } catch (err) {
          console.warn('Auth check failed:', err);
          // If token invalid, clean up corrupted state
          clearAllTokens();
          setUser(null);
          setTokens(null);
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  // Listen for session revocation
  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket) return;

    const handleSessionRevoked = (data: { message?: string }) => {
      alert(data.message || 'Sesi perangkat Anda telah dihentikan dari perangkat lain.');
      logout();
    };

    socket.on('session:revoked', handleSessionRevoked);
    return () => {
      socket.off('session:revoked', handleSessionRevoked);
    };
  }, [tokens]);

  const loginWithTokens = (newTokens: AuthTokens, newUser: User, persist: boolean = true) => {
    if (!newTokens?.accessToken || !newUser) return;
    saveTokens(newTokens.accessToken, newTokens.refreshToken || '', newUser, persist);
    setTokens(newTokens);
    setUser(newUser);
    socketService.connect(newTokens.accessToken);
  };

  const logout = async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      try {
        await api.post('/auth/logout', { refreshToken });
      } catch (e) {
        // Ignore
      }
    }
    clearAllTokens();
    socketService.disconnect();
    setTokens(null);
    setUser(null);
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const updateUser = (updated: Partial<User>) => {
    if (user) {
      const merged = { ...user, ...updated };
      setUser(merged);
      updateSavedUser(merged);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tokens,
        isAuthenticated: !!tokens && !!user,
        isLoading,
        theme,
        toggleTheme,
        loginWithTokens,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
