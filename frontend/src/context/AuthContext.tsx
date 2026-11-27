import React, { createContext, useContext, useState, type ReactNode } from 'react';
import type {
  AuthRole,
  AuthUser,
  LoginPayload,
  ManufacturerRegisterPayload,
  ShopkeeperRegisterPayload,
} from '../types/auth';
import {
  loginApi,
  registerManufacturerApi,
  registerShopkeeperApi,
} from '../lib/authApi';

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  registerManufacturer: (payload: ManufacturerRegisterPayload) => Promise<void>;
  registerShopkeeper: (payload: ShopkeeperRegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Store authentication token strictly in-memory (short-lived, non-persistent)
  // Refreshing the browser will securely require re-authentication as requested.
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const login = async (payload: LoginPayload) => {
    const res = await loginApi(payload);
    setToken(res.token);
    setUser(res.user);
  };

  const registerManufacturer = async (payload: ManufacturerRegisterPayload) => {
    const res = await registerManufacturerApi(payload);
    setToken(res.token);
    setUser(res.user);
  };

  const registerShopkeeper = async (payload: ShopkeeperRegisterPayload) => {
    const res = await registerShopkeeperApi(payload);
    setToken(res.token);
    setUser(res.user);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        login,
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
