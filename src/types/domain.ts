export type UserRole = 'manufacturer' | 'shopkeeper' | 'customer';

export type ProductCategory = 'electronic' | 'durable';

export type ElectronicRegistrationChannel = 'shopkeeper_assisted';

export interface ElectronicProduct {
  id: string;
  qrCode: string;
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
  createdAt: string;
  status: 'unregistered' | 'registered';
  registeredVia?: ElectronicRegistrationChannel;
  shopkeeperMobile?: string;
  shopkeeperName?: string;
  customerMobile?: string;
  customerName?: string;
  purchaseDate?: string;
  warrantyExpiryDate?: string;
  warrantyCardNumber?: string;
  otpVerifiedAt?: string;
  consentTimestamp?: string;
}

export interface BatchUnitQr {
  id: string;
  qrCode: string;
  unitIndex: number;
  createdAt: string;
}

export interface DurableBatch {
  id: string;
  qrCode: string;
  productName: string;
  brand: string;
  productType: string;
  sku: string;
  batchNumber: string;
  manufacturerName: string;
  manufacturingDate: string;
  expiryDate: string;
  initialQuantity: number;
  remainingQuantity: number;
  lowStockThreshold: number;
  unitLabel: string;
  unitQrCodes: BatchUnitQr[];
  createdAt: string;
  status: 'at_manufacturer' | 'in_shopkeeper_inventory';
  shopkeeperMobile?: string;
  shopkeeperName?: string;
  linkedAt?: string;
  otpVerifiedAt?: string;
  consentTimestamp?: string;
}

export type NotificationType =
  | 'warranty_expiring'
  | 'warranty_expired'
  | 'batch_expiring'
  | 'batch_expired'
  | 'low_stock'
  | 'out_of_stock';

export interface AppNotification {
  id: string;
  recipientRole: 'shopkeeper' | 'customer';
  recipientMobile: string;
  category: ProductCategory;
  type: NotificationType;
  severity: 'warning' | 'critical';
  title: string;
  message: string;
  targetId: string;
  daysRemaining?: number;
  remainingQuantity?: number;
  createdAt: string;
  read: boolean;
}

export interface QrLookupResult {
  found: boolean;
  category?: ProductCategory;
  matchType?: 'electronic_unit' | 'durable_batch' | 'durable_unit';
  electronicProduct?: ElectronicProduct;
  durableBatch?: DurableBatch;
  matchedUnitQr?: BatchUnitQr;
  error?: string;
}

export interface OtpChallengeResponse {
  challengeId: string;
  maskedMobile: string;
  expiresAt: string;
  demoOtp: string;
}

export interface RegistryStateResponse {
  electronics: ElectronicProduct[];
  batches: DurableBatch[];
  notifications: AppNotification[];
  knownShopkeepers: { mobile: string; name: string }[];
  knownCustomers: { mobile: string; name: string }[];
  serverDate: string;
}
