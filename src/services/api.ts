import axios from 'axios';
import {
  getAccessToken,
  getRefreshToken,
  updateTokensAfterRefresh,
  clearAllTokens,
} from './tokenStorage';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://api.miyubi.my.id/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'x-device-name': 'MiniChat Web',
    'x-device-type': 'WEB',
  },
});

// Request interceptor: attach bearer token
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken }, {
            headers: {
              'x-device-name': 'MiniChat Web',
              'x-device-type': 'WEB',
            }
          });
          const { accessToken, refreshToken: newRefreshToken } = res.data;
          updateTokensAfterRefresh(accessToken, newRefreshToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch (refreshErr) {
          clearAllTokens();
          window.location.reload();
        }
      } else {
        clearAllTokens();
      }
    }
    return Promise.reject(error);
  }
);
