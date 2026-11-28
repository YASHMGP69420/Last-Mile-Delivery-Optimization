import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { apiClient } from '../api/client';

export type OtpChannel = 'EMAIL' | 'PHONE';
export type OtpPurpose = 'REGISTER' | 'LOGIN';
export type DemoShowcaseRole = 'ADMIN' | 'FLEET_MANAGER' | 'DRIVER';

export interface SendOtpPayload {
  identifier: string;
  channel?: OtpChannel;
  purpose: OtpPurpose;
}

export interface SendOtpResult {
  target: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
  expiresInSeconds: number;
  deliveryMode: string;
  devPreviewCode?: string;
}

export interface OtpProvidersStatus {
  emailConfigured: boolean;
  smsConfigured: boolean;
  emailProvider: string | null;
  smsProvider: string | null;
}

export interface VerifyOtpPayload {
  identifier: string;
  channel?: OtpChannel;
  purpose: OtpPurpose;
  code: string;
}

export interface VerifyOtpResult {
  verified: boolean;
  target: string;
  channel: OtpChannel;
  verificationToken: string;
}

export interface OtpLoginPayload {
  identifier: string;
  channel?: OtpChannel;
  code: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  licenseNumber?: string;
  otpTarget: string;
  otpChannel: OtpChannel;
  verificationToken?: string;
  otp?: string;
  password?: string;
  role?: UserRole;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  demoLogin: (role: DemoShowcaseRole) => Promise<User>;
  getOtpProviders: () => Promise<OtpProvidersStatus>;
  sendOtp: (payload: SendOtpPayload) => Promise<SendOtpResult>;
  verifyOtp: (payload: VerifyOtpPayload) => Promise<VerifyOtpResult>;
  loginWithOtp: (payload: OtpLoginPayload) => Promise<User>;
  register: (data: RegisterPayload) => Promise<User>;
  googleLogin: (credential: string, mode?: 'SIGN_IN' | 'REGISTER') => Promise<User>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isFleetManager: boolean;
  isDriver: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function isJwtExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const parsed = JSON.parse(jsonPayload);
    if (typeof parsed.exp === 'number') {
      return Date.now() >= (parsed.exp - 5) * 1000;
    }
    return false;
  } catch {
    return false;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const persistAuthSession = (
    receivedToken: string,
    receivedRefreshToken: string | undefined,
    receivedUser: User
  ) => {
    localStorage.setItem('token', receivedToken);
    if (receivedRefreshToken) {
      localStorage.setItem('refreshToken', receivedRefreshToken);
    }
    localStorage.setItem('user', JSON.stringify(receivedUser));
    setToken(receivedToken);
    setUser(receivedUser);
  };

  useEffect(() => {
    const handleTokenRefreshed = (e: Event) => {
      const customEvent = e as CustomEvent<{ token?: string }>;
      const updatedToken = customEvent.detail?.token || localStorage.getItem('token');
      if (updatedToken) {
        setToken(updatedToken);
      }
    };

    const handleSessionExpired = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener('smartroute:token-refreshed', handleTokenRefreshed);
    window.addEventListener('smartroute:session-expired', handleSessionExpired);

    const verifySession = async () => {
      let storedToken = localStorage.getItem('token');
      const storedRefreshToken = localStorage.getItem('refreshToken');

      // If stored token is expired, attempt refresh silently or clear stale session before sending doomed /auth/me request
      if (isJwtExpired(storedToken)) {
        if (storedRefreshToken && !isJwtExpired(storedRefreshToken)) {
          try {
            const res = await apiClient.post('/auth/refresh', { refreshToken: storedRefreshToken });
            const newToken = res.data?.data?.token;
            if (newToken) {
              localStorage.setItem('token', newToken);
              setToken(newToken);
              storedToken = newToken;
            } else {
              localStorage.removeItem('token');
              localStorage.removeItem('refreshToken');
              localStorage.removeItem('user');
              setUser(null);
              setToken(null);
              setIsLoading(false);
              return;
            }
          } catch {
            localStorage.removeItem('token');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
            setUser(null);
            setToken(null);
            setIsLoading(false);
            return;
          }
        } else if (storedToken || storedRefreshToken) {
          // Both access & refresh tokens missing or expired — clean up storage silently
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          setUser(null);
          setToken(null);
          setIsLoading(false);
          return;
        }
      }

      if (storedToken) {
        try {
          const res = await apiClient.get('/auth/me');
          if (res.data && res.data.data?.user) {
            setUser(res.data.data.user);
            localStorage.setItem('user', JSON.stringify(res.data.data.user));
            const latestToken = localStorage.getItem('token');
            if (latestToken) setToken(latestToken);
          }
        } catch (err: any) {
          // Only clear credentials if backend explicitly rejects with 401 Unauthorized
          if (err?.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
            setUser(null);
            setToken(null);
          } else {
            // Network glitch / device switching networks / offline - preserve cached user so session does not drop
            console.warn('Session verification encountered transient network or server error, preserving cached session:', err);
          }
        }
      }
      setIsLoading(false);
    };

    verifySession();

    return () => {
      window.removeEventListener('smartroute:token-refreshed', handleTokenRefreshed);
      window.removeEventListener('smartroute:session-expired', handleSessionExpired);
    };
  }, []);

  const login = async (identifier: string, password: string): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await apiClient.post('/auth/login', { email: identifier, password });
      const { token: receivedToken, refreshToken: receivedRefreshToken, user: receivedUser } =
        res.data.data;
      persistAuthSession(receivedToken, receivedRefreshToken, receivedUser);
      return receivedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const demoLogin = async (role: DemoShowcaseRole): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await apiClient.post('/auth/demo-login', { role });
      const { token: receivedToken, refreshToken: receivedRefreshToken, user: receivedUser } =
        res.data.data;
      persistAuthSession(receivedToken, receivedRefreshToken, receivedUser);
      return receivedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const getOtpProviders = async (): Promise<OtpProvidersStatus> => {
    const res = await apiClient.get('/auth/otp/providers');
    return res.data.data;
  };

  const sendOtp = async (payload: SendOtpPayload): Promise<SendOtpResult> => {
    const res = await apiClient.post('/auth/otp/send', payload);
    return res.data.data;
  };

  const verifyOtp = async (payload: VerifyOtpPayload): Promise<VerifyOtpResult> => {
    const res = await apiClient.post('/auth/otp/verify', payload);
    return res.data.data;
  };

  const loginWithOtp = async (payload: OtpLoginPayload): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await apiClient.post('/auth/otp/login', payload);
      const { token: receivedToken, refreshToken: receivedRefreshToken, user: receivedUser } =
        res.data.data;
      persistAuthSession(receivedToken, receivedRefreshToken, receivedUser);
      return receivedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: RegisterPayload): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await apiClient.post('/auth/register', payload);
      const { token: receivedToken, refreshToken: receivedRefreshToken, user: receivedUser } =
        res.data.data;
      persistAuthSession(receivedToken, receivedRefreshToken, receivedUser);
      return receivedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const googleLogin = async (
    credential: string,
    mode?: 'SIGN_IN' | 'REGISTER'
  ): Promise<User> => {
    setIsLoading(true);
    try {
      const res = await apiClient.post('/auth/google', { credential, mode });
      const { token: receivedToken, refreshToken: receivedRefreshToken, user: receivedUser } =
        res.data.data;
      persistAuthSession(receivedToken, receivedRefreshToken, receivedUser);
      return receivedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore logout errors
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      setUser(null);
      setToken(null);
    }
  };

  const isAdmin = user?.role === 'ADMIN';
  const isFleetManager = user?.role === 'FLEET_MANAGER';
  const isDriver = user?.role === 'DRIVER';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        demoLogin,
        getOtpProviders,
        sendOtp,
        verifyOtp,
        loginWithOtp,
        register,
        googleLogin,
        logout,
        isAdmin,
        isFleetManager,
        isDriver,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
