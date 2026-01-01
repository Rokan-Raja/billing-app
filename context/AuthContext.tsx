import React, { createContext, useContext, useEffect, useState } from 'react';
import { AlertModal, AlertType } from '../components/ui/alert-modal';
import api, { setLogoutHandler } from '../services/api';
import { storage } from '../utils/storage';

interface User {
  id: number;
  name: string;
  phone: string;
  store?: {
    id: number;
    name: string;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: { name: string; store_name: string }) => Promise<void>;
  refreshProfile: () => Promise<void>;
  showAlert: (config: { title: string; message: string; type?: AlertType; onConfirm?: () => void; confirmText?: string; cancelText?: string }) => void;
  hideAlert: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: AlertType;
    onConfirm?: () => void;
    confirmText?: string;
    cancelText?: string;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const showAlert = (config: { title: string; message: string; type?: AlertType; onConfirm?: () => void; confirmText?: string; cancelText?: string }) => {
    setAlertConfig({
      visible: true,
      title: config.title,
      message: config.message,
      type: config.type || 'info',
      onConfirm: config.onConfirm,
      confirmText: config.confirmText,
      cancelText: config.cancelText,
    });
  };

  const hideAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  useEffect(() => {
    loadStoredData();
    setLogoutHandler(() => {
      showAlert({
        title: 'Session Expired',
        message: 'Your session has expired. Please login again.',
        type: 'error',
        onConfirm: () => {
          logout();
        }
      });
    });
  }, []);

  const loadStoredData = async () => {
    try {
      const storedToken = await storage.getItem('userToken');
      const storedUser = await storage.getItem('userData');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error('Failed to load auth data', e);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (phone: string, password: string) => {
    try {
      const response = await api.post('/login', { phone, password });
      // The API returns { error, data: { access_token, ... }, message }
      const access_token = response?.data?.data?.access_token;

      if (!access_token) {
        throw new Error(response?.data?.message || 'Authentication failed: No token received');
      }

      // 1. Store the token first so subsequent API calls can use it via interceptor
      await storage.setItem('userToken', access_token);
      setToken(access_token);

      // 2. Fetch the user profile immediately
      const userResponse = await api.get('/user');
      const userData = userResponse?.data;

      if (!userData) {
        throw new Error('Failed to fetch user profile');
      }

      // 3. Store user data
      await storage.setItem('userData', JSON.stringify(userData));
      setUser(userData);
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    // Clear state and storage immediately for better UX
    setToken(null);
    setUser(null);
    await storage.removeItem('userToken');
    await storage.removeItem('userData');

    try {
      await api.post('/logout');
    } catch (e) {
      console.error('Logout API call failed', e);
    }
  };

  const updateUser = async (userData: { name: string; store_name: string }) => {
    try {
      const response = await api.put('/user', userData);
      const updatedUser = response?.data?.data;
      if (updatedUser) {
        await storage.setItem('userData', JSON.stringify(updatedUser));
        setUser(updatedUser);
      }
    } catch (error) {
      throw error;
    }
  };

  const refreshProfile = async () => {
    try {
      const response = await api.get('/user');
      const userData = response?.data;
      if (userData) {
        await storage.setItem('userData', JSON.stringify(userData));
        setUser(userData);
      }
    } catch (error) {
      console.error('Failed to refresh profile', error);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      isLoading, 
      login, 
      logout, 
      updateUser, 
      refreshProfile,
      showAlert,
      hideAlert
    }}>
      {children}
      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onConfirm={() => {
          hideAlert();
          if (alertConfig.onConfirm) alertConfig.onConfirm();
        }}
        onCancel={hideAlert}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
      />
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
