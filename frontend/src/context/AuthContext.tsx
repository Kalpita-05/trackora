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
  token: string | null;
  isAuthenticated: boolean;
  restoringSession: boolean;
  loginCustomerWithOtp: (challengeId: string, otpCode: string) => Promise<void>;
  login: (payload: LoginPayload) => Promise<void>;
  loginShopkeeperWithOtp: (challengeId: string, otpCode: string) => Promise<void>;
  requestShopkeeperLoginOtp: (mobile: string) => Promise<{
    challengeId: string;
    maskedMobile: string;
    expiresAt: string;
    demoOtp?: string;
  }>;
  registerManufacturer: (payload: ManufacturerRegisterPayload) => Promise<void>;
  registerShopkeeper: (payload: ShopkeeperRegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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
    }).catch(() => {
      if (active) sessionStorage.removeItem(key);
    }).finally(() => {
      if (active) setRestoringSession(false);
    });
    return () => { active = false; };
  }, []);

  const startSession = (res: AuthResponse) => {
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

  const login = async (payload: LoginPayload) => {
    startSession(await loginApi(payload));
  };

  const loginShopkeeperWithOtp = async (challengeId: string, otpCode: string) => {
    startSession(await verifyShopkeeperLoginOtpApi(challengeId, otpCode));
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

  const registerShopkeeper = async (payload: ShopkeeperRegisterPayload) => {
    startSession(await registerShopkeeperApi(payload));
  };

  const logout = () => {
    const session = persistentSessions.find(({ role }) => role === user?.role);
    if (session) sessionStorage.removeItem(session.key);
    globalToken = null;
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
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
