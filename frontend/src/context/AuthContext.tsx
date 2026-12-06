import { parseShopkeeperCategory, shopkeeperPath, type ShopkeeperCategory } from '../lib/shopkeeperCategory';
import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  ManufacturerRegisterPayload,
  ShopkeeperRegisterPayload,
} from '../types/auth';
import {
  loginApi,
  registerManufacturerApi,
  registerShopkeeperApi,
  requestShopkeeperLoginOtpApi,
  verifyShopkeeperLoginOtpApi,
  getMeApi,
  verifyCustomerLoginOtpApi,
} from '../lib/authApi';

interface AuthContextType {
  user: AuthUser | null;
  shopkeeperCategory: ShopkeeperCategory | null;
  chooseShopkeeperCategory: (category: ShopkeeperCategory) => void;
  token: string | null;
  isAuthenticated: boolean;
  restoringSession: boolean;
  loginCustomerWithOtp: (challengeId: string, otpCode: string) => Promise<void>;
  login: (payload: LoginPayload, category?: ShopkeeperCategory) => Promise<void>;
  loginShopkeeperWithOtp: (challengeId: string, otpCode: string, category: ShopkeeperCategory) => Promise<void>;
  requestShopkeeperLoginOtp: (mobile: string) => Promise<{
    challengeId: string;
    maskedMobile: string;
    expiresAt: string;
    demoOtp?: string;
  }>;
  registerManufacturer: (payload: ManufacturerRegisterPayload) => Promise<void>;
  registerShopkeeper: (payload: ShopkeeperRegisterPayload, category: ShopkeeperCategory) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const categoryKey = 'trackora.shopkeeperCategory';

let globalToken: string | null = null;
const persistentSessions = [
  { role: 'CUSTOMER', key: 'trackora.customerToken' },
  { role: 'SHOPKEEPER', key: 'trackora.shopkeeperToken' },
] as const;

function readSavedSession() {
  for (const session of persistentSessions) {
    const token = sessionStorage.getItem(session.key);
    if (token) return { ...session, token };
  }
  return null;
}

export function getGlobalToken(): string | null {
  return globalToken;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [shopkeeperCategory, setShopkeeperCategory] = useState<ShopkeeperCategory | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [restoringSession, setRestoringSession] = useState(() => !!readSavedSession());

  useEffect(() => {
    const savedSession = readSavedSession();
    if (!savedSession) return;
    const { token: savedToken, key, role } = savedSession;
    let active = true;
    getMeApi(savedToken).then((profile) => {
      if (!active) return;
      if (profile.role !== role) {
        sessionStorage.removeItem(key);
        return;
      }
      globalToken = savedToken;
      setToken(savedToken);
      setUser(profile);
      if (role === 'SHOPKEEPER') {
        setShopkeeperCategory(parseShopkeeperCategory(sessionStorage.getItem(categoryKey)));
      }
    }).catch(() => {
      if (active) sessionStorage.removeItem(key);
    }).finally(() => {
      if (active) setRestoringSession(false);
    });
    return () => { active = false; };
  }, []);

  const saveCategory = (category: ShopkeeperCategory | null) => {
    if (category) sessionStorage.setItem(categoryKey, category);
    else sessionStorage.removeItem(categoryKey);
    setShopkeeperCategory(category);
  };

  const chooseShopkeeperCategory = (category: ShopkeeperCategory) => {
    if (user?.role !== 'SHOPKEEPER' || shopkeeperCategory) return;
    window.history.replaceState(null, '', shopkeeperPath(category, 'overview'));
    saveCategory(category);
  };

  const startSession = (res: AuthResponse, category?: ShopkeeperCategory) => {
    saveCategory(res.user.role === 'SHOPKEEPER' ? category ?? null : null);
    const session = persistentSessions.find(({ role }) => role === res.user.role);
    if (session) sessionStorage.setItem(session.key, res.token);
    globalToken = res.token;
    setToken(res.token);
    setUser(res.user);
  };

  const loginCustomerWithOtp = async (challengeId: string, otpCode: string) => {
    const res = await verifyCustomerLoginOtpApi(challengeId, otpCode);
    if (res.user.role !== 'CUSTOMER') throw new Error('Customer sign-in failed.');
    startSession(res);
  };

  const login = async (payload: LoginPayload, category?: ShopkeeperCategory) => {
    startSession(await loginApi(payload), category);
  };

  const loginShopkeeperWithOtp = async (challengeId: string, otpCode: string, category: ShopkeeperCategory) => {
    startSession(await verifyShopkeeperLoginOtpApi(challengeId, otpCode), category);
  };

  const requestShopkeeperLoginOtp = async (mobile: string) => {
    return await requestShopkeeperLoginOtpApi(mobile);
  };

  const registerManufacturer = async (payload: ManufacturerRegisterPayload) => {
    const res = await registerManufacturerApi(payload);
    globalToken = res.token;
    setToken(res.token);
    setUser(res.user);
  };

  const registerShopkeeper = async (payload: ShopkeeperRegisterPayload, category: ShopkeeperCategory) => {
    startSession(await registerShopkeeperApi(payload), category);
  };

  const logout = () => {
    const session = persistentSessions.find(({ role }) => role === user?.role);
    if (session) sessionStorage.removeItem(session.key);
    saveCategory(null);
    if (user?.role === 'SHOPKEEPER') window.history.replaceState(null, '', '/shopkeeper');
    globalToken = null;
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        shopkeeperCategory,
        chooseShopkeeperCategory,
        token,
        isAuthenticated: !!token && !!user,
        restoringSession,
        loginCustomerWithOtp,
        login,
        loginShopkeeperWithOtp,
        requestShopkeeperLoginOtp,
        registerManufacturer,
        registerShopkeeper,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
