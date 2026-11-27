export type AuthRole = 'MANUFACTURER' | 'SHOPKEEPER' | 'CUSTOMER';

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  mobileNumber: string;
  role: AuthRole;
  companyName?: string | null;
  shopName?: string | null;
  shopAddress?: string | null;
  gstin?: string | null;
  mobileVerified: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface ManufacturerRegisterPayload {
  companyName: string;
  representativeName: string;
  email: string;
  mobileNumber: string;
  password: string;
  gstin?: string;
}

export interface ShopkeeperRegisterPayload {
  shopName: string;
  ownerName: string;
  email: string;
  mobileNumber: string;
  shopAddress: string;
  password: string;
  gstin?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
