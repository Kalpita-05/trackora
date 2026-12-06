/**
 * api.ts — Authenticated API calls to the Spring Boot backend.
 *
 * All functions automatically attach the JWT from AuthContext (via apiFetch),
 * or can take an optional `token` override.
 * The Vite dev proxy forwards /api/* to http://localhost:8080 so no base URL
 * is needed here. In production the SPA and the API are served from the same origin.
 */

import { apiFetch } from './apiFetch';
import type {
  DurableBatch,
  ElectronicProduct,
  ElectronicRegistrationChannel,
  OtpChallengeResponse,
  QrLookupResult,
  RegistryStateResponse,
} from '../types/domain';

// ---------------------------------------------------------------------------
// Registry state — returns only the caller's own records (filtered server-side
// by the userId in the JWT).
// ---------------------------------------------------------------------------
export async function fetchRegistryState(token?: string): Promise<RegistryStateResponse> {
  return apiFetch<RegistryStateResponse>('/api/state', {}, token);
}

// ---------------------------------------------------------------------------
// Manufacturer endpoints
// ---------------------------------------------------------------------------
export async function createElectronicGadget(
  payload: {
    name: string;
    brand: string;
    modelNumber: string;
    sku: string;
    serialNumber: string;
    manufacturerName: string;
    manufacturingFacility: string;
    manufacturingDate: string;
    warrantyMonths: number;
    coverageType: string;
    warrantyTerms: string;
  },
  token?: string,
): Promise<{ product: ElectronicProduct; state: RegistryStateResponse }> {
  return apiFetch('/api/manufacturer/electronics', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export async function createDurableBatch(
  payload: {
    productName: string;
    brand: string;
    productType: string;
    sku: string;
    batchNumber: string;
    manufacturerName: string;
    manufacturingDate: string;
    expiryDate: string;
    initialQuantity: number;
    lowStockThreshold: number;
    unitLabel: string;
    generateUnitQrCount?: number;
  },
  token?: string,
): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  return apiFetch('/api/manufacturer/batches', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export async function generateAdditionalBatchUnitQrs(
  batchId: string,
  count: number,
  token?: string,
): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  return apiFetch(`/api/manufacturer/batches/${encodeURIComponent(batchId)}/unit-qr`, {
    method: 'POST',
    body: JSON.stringify({ count }),
  }, token);
}

// ---------------------------------------------------------------------------
// QR lookup — extracts the id from a scanned URL or bare id string.
// ---------------------------------------------------------------------------
export async function lookupQrPayload(idOrUrl: string, token?: string, serialNumber?: string): Promise<QrLookupResult> {
  const id = extractIdFromUrl(idOrUrl);
  return apiFetch('/api/qr/lookup', {
    method: 'POST',
    body: JSON.stringify({ id, qrCode: idOrUrl, serialNumber }),
  }, token);
}

/** Pull the last path segment out of a URL, or return the string as-is. */
export function extractIdFromUrl(raw: string): string {
  try {
    const url = new URL(raw.trim());
    const segments = url.pathname.replace(/\/+$/, '').split('/');
    return segments[segments.length - 1] || raw.trim();
  } catch {
    return raw.trim();
  }
}

// ---------------------------------------------------------------------------
// OTP flow
// ---------------------------------------------------------------------------
export async function requestOtp(
  payload: {
    mobile: string;
    purpose: 'electronic_registration' | 'batch_linking';
    targetId: string;
    consentAccepted: boolean;
    consentText: string;
  },
  token?: string,
): Promise<OtpChallengeResponse> {
  return apiFetch('/api/otp/request', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export async function verifyOtpElectronic(
  payload: {
    challengeId: string;
    otpCode: string;
    productId?: string;
    unitId?: string;
    customerMobile: string;
    customerName?: string;
    registeredVia?: ElectronicRegistrationChannel;
    shopkeeperMobile?: string;
    shopkeeperName?: string;
  },
  token?: string,
): Promise<{ product: ElectronicProduct; state: RegistryStateResponse }> {
  return apiFetch('/api/otp/verify-electronic', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export async function verifyOtpBatch(
  payload: {
    challengeId: string;
    otpCode: string;
    batchId: string;
    shopkeeperMobile: string;
    shopkeeperName?: string;
  },
  token?: string,
): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  return apiFetch('/api/otp/verify-batch', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

// ---------------------------------------------------------------------------
// Shopkeeper: batch claim & stock updates
// ---------------------------------------------------------------------------
export async function claimBatch(
  batchId: string,
  payload: { consentAccepted: boolean; consentText: string },
  token?: string,
): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  return apiFetch(`/api/shopkeeper/batches/${encodeURIComponent(batchId)}/claim`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export async function adjustBatchStock(
  batchId: string,
  delta: number,
  token?: string,
): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  return apiFetch(`/api/shopkeeper/batches/${encodeURIComponent(batchId)}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ delta }),
  }, token);
}

export async function updateBatchRemainingStock(
  batchId: string,
  remainingQuantity: number,
  token?: string,
): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  return apiFetch(`/api/shopkeeper/batches/${encodeURIComponent(batchId)}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ remainingQuantity }),
  }, token);
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export async function markNotificationAsRead(
  id: string,
  token?: string,
): Promise<{ state: RegistryStateResponse }> {
  return apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'POST',
  }, token);
}

export async function markAllNotificationsAsRead(
  ids: string[],
  token?: string,
): Promise<{ state: RegistryStateResponse }> {
  return apiFetch('/api/notifications/mark-all-read', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  }, token);
}
