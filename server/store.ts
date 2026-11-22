import fs from 'node:fs';
import path from 'node:path';
import type {
  AppNotification,
  BatchUnitQr,
  DurableBatch,
  ElectronicProduct,
  ElectronicRegistrationChannel,
  QrLookupResult,
  RegistryStateResponse,
} from '../src/types/domain.ts';

export interface OtpChallengeRecord {
  challengeId: string;
  mobile: string;
  purpose: 'electronic_registration' | 'batch_linking';
  targetId: string;
  code: string;
  consentAccepted: boolean;
  consentText: string;
  createdAt: string;
  expiresAt: string;
  verified: boolean;
}

interface PersistedDatabase {
  electronics: ElectronicProduct[];
  batches: DurableBatch[];
  readNotificationIds: string[];
  otpChallenges: OtpChallengeRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'registry.json');

function formatDateOffset(daysFromToday: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
}

export function addMonthsToDate(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, d));
  return target.toISOString().slice(0, 10);
}

export function daysUntilDate(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function normalizeMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length > 10 && digits.startsWith('91')) {
    const local = digits.slice(2, 12);
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  }
  return mobile.trim();
}

export function maskMobile(mobile: string): string {
  const normalized = normalizeMobile(mobile);
  if (normalized.length < 6) return normalized;
  return `${normalized.slice(0, 4)}••••${normalized.slice(-4)}`;
}

