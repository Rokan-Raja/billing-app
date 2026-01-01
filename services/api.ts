import axios from 'axios';
import { storage } from '../utils/storage';

const API_URL = 'https://olive-moose-373478.hostingersite.com/api'; // Standard Laravel local URL

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

let logoutHandler: (() => void) | null = null;

export const setLogoutHandler = (handler: () => void) => {
  logoutHandler = handler;
};

api.interceptors.request.use(async (config) => {
  const token = await storage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

api.interceptors.response.use(
  (response) => response,
  async (error: any) => {
    // Check if the error is 401 and it's NOT from the logout endpoint definition
    const isLogoutRequest = error.config?.url?.endsWith('/logout');
    
    if (error.response && error.response.status === 401 && !isLogoutRequest) {
      // Clear token and user data from storage
      await storage.removeItem('userToken');
      await storage.removeItem('userData');
      
      if (logoutHandler) {
        logoutHandler();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
