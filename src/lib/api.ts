import type {
  DurableBatch,
  ElectronicProduct,
  ElectronicRegistrationChannel,
  OtpChallengeResponse,
  QrLookupResult,
  RegistryStateResponse,
} from '../types/domain';

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchRegistryState(): Promise<RegistryStateResponse> {
  const res = await fetch('/api/state');
  return handleResponse<RegistryStateResponse>(res);
}

export async function createElectronicGadget(payload: {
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
}): Promise<{ product: ElectronicProduct; state: RegistryStateResponse }> {
  const res = await fetch('/api/manufacturer/electronics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function createDurableBatch(payload: {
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
  generateUnitQrCount: number;
}): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  const res = await fetch('/api/manufacturer/batches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function generateAdditionalBatchUnitQrs(
  batchId: string,
  count: number,
): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  const res = await fetch(`/api/manufacturer/batches/${encodeURIComponent(batchId)}/unit-qr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ count }),
  });
  return handleResponse(res);
}

export async function lookupQrPayload(qrCode: string): Promise<QrLookupResult> {
  const res = await fetch('/api/qr/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ qrCode }),
  });
  return handleResponse(res);
}

export async function requestOtp(payload: {
  mobile: string;
  purpose: 'electronic_registration' | 'batch_linking';
  targetId: string;
  consentAccepted: boolean;
  consentText: string;
}): Promise<OtpChallengeResponse> {
  const res = await fetch('/api/otp/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function verifyOtpElectronic(payload: {
  challengeId: string;
  otpCode: string;
  productId: string;
  customerMobile: string;
  customerName?: string;
  registeredVia: ElectronicRegistrationChannel;
  shopkeeperMobile?: string;
  shopkeeperName?: string;
}): Promise<{ product: ElectronicProduct; state: RegistryStateResponse }> {
  const res = await fetch('/api/otp/verify-electronic', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function verifyOtpBatch(payload: {
  challengeId: string;
  otpCode: string;
  batchId: string;
  shopkeeperMobile: string;
  shopkeeperName?: string;
}): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  const res = await fetch('/api/otp/verify-batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function updateBatchRemainingStock(
  batchId: string,
  remainingQuantity: number,
): Promise<{ batch: DurableBatch; state: RegistryStateResponse }> {
  const res = await fetch(`/api/shopkeeper/batches/${encodeURIComponent(batchId)}/stock`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ remainingQuantity }),
  });
  return handleResponse(res);
}

export async function markNotificationAsRead(id: string): Promise<{ state: RegistryStateResponse }> {
  const res = await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'POST',
  });
  return handleResponse(res);
}

export async function markAllNotificationsAsRead(ids: string[]): Promise<{ state: RegistryStateResponse }> {
  const res = await fetch('/api/notifications/mark-all-read', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
  return handleResponse(res);
}

export async function resetDemoData(): Promise<RegistryStateResponse> {
  const res = await fetch('/api/reset-demo', { method: 'POST' });
  return handleResponse(res);
}
