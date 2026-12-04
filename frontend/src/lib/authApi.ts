import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  ManufacturerRegisterPayload,
  ShopkeeperRegisterPayload,
} from '../types/auth';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

async function handleAuthResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type');
  let data: any = null;

  if (contentType && contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = { message: text };
  }

  if (!res.ok) {
    const errorMessage = data?.message || data?.error || `Request failed with status ${res.status}`;
    throw new Error(errorMessage);
  }

  return data as T;
}

export async function loginApi(payload: LoginPayload): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: payload.email.trim(),
      password: payload.password,
    }),
  });
  return handleAuthResponse<AuthResponse>(res);
}

export async function registerManufacturerApi(
  payload: ManufacturerRegisterPayload,
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/manufacturer/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      companyName: payload.companyName.trim(),
      representativeName: payload.representativeName.trim(),
      email: payload.email.trim(),
      mobileNumber: payload.mobileNumber.trim(),
      password: payload.password,
      gstin: payload.gstin?.trim() || undefined,
    }),
  });
  return handleAuthResponse<AuthResponse>(res);
}

export async function registerShopkeeperApi(
  payload: ShopkeeperRegisterPayload,
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/shopkeeper/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      shopName: payload.shopName.trim(),
      ownerName: payload.ownerName.trim(),
      email: payload.email.trim(),
      mobileNumber: payload.mobileNumber.trim(),
      shopAddress: payload.shopAddress.trim(),
      password: payload.password,
      gstin: payload.gstin?.trim() || undefined,
    }),
  });
  return handleAuthResponse<AuthResponse>(res);
}

export async function requestShopkeeperLoginOtpApi(mobile: string): Promise<{
  challengeId: string;
  maskedMobile: string;
  expiresAt: string;
  demoOtp?: string;
}> {
  const res = await fetch(`${API_BASE_URL}/api/auth/shopkeeper/otp/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: mobile.trim() }),
  });
  return handleAuthResponse(res);
}

export async function verifyShopkeeperLoginOtpApi(
  challengeId: string,
  otpCode: string,
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/shopkeeper/otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, otpCode: otpCode.trim() }),
  });
  return handleAuthResponse<AuthResponse>(res);
}

export async function requestCustomerLoginOtpApi(mobile: string): ReturnType<typeof requestShopkeeperLoginOtpApi> {
  const res = await fetch(`${API_BASE_URL}/api/auth/customer/otp/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: mobile.trim() }),
  });
  return handleAuthResponse(res);
}

export async function verifyCustomerLoginOtpApi(challengeId: string, otpCode: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/customer/otp/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ challengeId, otpCode }),
  });
  return handleAuthResponse<AuthResponse>(res);
}

export async function getMeApi(token: string): Promise<AuthUser> {
  const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  return handleAuthResponse<AuthUser>(res);
}