function createInitialSeed(): PersistedDatabase {
  const todayStr = formatDateOffset(0);

  const electronics: ElectronicProduct[] = [
    {
      id: 'ELC-2026-1041',
      qrCode: 'VERICHAIN:ELC:ELC-2026-1041',
      name: 'AeroPulse Noise-Cancelling Headphones',
      brand: 'Kinetix Audio',
      modelNumber: 'KX-ANC-900',
      sku: 'KX-900-BLK',
      serialNumber: 'SN-KX900-88412',
      manufacturerName: 'Kinetix Precision Electronics',
      manufacturingFacility: 'Bengaluru Assembly Unit B',
      manufacturingDate: formatDateOffset(-365),
      warrantyMonths: 12,
      coverageType: 'Comprehensive Driver, Battery & Logic Board',
      warrantyTerms:
        'Covers manufacturing defects, ANC microphone module failures, and battery capacity drop below 75% within 12 months of retail activation.',
      createdAt: new Date(Date.now() - 86400000 * 355).toISOString(),
      status: 'registered',
      registeredVia: 'shopkeeper_assisted',
      shopkeeperMobile: '+91 98201 44110',
      shopkeeperName: 'Metro Digital Appliances',
      customerMobile: '+91 98765 43210',
      customerName: 'Aarav Kulkarni',
      purchaseDate: formatDateOffset(-351),
      warrantyExpiryDate: formatDateOffset(14),
      warrantyCardNumber: 'WC-KX-2026-1041',
      otpVerifiedAt: new Date(Date.now() - 86400000 * 351).toISOString(),
      consentTimestamp: new Date(Date.now() - 86400000 * 351).toISOString(),
    },
    {
      id: 'ELC-2026-1042',
      qrCode: 'VERICHAIN:ELC:ELC-2026-1042',
      name: 'VoltEdge 65W GaN Workstation Charger',
      brand: 'VoltEdge',
      modelNumber: 'VE-GAN-65P',
      sku: 'VE-65P-WHT',
      serialNumber: 'SN-VE65-40291',
      manufacturerName: 'VoltEdge Power Systems',
      manufacturingFacility: 'Chennai Tech Park Line 4',
      manufacturingDate: formatDateOffset(-355),
      warrantyMonths: 12,
      coverageType: 'Replacement Warranty (Carry-In)',
      warrantyTerms:
        'Full unit replacement against thermal shutdown faults, USB-C PD controller failure, or surge protection wear within 12 months.',
      createdAt: new Date(Date.now() - 86400000 * 345).toISOString(),
      status: 'registered',
      registeredVia: 'shopkeeper_assisted',
      shopkeeperMobile: '+91 98201 44110',
      shopkeeperName: 'Metro Digital Appliances',
      customerMobile: '+91 98765 43210',
      customerName: 'Aarav Kulkarni',
      purchaseDate: formatDateOffset(-340),
      warrantyExpiryDate: formatDateOffset(25),
      warrantyCardNumber: 'WC-VE-2026-1042',
      otpVerifiedAt: new Date(Date.now() - 86400000 * 340).toISOString(),
      consentTimestamp: new Date(Date.now() - 86400000 * 340).toISOString(),
    },
    {
      id: 'ELC-2026-1043',
      qrCode: 'VERICHAIN:ELC:ELC-2026-1043',
      name: 'LumixPro 27" 4K IPS Reference Monitor',
      brand: 'LumixPro',
      modelNumber: 'LP-274K-R2',
      sku: 'LP-274K-SLV',
      serialNumber: 'SN-LP27-99104',
      manufacturerName: 'LumixPro Display Corp',
      manufacturingFacility: 'Pune Optics Plant 1',
      manufacturingDate: formatDateOffset(-90),
      warrantyMonths: 24,
      coverageType: 'On-Site Panel & Backlight Warranty',
      warrantyTerms:
        'Zero bright-dot panel guarantee and on-site power board service for 24 months from customer OTP verification date.',
      createdAt: new Date(Date.now() - 86400000 * 80).toISOString(),
      status: 'registered',
      registeredVia: 'shopkeeper_assisted',
      shopkeeperMobile: '+91 98201 44110',
      shopkeeperName: 'Metro Digital Appliances',
      customerMobile: '+91 99104 77820',
      customerName: 'Meera Deshmukh',
      purchaseDate: formatDateOffset(-45),
      warrantyExpiryDate: addMonthsToDate(formatDateOffset(-45), 24),
      warrantyCardNumber: 'WC-LP-2026-1043',
      otpVerifiedAt: new Date(Date.now() - 86400000 * 45).toISOString(),
      consentTimestamp: new Date(Date.now() - 86400000 * 45).toISOString(),
    },
    {
      id: 'ELC-2026-1044',
      qrCode: 'VERICHAIN:ELC:ELC-2026-1044',
      name: 'ChronoFit S4 Titanium Smartwatch',
      brand: 'ChronoFit',
      modelNumber: 'CF-S4-TI',
      sku: 'CF-S4TI-44',
      serialNumber: 'SN-CFS4-77310',
      manufacturerName: 'ChronoFit Wearables Ltd',
      manufacturingFacility: 'Hyderabad Micro-Assembly',
      manufacturingDate: formatDateOffset(-18),
      warrantyMonths: 18,
      coverageType: 'Comprehensive Sensor & Sapphire Glass',
      warrantyTerms:
        'Covers optical heart-rate array, AMOLED assembly, and 5ATM water-resistance seals for 18 months from activation.',
      createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
      status: 'unregistered',
    },
    {
      id: 'ELC-2026-1045',
      qrCode: 'VERICHAIN:ELC:ELC-2026-1045',
      name: 'ThermoSense Smart Air Purifier H13',
      brand: 'ThermoSense',
      modelNumber: 'TS-H13-PRO',
      sku: 'TS-H13-GRY',
      serialNumber: 'SN-TSH13-55209',
      manufacturerName: 'ThermoSense Climate Tech',
      manufacturingFacility: 'Noida CleanTech Plant',
      manufacturingDate: formatDateOffset(-10),
      warrantyMonths: 24,
      coverageType: 'Motor & Laser Particle Sensor Coverage',
      warrantyTerms:
        'Covers brushless DC fan motor, PM2.5 laser optical sensor, and Wi-Fi telemetry module for 24 months. Consumable HEPA filters excluded.',
      createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
      status: 'unregistered',
    },
  ];

  const batches: DurableBatch[] = [
    {
      id: 'BAT-2026-301',
      qrCode: 'VERICHAIN:BAT:BAT-2026-301',
      productName: 'ImmunoShield Vitamin D3 + K2 Softgels (60s)',
      brand: 'VedaBio Nutrition',
      productType: 'Nutraceuticals & Supplements',
      sku: 'VB-D3K2-60',
      batchNumber: 'VB-B26-0914',
      manufacturerName: 'VedaBio Formulations',
      manufacturingDate: formatDateOffset(-345),
      expiryDate: formatDateOffset(16),
      initialQuantity: 80,
      remainingQuantity: 28,
      lowStockThreshold: 15,
      unitLabel: 'bottles',
      unitQrCodes: [
        {
          id: 'BAT-2026-301-U001',
          qrCode: 'VERICHAIN:UNIT:BAT-2026-301:U001',
          unitIndex: 1,
          createdAt: new Date(Date.now() - 86400000 * 300).toISOString(),
        },
        {
          id: 'BAT-2026-301-U002',
          qrCode: 'VERICHAIN:UNIT:BAT-2026-301:U002',
          unitIndex: 2,
          createdAt: new Date(Date.now() - 86400000 * 300).toISOString(),
        },
      ],
      createdAt: new Date(Date.now() - 86400000 * 340).toISOString(),
      status: 'in_shopkeeper_inventory',
      shopkeeperMobile: '+91 98201 44110',
      shopkeeperName: 'Metro Digital Appliances',
      linkedAt: new Date(Date.now() - 86400000 * 280).toISOString(),
      otpVerifiedAt: new Date(Date.now() - 86400000 * 280).toISOString(),
      consentTimestamp: new Date(Date.now() - 86400000 * 280).toISOString(),
    },
    {
      id: 'BAT-2026-302',
      qrCode: 'VERICHAIN:BAT:BAT-2026-302',
      productName: 'HydraElectrolyte Oral Rehydration Sachets (20-Pack)',
      brand: 'MedPure Labs',
      productType: 'Healthcare Consumables',
      sku: 'MP-ORS-20',
      batchNumber: 'MP-B26-4410',
      manufacturerName: 'MedPure Clinical Pvt Ltd',
      manufacturingDate: formatDateOffset(-120),
      expiryDate: formatDateOffset(195),
      initialQuantity: 100,
      remainingQuantity: 9,
      lowStockThreshold: 20,
      unitLabel: 'boxes',
      unitQrCodes: [
        {
          id: 'BAT-2026-302-U001',
          qrCode: 'VERICHAIN:UNIT:BAT-2026-302:U001',
          unitIndex: 1,
          createdAt: new Date(Date.now() - 86400000 * 110).toISOString(),
        },
      ],
      createdAt: new Date(Date.now() - 86400000 * 118).toISOString(),
      status: 'in_shopkeeper_inventory',
      shopkeeperMobile: '+91 98201 44110',
      shopkeeperName: 'Metro Digital Appliances',
      linkedAt: new Date(Date.now() - 86400000 * 95).toISOString(),
      otpVerifiedAt: new Date(Date.now() - 86400000 * 95).toISOString(),
      consentTimestamp: new Date(Date.now() - 86400000 * 95).toISOString(),
    },
    {
      id: 'BAT-2026-303',
      qrCode: 'VERICHAIN:BAT:BAT-2026-303',
      productName: 'ColdPress Organic Almond Protein Blend (1kg)',
      brand: 'PureHarvest',
      productType: 'Packaged Functional Foods',
      sku: 'PH-ALM-1K',
      batchNumber: 'PH-B26-7721',
      manufacturerName: 'PureHarvest Foods',
      manufacturingDate: formatDateOffset(-30),
      expiryDate: formatDateOffset(240),
      initialQuantity: 150,
      remainingQuantity: 118,
      lowStockThreshold: 25,
      unitLabel: 'jars',
      unitQrCodes: [],
      createdAt: new Date(Date.now() - 86400000 * 28).toISOString(),
      status: 'in_shopkeeper_inventory',
      shopkeeperMobile: '+91 98201 44110',
      shopkeeperName: 'Metro Digital Appliances',
      linkedAt: new Date(Date.now() - 86400000 * 20).toISOString(),
      otpVerifiedAt: new Date(Date.now() - 86400000 * 20).toISOString(),
      consentTimestamp: new Date(Date.now() - 86400000 * 20).toISOString(),
    },
    {
      id: 'BAT-2026-304',
      qrCode: 'VERICHAIN:BAT:BAT-2026-304',
      productName: 'ProBio-12 Cold-Stable Gut Support Capsules',
      brand: 'VedaBio Nutrition',
      productType: 'Nutraceuticals & Supplements',
      sku: 'VB-PB12-30',
      batchNumber: 'VB-B26-8852',
      manufacturerName: 'VedaBio Formulations',
      manufacturingDate: todayStr,
      expiryDate: formatDateOffset(270),
      initialQuantity: 60,
      remainingQuantity: 60,
      lowStockThreshold: 12,
      unitLabel: 'packs',
      unitQrCodes: [
        {
          id: 'BAT-2026-304-U001',
          qrCode: 'VERICHAIN:UNIT:BAT-2026-304:U001',
          unitIndex: 1,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'BAT-2026-304-U002',
          qrCode: 'VERICHAIN:UNIT:BAT-2026-304:U002',
          unitIndex: 2,
          createdAt: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
      status: 'at_manufacturer',
    },
  ];

  return {
    electronics,
    batches,
    readNotificationIds: [],
    otpChallenges: [],
  };
}

function readDb(): PersistedDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialSeed();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as PersistedDatabase;
  } catch {
    const initial = createInitialSeed();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeDb(db: PersistedDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function computeNotifications(db: PersistedDatabase): AppNotification[] {
  const notifications: AppNotification[] = [];
  const readSet = new Set(db.readNotificationIds);

  // 1. Electronic gadget warranty expiry notifications (Customer + Shopkeeper)
  for (const item of db.electronics) {
    if (item.status !== 'registered' || !item.warrantyExpiryDate || !item.customerMobile) {
      continue;
    }
    const days = daysUntilDate(item.warrantyExpiryDate);
    if (days <= 30) {
      const isExpired = days < 0;
      const type = isExpired ? 'warranty_expired' : 'warranty_expiring';
      const severity = isExpired || days <= 10 ? 'critical' : 'warning';
      const timingText = isExpired
        ? `expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago (${item.warrantyExpiryDate})`
        : days === 0
          ? `expires today (${item.warrantyExpiryDate})`
          : `expires in ${days} day${days === 1 ? '' : 's'} (${item.warrantyExpiryDate})`;

      const custId = `notif-cust-elc-${item.id}`;
      notifications.push({
        id: custId,
        recipientRole: 'customer',
        recipientMobile: item.customerMobile,
        category: 'electronic',
        type,
        severity,
        title: isExpired ? `Warranty Expired: ${item.name}` : `Upcoming Warranty Expiry: ${item.name}`,
        message: `Warranty Card ${item.warrantyCardNumber || item.id} (S/N ${item.serialNumber}) ${timingText}.`,
        targetId: item.id,
        daysRemaining: days,
        createdAt: new Date().toISOString(),
        read: readSet.has(custId),
      });

      if (item.shopkeeperMobile) {
        const shopId = `notif-shop-elc-${item.id}`;
        notifications.push({
          id: shopId,
          recipientRole: 'shopkeeper',
          recipientMobile: item.shopkeeperMobile,
          category: 'electronic',
          type,
          severity,
          title: isExpired ? `Customer Warranty Expired: ${item.name}` : `Customer Warranty Expiring: ${item.name}`,
          message: `Customer ${item.customerName ? `${item.customerName} (${item.customerMobile})` : item.customerMobile} · Card ${item.warrantyCardNumber || item.id} ${timingText}.`,
          targetId: item.id,
          daysRemaining: days,
          createdAt: new Date().toISOString(),
          read: readSet.has(shopId),
        });
      }
    }
  }

  // 2. Durable batch expiry & low-stock notifications (Shopkeeper only)
  for (const batch of db.batches) {
    if (batch.status !== 'in_shopkeeper_inventory' || !batch.shopkeeperMobile) {
      continue;
    }

    const days = daysUntilDate(batch.expiryDate);
    if (days <= 30) {
      const isExpired = days < 0;
      const id = `notif-shop-bat-exp-${batch.id}`;
      const timingText = isExpired
        ? `expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`
        : days === 0
          ? 'expires today'
          : `expires in ${days} day${days === 1 ? '' : 's'}`;

      notifications.push({
        id,
        recipientRole: 'shopkeeper',
        recipientMobile: batch.shopkeeperMobile,
        category: 'durable',
        type: isExpired ? 'batch_expired' : 'batch_expiring',
        severity: isExpired || days <= 10 ? 'critical' : 'warning',
        title: isExpired ? `Batch Expired: ${batch.productName}` : `Upcoming Batch Expiry: ${batch.productName}`,
        message: `Batch ${batch.batchNumber} (${batch.remainingQuantity} ${batch.unitLabel} left) ${timingText} on ${batch.expiryDate}.`,
        targetId: batch.id,
        daysRemaining: days,
        remainingQuantity: batch.remainingQuantity,
        createdAt: new Date().toISOString(),
        read: readSet.has(id),
      });
    }

    if (batch.remainingQuantity <= batch.lowStockThreshold) {
      const isOut = batch.remainingQuantity <= 0;
      const id = `notif-shop-bat-stk-${batch.id}`;
      notifications.push({
        id,
        recipientRole: 'shopkeeper',
        recipientMobile: batch.shopkeeperMobile,
        category: 'durable',
        type: isOut ? 'out_of_stock' : 'low_stock',
        severity: isOut || batch.remainingQuantity <= Math.ceil(batch.lowStockThreshold / 2) ? 'critical' : 'warning',
        title: isOut ? `Out of Stock: ${batch.productName}` : `Low-Stock Alert: ${batch.productName}`,
        message: `Batch ${batch.batchNumber} has ${batch.remainingQuantity} ${batch.unitLabel} remaining (threshold: ${batch.lowStockThreshold} ${batch.unitLabel}). Restocking required.`,
        targetId: batch.id,
        remainingQuantity: batch.remainingQuantity,
        createdAt: new Date().toISOString(),
        read: readSet.has(id),
      });
    }
  }

  return notifications.sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
    return (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999);
  });
}

export function getRegistryState(): RegistryStateResponse {
  const db = readDb();
  const notifications = computeNotifications(db);

  const shopkeeperMap = new Map<string, string>();
  shopkeeperMap.set('+91 98201 44110', 'Metro Digital Appliances');
  for (const e of db.electronics) {
    if (e.shopkeeperMobile) {
      shopkeeperMap.set(e.shopkeeperMobile, e.shopkeeperName || 'Partner Shopkeeper');
    }
  }
  for (const b of db.batches) {
    if (b.shopkeeperMobile) {
      shopkeeperMap.set(b.shopkeeperMobile, b.shopkeeperName || 'Partner Shopkeeper');
    }
  }

  const customerMap = new Map<string, string>();
  customerMap.set('+91 98765 43210', 'Aarav Kulkarni');
  customerMap.set('+91 99104 77820', 'Meera Deshmukh');
  for (const e of db.electronics) {
    if (e.customerMobile) {
      customerMap.set(e.customerMobile, e.customerName || 'Verified Customer');
    }
  }

  return {
    electronics: db.electronics,
    batches: db.batches,
    notifications,
    knownShopkeepers: Array.from(shopkeeperMap.entries()).map(([mobile, name]) => ({ mobile, name })),
    knownCustomers: Array.from(customerMap.entries()).map(([mobile, name]) => ({ mobile, name })),
    serverDate: formatDateOffset(0),
  };
}

export function createElectronicProduct(input: {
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
}): ElectronicProduct {
  const db = readDb();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const id = `ELC-2026-${suffix}`;
  const product: ElectronicProduct = {
    id,
    qrCode: `VERICHAIN:ELC:${id}`,
    name: input.name.trim(),
    brand: input.brand.trim(),
    modelNumber: input.modelNumber.trim(),
    sku: input.sku.trim(),
    serialNumber: input.serialNumber.trim(),
    manufacturerName: input.manufacturerName.trim(),
    manufacturingFacility: input.manufacturingFacility.trim(),
    manufacturingDate: input.manufacturingDate,
    warrantyMonths: Number(input.warrantyMonths),
    coverageType: input.coverageType.trim(),
    warrantyTerms: input.warrantyTerms.trim(),
    createdAt: new Date().toISOString(),
    status: 'unregistered',
  };
  db.electronics.unshift(product);
  writeDb(db);
  return product;
}

export function createDurableBatch(input: {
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
}): DurableBatch {
  const db = readDb();
  const suffix = Math.floor(305 + Math.random() * 690);
  const id = `BAT-2026-${suffix}`;
  const unitCount = Math.min(Math.max(Number(input.generateUnitQrCount || 0), 0), 25);
  const unitQrCodes: BatchUnitQr[] = [];
  for (let i = 1; i <= unitCount; i += 1) {
    const unitNum = String(i).padStart(3, '0');
    unitQrCodes.push({
      id: `${id}-U${unitNum}`,
      qrCode: `VERICHAIN:UNIT:${id}:U${unitNum}`,
      unitIndex: i,
      createdAt: new Date().toISOString(),
    });
  }

  const batch: DurableBatch = {
    id,
    qrCode: `VERICHAIN:BAT:${id}`,
    productName: input.productName.trim(),
    brand: input.brand.trim(),
    productType: input.productType.trim(),
    sku: input.sku.trim(),
    batchNumber: input.batchNumber.trim(),
    manufacturerName: input.manufacturerName.trim(),
    manufacturingDate: input.manufacturingDate,
    expiryDate: input.expiryDate,
    initialQuantity: Number(input.initialQuantity),
    remainingQuantity: Number(input.initialQuantity),
    lowStockThreshold: Number(input.lowStockThreshold),
    unitLabel: input.unitLabel.trim() || 'units',
    unitQrCodes,
    createdAt: new Date().toISOString(),
    status: 'at_manufacturer',
  };

  db.batches.unshift(batch);
  writeDb(db);
  return batch;
}

export function addUnitQrsToBatch(batchId: string, count: number): DurableBatch {
  const db = readDb();
  const batch = db.batches.find((b) => b.id === batchId);
  if (!batch) {
    throw new Error('Batch not found');
  }
  const safeCount = Math.min(Math.max(Number(count), 1), 20);
  const startIndex = batch.unitQrCodes.length + 1;
  for (let i = 0; i < safeCount; i += 1) {
    const idx = startIndex + i;
    const unitNum = String(idx).padStart(3, '0');
    batch.unitQrCodes.push({
      id: `${batch.id}-U${unitNum}`,
      qrCode: `VERICHAIN:UNIT:${batch.id}:U${unitNum}`,
      unitIndex: idx,
      createdAt: new Date().toISOString(),
    });
  }
  writeDb(db);
  return batch;
}

export function lookupQrCode(rawCode: string): QrLookupResult {
  const code = rawCode.trim();
  if (!code) {
    return { found: false, error: 'Please enter or scan a QR code.' };
  }

  const db = readDb();

  const elec = db.electronics.find(
    (e) =>
      e.qrCode.toLowerCase() === code.toLowerCase() ||
      e.id.toLowerCase() === code.toLowerCase() ||
      e.serialNumber.toLowerCase() === code.toLowerCase(),
  );
  if (elec) {
    return {
      found: true,
      category: 'electronic',
      matchType: 'electronic_unit',
      electronicProduct: elec,
    };
  }

  const batch = db.batches.find(
    (b) =>
      b.qrCode.toLowerCase() === code.toLowerCase() ||
      b.id.toLowerCase() === code.toLowerCase() ||
      b.batchNumber.toLowerCase() === code.toLowerCase(),
  );
  if (batch) {
    return {
      found: true,
      category: 'durable',
      matchType: 'durable_batch',
      durableBatch: batch,
    };
  }

  for (const b of db.batches) {
    const unit = b.unitQrCodes.find(
      (u) => u.qrCode.toLowerCase() === code.toLowerCase() || u.id.toLowerCase() === code.toLowerCase(),
    );
    if (unit) {
      return {
        found: true,
        category: 'durable',
        matchType: 'durable_unit',
        durableBatch: b,
        matchedUnitQr: unit,
      };
    }
  }

  return {
    found: false,
    error: `No registered product or batch matched QR payload "${code}".`,
  };
}

export function requestOtpChallenge(input: {
  mobile: string;
  purpose: 'electronic_registration' | 'batch_linking';
  targetId: string;
  consentAccepted: boolean;
  consentText: string;
}): OtpChallengeRecord {
  if (!input.consentAccepted) {
    throw new Error('Explicit user consent is required before sending an OTP.');
  }
  const normalized = normalizeMobile(input.mobile);
  const digitsOnly = normalized.replace(/\D/g, '');
  if (digitsOnly.length < 10) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }

  const db = readDb();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const challenge: OtpChallengeRecord = {
    challengeId: `OTP-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    mobile: normalized,
    purpose: input.purpose,
    targetId: input.targetId,
    code,
    consentAccepted: true,
    consentText: input.consentText,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    verified: false,
  };

  db.otpChallenges.push(challenge);
  if (db.otpChallenges.length > 50) {
    db.otpChallenges = db.otpChallenges.slice(-50);
  }
  writeDb(db);
  return challenge;
}

export function verifyOtpAndRegisterElectronic(input: {
  challengeId: string;
  otpCode: string;
  productId: string;
  customerMobile: string;
  customerName?: string;
  registeredVia: ElectronicRegistrationChannel;
  shopkeeperMobile?: string;
  shopkeeperName?: string;
}): ElectronicProduct {
  const db = readDb();
  const challenge = db.otpChallenges.find((c) => c.challengeId === input.challengeId);
  if (!challenge) {
    throw new Error('OTP session not found. Please request a fresh OTP.');
  }
  if (!challenge.consentAccepted) {
    throw new Error('Consent verification failed.');
  }
  if (new Date(challenge.expiresAt).getTime() < Date.now()) {
    throw new Error('OTP has expired. Please request a new code.');
  }
  if (challenge.code !== input.otpCode.trim()) {
    throw new Error('Invalid 6-digit OTP code. Please check and try again.');
  }
  if (challenge.targetId !== input.productId || challenge.purpose !== 'electronic_registration') {
    throw new Error('OTP challenge does not match this product.');
  }

  const product = db.electronics.find((e) => e.id === input.productId);
  if (!product) {
    throw new Error('Electronic product not found.');
  }

  const purchaseDate = formatDateOffset(0);
  const warrantyExpiryDate = addMonthsToDate(purchaseDate, product.warrantyMonths);
  const nowIso = new Date().toISOString();

  product.status = 'registered';
  product.registeredVia = input.registeredVia;
  product.customerMobile = normalizeMobile(input.customerMobile);
  product.customerName = input.customerName?.trim() || 'Verified Customer';
  if (input.registeredVia === 'shopkeeper_assisted' && input.shopkeeperMobile) {
    product.shopkeeperMobile = normalizeMobile(input.shopkeeperMobile);
    product.shopkeeperName = input.shopkeeperName?.trim() || 'Partner Shopkeeper';
  }
  product.purchaseDate = purchaseDate;
  product.warrantyExpiryDate = warrantyExpiryDate;
  product.warrantyCardNumber = `WC-${product.id.replace('ELC-', '')}`;
  product.otpVerifiedAt = nowIso;
  product.consentTimestamp = challenge.createdAt;

  challenge.verified = true;
  writeDb(db);
  return product;
}

export function verifyOtpAndLinkBatch(input: {
  challengeId: string;
  otpCode: string;
  batchId: string;
  shopkeeperMobile: string;
  shopkeeperName?: string;
}): DurableBatch {
  const db = readDb();
  const challenge = db.otpChallenges.find((c) => c.challengeId === input.challengeId);
  if (!challenge) {
    throw new Error('OTP session not found. Please request a fresh OTP.');
  }
  if (!challenge.consentAccepted) {
    throw new Error('Consent verification failed.');
  }
  if (new Date(challenge.expiresAt).getTime() < Date.now()) {
    throw new Error('OTP has expired. Please request a new code.');
  }
  if (challenge.code !== input.otpCode.trim()) {
    throw new Error('Invalid 6-digit OTP code. Please check and try again.');
  }
  if (challenge.targetId !== input.batchId || challenge.purpose !== 'batch_linking') {
    throw new Error('OTP challenge does not match this batch.');
  }

  const batch = db.batches.find((b) => b.id === input.batchId);
  if (!batch) {
    throw new Error('Durable batch not found.');
  }

  const nowIso = new Date().toISOString();
  batch.status = 'in_shopkeeper_inventory';
  batch.shopkeeperMobile = normalizeMobile(input.shopkeeperMobile);
  batch.shopkeeperName = input.shopkeeperName?.trim() || 'Partner Shopkeeper';
  batch.linkedAt = nowIso;
  batch.otpVerifiedAt = nowIso;
  batch.consentTimestamp = challenge.createdAt;

  challenge.verified = true;
  writeDb(db);
  return batch;
}

export function updateBatchStock(batchId: string, remainingQuantity: number): DurableBatch {
  const db = readDb();
  const batch = db.batches.find((b) => b.id === batchId);
  if (!batch) {
    throw new Error('Batch not found.');
  }
  const safeQty = Math.max(0, Math.min(batch.initialQuantity, Math.round(Number(remainingQuantity))));
  batch.remainingQuantity = safeQty;
  writeDb(db);
  return batch;
}

export function markNotificationRead(notificationId: string): void {
  const db = readDb();
  if (!db.readNotificationIds.includes(notificationId)) {
    db.readNotificationIds.push(notificationId);
    writeDb(db);
  }
}

export function markAllNotificationsRead(ids: string[]): void {
  const db = readDb();
  const merged = new Set([...db.readNotificationIds, ...ids]);
  db.readNotificationIds = Array.from(merged);
  writeDb(db);
}

export function resetDemoDatabase(): RegistryStateResponse {
  const initial = createInitialSeed();
  writeDb(initial);
  return getRegistryState();
}
