import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  alwaysRequireLogin: boolean;
  setAlwaysRequireLogin: (require: boolean) => void;
  login: (username: string, password: string, rememberMe?: boolean, enrollOwnerDevice?: boolean) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  canAccess: (allowedRoles: UserRole[]) => boolean;
  switchDemoUser: (role: UserRole) => Promise<void>;
  updateUserOptimistic: (updates: Partial<User>) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

import {
  clearExplicitOwnerSignOut,
  enrollCurrentOwnerDevice,
  markExplicitOwnerSignOut,
  purgeLegacyUntrustedOwnerFlags,
  saveTrustedOwnerUsername
} from '../utils/trustedOwnerDevice';

const STORAGE_KEY_USER = 'success_v7_user';
const STORAGE_KEY_TOKEN = 'success_v7_token';
const STORAGE_KEY_ALWAYS_ASK_LOGIN = 'nagah_always_ask_login_v2';
const STORAGE_KEY_SAVED_USERNAME = 'nagah_saved_username';
const STORAGE_KEY_LAST_PORTAL = 'nagah_last_portal';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [alwaysRequireLogin, setAlwaysRequireLoginState] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_ALWAYS_ASK_LOGIN);
    return saved === 'true'; // Default to false so installed app/browser remembers admin login automatically
  });

  const setAlwaysRequireLogin = (require: boolean) => {
    setAlwaysRequireLoginState(require);
    localStorage.setItem(STORAGE_KEY_ALWAYS_ASK_LOGIN, require ? 'true' : 'false');
  };

  useEffect(() => {
    try {
      // Check sessionStorage first, then fallback to localStorage so multiple browser tabs stay logged in
      const sessionUser = sessionStorage.getItem(STORAGE_KEY_USER);
      const sessionToken = sessionStorage.getItem(STORAGE_KEY_TOKEN);
      const storedUser = localStorage.getItem(STORAGE_KEY_USER);
      const storedToken = localStorage.getItem(STORAGE_KEY_TOKEN);

      const targetUser = sessionUser || storedUser;
      const targetToken = sessionToken || storedToken;

      // Reject & purge legacy unsigned/mock tokens so users receive a real HMAC-SHA256 signed token
      const isValidSignedToken = (tok: string | null) =>
        Boolean(tok && tok.startsWith('nagah_v1.') && tok.split('.').length === 3);

      if (targetUser && targetToken && isValidSignedToken(targetToken)) {
        let parsed = JSON.parse(targetUser);
        if (parsed.role === 'admin') parsed.role = 'super_admin';
        setUser(parsed);
        setToken(targetToken);
        if (!sessionUser) {
          try {
            sessionStorage.setItem(STORAGE_KEY_USER, targetUser);
            sessionStorage.setItem(STORAGE_KEY_TOKEN, targetToken);
          } catch {}
        }
      } else if (targetToken && !isValidSignedToken(targetToken)) {
        localStorage.removeItem(STORAGE_KEY_USER);
        localStorage.removeItem(STORAGE_KEY_TOKEN);
        sessionStorage.removeItem(STORAGE_KEY_USER);
        sessionStorage.removeItem(STORAGE_KEY_TOKEN);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Multi-tab real-time sync & automatic cleanup of rejected/expired sessions
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_USER) {
        if (e.newValue) {
          try {
            const parsed = JSON.parse(e.newValue);
            setUser(parsed);
          } catch {}
        } else {
          setUser(null);
          setToken(null);
        }
      }
    };
    const handleAuthExpired = () => {
      setUser(null);
      setToken(null);
      localStorage.removeItem(STORAGE_KEY_USER);
      localStorage.removeItem(STORAGE_KEY_TOKEN);
      sessionStorage.removeItem(STORAGE_KEY_USER);
      sessionStorage.removeItem(STORAGE_KEY_TOKEN);
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('nagah_auth_expired', handleAuthExpired);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('nagah_auth_expired', handleAuthExpired);
    };
  }, []);

  // Optimistic User Update with Background Sync and Rollback
  const updateUserOptimistic = async (updates: Partial<User>): Promise<boolean> => {
    if (!user) return false;
    const previousUser = { ...user };
    const optimisticUser = { ...user, ...updates };

    // 1. Instant local UI update
    setUser(optimisticUser);
    try {
      const userStr = JSON.stringify(optimisticUser);
      localStorage.setItem(STORAGE_KEY_USER, userStr);
      sessionStorage.setItem(STORAGE_KEY_USER, userStr);
    } catch {}

    // 2. Background sync to Server & Firebase
    try {
      await api.updateUser(user.id, updates);
      return true;
    } catch (err) {
      console.warn('[AuthContext] Background sync failed, rolling back:', err);
      // Rollback to previous state on failure
      setUser(previousUser);
      try {
        const prevStr = JSON.stringify(previousUser);
        localStorage.setItem(STORAGE_KEY_USER, prevStr);
        sessionStorage.setItem(STORAGE_KEY_USER, prevStr);
      } catch {}
      return false;
    }
  };

  const login = async (
    username: string,
    password: string,
    rememberMe: boolean = true,
    enrollOwnerDevice: boolean = false
  ): Promise<{ success: boolean; message?: string }> => {
    const cleanU = username.trim().toLowerCase();
    const cleanP = password.trim();

    if (!cleanU || !cleanP) {
      return { success: false, message: 'يرجى إدخال اسم المستخدم وكلمة المرور' };
    }

    try {
      const res = await api.login({ username: cleanU, password: cleanP });
      if (res.success && res.user && res.token) {
        clearExplicitOwnerSignOut();
        try {
          sessionStorage.removeItem('nagah_explicit_home_visit');
        } catch {}
        setUser(res.user);
        setToken(res.token);

        // Remove legacy blanket flag so non-owner devices never bypass the 5-tap corridor
        try {
          localStorage.removeItem('nagah_admin_trusted_device');
        } catch {}

        if (enrollOwnerDevice && res.user.role === 'super_admin') {
          await enrollCurrentOwnerDevice(res.token, username.trim()).catch(() => {});
        }
        saveTrustedOwnerUsername(username.trim());

        if (rememberMe && !alwaysRequireLogin) {
          localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(res.user));
          localStorage.setItem(STORAGE_KEY_TOKEN, res.token);
          localStorage.setItem(STORAGE_KEY_LAST_PORTAL, 'admin');
          sessionStorage.setItem(STORAGE_KEY_USER, JSON.stringify(res.user));
          sessionStorage.setItem(STORAGE_KEY_TOKEN, res.token);
        } else {
          sessionStorage.setItem(STORAGE_KEY_USER, JSON.stringify(res.user));
          sessionStorage.setItem(STORAGE_KEY_TOKEN, res.token);
          localStorage.removeItem(STORAGE_KEY_USER);
          localStorage.removeItem(STORAGE_KEY_TOKEN);
        }

        return { success: true };
      }
      return { success: false, message: (res as any)?.error || 'اسم المستخدم أو كلمة المرور غير صحيحة' };
    } catch (err: any) {
      const rawMsg = err?.message || '';
      const errMsg = rawMsg.includes('405')
        ? 'الخادم غير متاح حالياً للتحقق من الدخول. يرجى المحاولة بعد قليل.'
        : (rawMsg || 'اسم المستخدم أو كلمة المرور غير صحيحة');
      return { success: false, message: errMsg };
    }
  };

  const logout = () => {
    try {
      window.dispatchEvent(new Event('nagah-before-logout'));
    } catch {}
    markExplicitOwnerSignOut();
    purgeLegacyUntrustedOwnerFlags();
    setUser(null);
    setToken(null);
    localStorage.removeItem(STORAGE_KEY_USER);
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    sessionStorage.removeItem(STORAGE_KEY_USER);
    sessionStorage.removeItem(STORAGE_KEY_TOKEN);
    if (localStorage.getItem(STORAGE_KEY_LAST_PORTAL) === 'admin') {
      localStorage.removeItem(STORAGE_KEY_LAST_PORTAL);
    }
    try {
      window.dispatchEvent(new CustomEvent('nagah-navigate', { detail: { view: 'public_home' } }));
    } catch {}
  };

  const canAccess = (allowedRoles: UserRole[]): boolean => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    return allowedRoles.includes(user.role);
  };

  const switchDemoUser = async (role: UserRole) => {
    try {
      const currentRole = user?.role || 'trainee';
      const checkRes = await api.secureSwitchRole(currentRole, role);
      if (!checkRes.allowed) {
        console.warn('[AuthContext] Role switch denied:', checkRes.error);
        return;
      }

      const users = await api.getUsers();
      const match = users.find(u => u.role === role && u.status === 'active');
      if (match) {
        setUser(match);
        sessionStorage.setItem(STORAGE_KEY_USER, JSON.stringify(match));
        if (localStorage.getItem(STORAGE_KEY_USER)) {
          localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(match));
        }
      }
    } catch (err: any) {
      console.error('[AuthContext] Role switch verification failed:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!user, isLoading, alwaysRequireLogin, setAlwaysRequireLogin, login, logout, canAccess, switchDemoUser, updateUserOptimistic }}>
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
