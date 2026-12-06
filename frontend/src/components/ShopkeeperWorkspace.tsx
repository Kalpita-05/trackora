import { shopkeeperCategories, type ShopkeeperCategory, type ShopkeeperTab } from '../lib/shopkeeperCategory';
import type { AppNotification } from '../types/domain';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Boxes,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Minus,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Store,
} from 'lucide-react';
import {
  adjustBatchStock,
  claimBatch,
  lookupQrPayload,
  updateBatchRemainingStock,
  verifyOtpElectronic,
} from '../lib/api';
import { formatReadableDate, getExpiryStatusInfo, normalizeMobileDisplay } from '../lib/format';
import type {
  DurableBatch,
  ElectronicProduct,
  QrLookupResult,
  RegistryStateResponse,
} from '../types/domain';
import { DigitalWarrantyCardModal } from './DigitalWarrantyCard';
import { NotificationCenter } from './NotificationCenter';
import { OtpVerificationStep } from './OtpVerificationStep';
import { QrScannerModal } from './QrScannerModal';
import { RoleHeroBanner } from './RoleHeroBanner';

interface ShopkeeperWorkspaceProps {
  category: ShopkeeperCategory;
  shopNotifications: AppNotification[];
  activeTab: ShopkeeperTab;
  onTabChange: (tab: ShopkeeperTab) => void;
  state: RegistryStateResponse;
  onStateChange: (next: RegistryStateResponse) => void;
  shopkeeperMobile: string;
  shopkeeperName: string;
}

export function ShopkeeperWorkspace({
  activeTab,
  onTabChange,
  state,
  onStateChange,
  shopkeeperMobile,
  shopkeeperName,
  category,
  shopNotifications,
}: ShopkeeperWorkspaceProps) {
  const [scannerOpen, setScannerOpen] = useState(false);
  const isElectronics = category === 'electronics';
  const scannerScope = isElectronics ? 'electronic_only' : 'durable_only';
  const { label, productTab } = shopkeeperCategories[category];
  const [lookupResult, setLookupResult] = useState<QrLookupResult | null>(null);
  const [scanError, setScanError] = useState('');
  const [manualQrInput, setManualQrInput] = useState('');

  const [customerMobile, setCustomerMobile] = useState('+91 98765 43210');
  const [customerName, setCustomerName] = useState('Aarav Kulkarni');
  const [warrantySearch, setWarrantySearch] = useState('');
  const [selectedWarrantyCard, setSelectedWarrantyCard] = useState<ElectronicProduct | null>(null);
  const [elecSuccessMsg, setElecSuccessMsg] = useState('');

  const [batchSuccessMsg, setBatchSuccessMsg] = useState('');
  const [claimingBatch, setClaimingBatch] = useState(false);
  const [stockBusyId, setStockBusyId] = useState<string | null>(null);
  const [batchSearch, setBatchSearch] = useState('');
  const [inspectedBatchId, setInspectedBatchId] = useState<string | null>(null);

  const normalizedShopMobile = normalizeMobileDisplay(shopkeeperMobile);

  const shopRegisteredElectronics = state.electronics.filter(
    (e) =>
      e.status === 'registered' &&
      (!e.shopkeeperMobile || normalizeMobileDisplay(e.shopkeeperMobile) === normalizedShopMobile),
  );

  const shopBatches = state.batches.filter(
    (b) =>
      b.status === 'in_shopkeeper_inventory' &&
      normalizeMobileDisplay(b.shopkeeperMobile || '') === normalizedShopMobile,
  );

  const lowStockBatches = shopBatches.filter((b) => b.remainingQuantity <= b.lowStockThreshold);

  const handleQrScan = async (qrCode: string, allowSerial = false) => {
    setScannerOpen(false);
    setScanError('');
    setLookupResult(null);
    setElecSuccessMsg('');
    setBatchSuccessMsg('');
    try {
      const res = await lookupQrPayload(qrCode, undefined, allowSerial ? qrCode : undefined);
      if (!res.found) {
        setScanError(res.error || 'QR code not recognized.');
        return;
      }
      if (scannerScope === 'electronic_only' && res.category !== 'electronic') {
        setScanError(
          'This is a durable product QR. Sign in to Durable Products to receive or track a batch.',
        );
        return;
      }
      if (scannerScope === 'durable_only' && res.category !== 'durable') {
        setScanError(
          'This is an electronic product QR. Sign in to Electronics to register the purchase.',
        );
        return;
      }
      setLookupResult(res);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'QR lookup failed.');
    }
  };

  const openScanner = () => {
    setScannerOpen(true);
  };

  const handleAdjustStock = async (batch: DurableBatch, nextQuantity: number) => {
    setStockBusyId(batch.id);
    try {
      const delta = nextQuantity - batch.remainingQuantity;
      const res = await adjustBatchStock(batch.id, delta);
      onStateChange(res.state);
    } finally {
      setStockBusyId(null);
    }
  };

  const filteredWarranties = shopRegisteredElectronics.filter((e) => {
    const q = warrantySearch.toLowerCase();
    return (
      !q ||
      e.name.toLowerCase().includes(q) ||
      (e.customerMobile || '').toLowerCase().includes(q) ||
      (e.customerName || '').toLowerCase().includes(q) ||
      e.serialNumber.toLowerCase().includes(q)
    );
  });

  const filteredBatches = shopBatches.filter((b) => {
    if (inspectedBatchId) return b.id === inspectedBatchId;
    const q = batchSearch.toLowerCase();
    return (
      !q ||
      b.productName.toLowerCase().includes(q) ||
      b.batchNumber.toLowerCase().includes(q) ||
      b.brand.toLowerCase().includes(q)
    );
  });

  const warrantyKpi = {
    label: 'Customer Warranties Managed',
    value: shopRegisteredElectronics.length,
    sub: 'Stored digital warranty cards',
    icon: <ShieldCheck className="w-5 h-5 text-teal-600" />,
    iconBg: 'bg-teal-50 border-teal-100',
    valueColor: 'text-slate-900',
  };
  const durableKpis = [
    {
      label: 'Linked Durable Batches',
      value: shopBatches.length,
      sub: 'OTP-verified batch inventory',
      icon: <Boxes className="w-5 h-5 text-emerald-600" />,
      iconBg: 'bg-emerald-50 border-emerald-100',
      valueColor: 'text-slate-900',
    },
    {
      label: 'Restock Alerts',
      value: lowStockBatches.length,
      sub: 'Batches at or below threshold',
      icon: <AlertTriangle className="w-5 h-5 text-amber-600" />,
      iconBg: 'bg-amber-50 border-amber-100',
      valueColor: 'text-amber-700',
    },
  ];
  const unreadKpi = {
    label: 'Unread Alerts',
    value: shopNotifications.filter((n) => !n.read).length,
    sub: isElectronics ? 'Warranty alerts' : 'Expiry & stock alerts',
    icon: <Bell className="w-5 h-5 text-blue-600" />,
    iconBg: 'bg-blue-50 border-blue-100',
    valueColor: 'text-slate-900',
  };
  const kpis = [...(isElectronics ? [warrantyKpi] : durableKpis), unreadKpi];

  return (
    <div className="space-y-6">
      <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="text-xs text-slate-600">
          Active Shopkeeper Account:{' '}
          <span className="font-semibold text-slate-900">{shopkeeperName}</span>{' '}
          <span aria-hidden="true">·</span>{' '}
          <span className="font-mono text-slate-800">{normalizedShopMobile}</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="shop-overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <RoleHeroBanner
              accent="teal"
              kicker={`${label} Shopkeeper`}
              title={`${label} Overview`}
              description={isElectronics
                ? 'Scan electronic product QRs and verify customer consent via OTP to issue digital warranty cards.'
                : 'Scan received batch QRs to track remaining stock and expiry dates.'}
              imageSrc="/src/assets/images/hero_shopkeeper_retail_1795364214877.jpg"
              imageAlt="Modern retail electronics and wellness boutique counter"
              fallbackIcon={<Store className="w-10 h-10" />}
              primaryAction={{
                label: isElectronics ? 'Scan Electronic Product QR' : 'Scan Batch QR',
                icon: isElectronics ? <QrCode className="w-4 h-4" /> : <Boxes className="w-4 h-4" />,
                onClick: () => {
                  onTabChange(productTab);
                  openScanner();
                },
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {kpis.map((kpi, idx) => (
                <motion.div
                  key={kpi.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -3 }}
                  className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-teal-200 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                      <p className={`text-2xl font-bold tabular-nums mt-1.5 ${kpi.valueColor}`}>{kpi.value}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                      {kpi.icon}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">{kpi.sub}</p>
                </motion.div>
              ))}
            </div>

            {isElectronics ? (
              <motion.div
                whileHover={{ y: -2 }}
                className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition-all"
              >
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700">
                    <Cpu className="w-4 h-4" />
                    Electronic Gadgets Desk
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">Register Customer Purchase via QR & OTP</h3>
                  <p className="text-sm text-slate-600">
                    Scan an individual electronic product QR code, enter the customer&apos;s mobile number, confirm
                    customer consent, and verify via OTP to issue a shared digital warranty card.
                  </p>
                </div>
                <div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      onTabChange('electronics');
                      openScanner();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-xl hover:bg-teal-700 transition-colors"
                  >
                    <QrCode className="w-4 h-4" />
                    Scan Electronic Product QR
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                whileHover={{ y: -2 }}
                className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition-all"
              >
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
                    <Boxes className="w-4 h-4" />
                    Durable / Expiry-Based Inventory
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">Link Received Batch & Track Stock</h3>
                  <p className="text-sm text-slate-600">
                    Scan a received batch QR code, link it to your shopkeeper mobile number with OTP consent, monitor
                    remaining unit quantities, and track approaching expiry dates.
                  </p>
                </div>
                <div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      onTabChange('batches');
                      openScanner();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors"
                  >
                    <QrCode className="w-4 h-4" />
                    Scan Batch QR Code
                  </motion.button>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

        {isElectronics && activeTab === 'electronics' && (
          <motion.div
            key="shop-electronics"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-6 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Shopkeeper-Assisted Electronic Warranty Registration
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Scan individual electronic product QR code and verify customer mobile via consent-gated OTP
                  </p>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openScanner()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-xl hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <QrCode className="w-4 h-4" />
                  Open QR Scanner
                </motion.button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (manualQrInput.trim()) handleQrScan(manualQrInput.trim(), true);
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={manualQrInput}
                  onChange={(e) => setManualQrInput(e.target.value)}
                  placeholder="Or enter electronic QR URL, ID, or serial number"
                  className="flex-1 px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-xl hover:bg-slate-200 whitespace-nowrap shrink-0"
                >
                  Lookup Product
                </button>
              </form>

              {scanError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
                  {scanError}
                </div>
              )}

              {elecSuccessMsg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{elecSuccessMsg}</span>
                </div>
              )}

              {lookupResult?.electronicProduct && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pt-2 space-y-5"
                >
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Scanned Product</p>
                      <p className="font-semibold text-slate-900 mt-0.5">{lookupResult.electronicProduct.name}</p>
                      <p className="text-xs text-slate-600">
                        {lookupResult.electronicProduct.brand} · {lookupResult.electronicProduct.modelNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Serial & QR Payload</p>
                      <p className="font-mono text-xs text-slate-900 mt-0.5">
                        {lookupResult.electronicProduct.serialNumber}
                      </p>
                      <p className="font-mono text-xs text-slate-500">{lookupResult.electronicProduct.qrCode}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Warranty Terms</p>
                      <p className="font-medium text-slate-900 mt-0.5 tabular-nums">
                        {lookupResult.electronicProduct.warrantyMonths} Months ·{' '}
                        {lookupResult.electronicProduct.coverageType}
                      </p>
                    </div>
                  </div>

                  {lookupResult.electronicProduct.status === 'registered' ? (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="text-sm text-emerald-950">
                        <p className="font-semibold">
                          Already Registered to {lookupResult.electronicProduct.customerName} (
                          <span className="font-mono">{lookupResult.electronicProduct.customerMobile}</span>)
                        </p>
                        <p className="text-xs text-emerald-800 mt-0.5">
                          Digital Warranty Card {lookupResult.electronicProduct.warrantyCardNumber} · Expires{' '}
                          {formatReadableDate(lookupResult.electronicProduct.warrantyExpiryDate)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedWarrantyCard(lookupResult.electronicProduct!)}
                        className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap shrink-0"
                      >
                        Open Warranty Card
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Customer Full Name</label>
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="e.g. Aarav Kulkarni"
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Customer Mobile Number
                          </label>
                          <input
                            type="tel"
                            value={customerMobile}
                            onChange={(e) => setCustomerMobile(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                          />
                        </div>
                      </div>

                      <OtpVerificationStep
                        mobile={customerMobile}
                        purpose="electronic_registration"
                        targetId={lookupResult.electronicProduct.id}
                        consentLabel={`I confirm the customer (${customerName || 'Customer'}) explicitly consents to verifying mobile number ${customerMobile || '...'} via OTP to link product ${lookupResult.electronicProduct.name} (${lookupResult.electronicProduct.serialNumber}) and store their digital warranty card.`}
                        submitLabel="Verify OTP & Store Warranty Card"
                        onVerified={async (challengeId, otpCode) => {
                          const res = await verifyOtpElectronic({
                            challengeId,
                            otpCode,
                            productId: lookupResult.electronicProduct!.id,
                            customerMobile,
                            customerName,
                            registeredVia: 'shopkeeper_assisted',
                            shopkeeperMobile: normalizedShopMobile,
                            shopkeeperName,
                          });
                          onStateChange(res.state);
                                            setSelectedWarrantyCard(res.product);
                          setElecSuccessMsg(
                            `Digital Warranty Card ${res.product.warrantyCardNumber} issued for ${res.product.customerMobile}. Accessible to both shopkeeper and customer.`,
                          );
                        }}
                      />
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Customer-Wise Digital Warranty Cards</h3>
                  <p className="text-xs text-slate-500">Accessible to both shopkeeper and verified customer</p>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={warrantySearch}
                    onChange={(e) => setWarrantySearch(e.target.value)}
                    placeholder="Search customer mobile or product..."
                    className="pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 w-full sm:w-64"
                  />
                </div>
              </div>

              {filteredWarranties.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No customer electronic warranties match your filter. Scan an electronic product QR to register a sale.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-4">Product & Serial</th>
                        <th className="py-2.5 px-4">Customer</th>
                        <th className="py-2.5 px-4">Purchase Date</th>
                        <th className="py-2.5 px-4">Warranty Expiry</th>
                        <th className="py-2.5 px-4 text-right">Warranty Card</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredWarranties.map((item) => {
                        const exp = getExpiryStatusInfo(item.warrantyExpiryDate);
                        return (
                          <tr key={item.id} className="hover:bg-teal-50/35 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-medium text-slate-900">{item.name}</p>
                              <p className="text-xs font-mono text-slate-500">
                                {item.serialNumber} · Card {item.warrantyCardNumber}
                              </p>
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-medium text-slate-900">{item.customerName || 'Verified Customer'}</p>
                              <p className="text-xs font-mono text-slate-500">{item.customerMobile}</p>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                              {formatReadableDate(item.purchaseDate)}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="font-mono text-slate-800 tabular-nums">
                                {formatReadableDate(item.warrantyExpiryDate)}
                              </div>
                              <div
                                className={`inline-flex items-center gap-1 font-medium mt-0.5 ${
                                  exp.tone === 'critical'
                                    ? 'text-red-700'
                                    : exp.tone === 'warning'
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                }`}
                              >
                                {exp.tone === 'nominal' ? (
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                )}
                                {exp.label}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                onClick={() => setSelectedWarrantyCard(item)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 whitespace-nowrap"
                              >
                                <FileCheck2 className="w-3.5 h-3.5" />
                                View Card
                              </motion.button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {!isElectronics && activeTab === 'batches' && (
          <motion.div
            key="shop-batches"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-6 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Receive Durable / Expiry-Based Batch</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Paste a batch URL, scan a QR code, or upload a QR image. Review the batch details before confirming the claim.
                  </p>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openScanner()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-xl hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <QrCode className="w-4 h-4" />
                  Scan Batch QR
                </motion.button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (manualQrInput.trim()) handleQrScan(manualQrInput.trim());
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={manualQrInput}
                  onChange={(e) => setManualQrInput(e.target.value)}
                  placeholder="Or enter batch or linked-unit QR URL or ID"
                  className="flex-1 px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-xl hover:bg-slate-200 whitespace-nowrap shrink-0"
                >
                  Lookup Batch
                </button>
              </form>

              {scanError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
                  {scanError}
                </div>
              )}

              {batchSuccessMsg && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{batchSuccessMsg}</span>
                </div>
              )}

              {lookupResult?.durableBatch && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pt-2 space-y-5"
                >
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">
                        {lookupResult.matchType === 'durable_unit' && lookupResult.matchedUnitQr
                          ? `Matched Unit ${lookupResult.matchedUnitQr.id} → Parent Batch`
                          : 'Scanned Batch'}
                      </p>
                      <p className="font-semibold text-slate-900 mt-0.5">{lookupResult.durableBatch.productName}</p>
                      <p className="text-xs text-slate-600">
                        {lookupResult.durableBatch.brand} · {lookupResult.durableBatch.productType}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Batch & Dates</p>
                      <p className="font-mono text-xs text-slate-900 mt-0.5">
                        Batch {lookupResult.durableBatch.batchNumber}
                      </p>
                      <p className="font-mono text-xs text-slate-600">
                        Mfg {lookupResult.durableBatch.manufacturingDate} · Exp {lookupResult.durableBatch.expiryDate}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Batch Quantity & Threshold</p>
                      <p className="font-mono text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">
                        {lookupResult.durableBatch.initialQuantity} {lookupResult.durableBatch.unitLabel}
                      </p>
                      <p className="text-xs text-slate-600">
                        Restock alert at ≤ {lookupResult.durableBatch.lowStockThreshold}{' '}
                        {lookupResult.durableBatch.unitLabel}
                      </p>
                    </div>
                  </div>

                  {lookupResult.durableBatch.status === 'in_shopkeeper_inventory' ? (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-950">
                      Batch <span className="font-mono">{lookupResult.durableBatch.batchNumber}</span> is already linked
                      to <span className="font-semibold">{lookupResult.durableBatch.shopkeeperName}</span> (
                      <span className="font-mono">{lookupResult.durableBatch.shopkeeperMobile}</span>). Manage remaining
                      stock in the inventory table below.
                    </div>
                  ) : (
                    <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl space-y-3">
                      <div className="text-sm text-teal-950 font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-teal-700" />
                        <span>One-Tap Batch Claim (Instant &amp; Atomic)</span>
                      </div>
                      <p className="text-xs text-teal-800 leading-relaxed">
                        I ({shopkeeperName}) consent to linking batch {lookupResult.durableBatch.batchNumber} ({lookupResult.durableBatch.productName}) to shopkeeper mobile {normalizedShopMobile} for expiry alerts and stock monitoring.
                      </p>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        disabled={claimingBatch}
                        onClick={async () => {
                          setClaimingBatch(true);
                          setScanError('');
                          try {
                            const res = await claimBatch(lookupResult.durableBatch!.id, {
                              consentAccepted: true,
                              consentText: `Shopkeeper ${shopkeeperName} (${normalizedShopMobile}) claimed batch ${lookupResult.durableBatch!.batchNumber}.`,
                            });
                            onStateChange(res.state);
                            setLookupResult((current) =>
                              current?.durableBatch?.id === res.batch.id
                                ? { ...current, durableBatch: res.batch }
                                : current,
                            );
                            setBatchSuccessMsg(
                              `Batch ${res.batch.batchNumber} added to ${res.batch.shopkeeperName} inventory.`
                            );
                          } catch (err) {
                            setScanError(err instanceof Error ? err.message : 'Failed to claim batch.');
                          } finally {
                            setClaimingBatch(false);
                          }
                        }}
                        className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-50"
                      >
                        Confirm &amp; Claim Batch
                      </motion.button>
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Batch-Wise Inventory & Expiry Tracking</h3>
                  <p className="text-xs text-slate-500">
                    Update remaining quantities as stock sells to monitor restocking needs
                  </p>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={batchSearch}
                    onChange={(e) => {
                      setInspectedBatchId(null);
                      setBatchSearch(e.target.value);
                    }}
                    placeholder="Filter by product or batch..."
                    className="pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 w-full sm:w-56"
                  />
                </div>
              </div>

              {filteredBatches.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No batches linked to this shopkeeper yet. Scan a manufacturer batch QR to receive inventory.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-4">Product & Batch</th>
                        <th className="py-2.5 px-4">Expiry Status</th>
                        <th className="py-2.5 px-4 text-right">Remaining Stock</th>
                        <th className="py-2.5 px-4">Restock Status</th>
                        <th className="py-2.5 px-4 text-right">Adjust Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredBatches.map((batch) => {
                        const exp = getExpiryStatusInfo(batch.expiryDate);
                        const isLow = batch.remainingQuantity <= batch.lowStockThreshold;
                        const isOut = batch.remainingQuantity <= 0;
                        const pct = Math.round((batch.remainingQuantity / Math.max(1, batch.initialQuantity)) * 100);
                        const busy = stockBusyId === batch.id;

                        return (
                          <tr key={batch.id} className="hover:bg-teal-50/35 transition-colors">
                            <td className="py-3 px-4">
                              <p className="font-medium text-slate-900">{batch.productName}</p>
                              <p className="text-xs font-mono text-slate-500">
                                Batch {batch.batchNumber} · Mfg {batch.manufacturingDate}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="font-mono text-slate-800 tabular-nums">
                                {formatReadableDate(batch.expiryDate)}
                              </div>
                              <div
                                className={`inline-flex items-center gap-1 font-medium mt-0.5 ${
                                  exp.tone === 'critical'
                                    ? 'text-red-700'
                                    : exp.tone === 'warning'
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                }`}
                              >
                                {exp.tone !== 'nominal' && <AlertTriangle className="w-3.5 h-3.5" />}
                                {exp.label}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                                {batch.remainingQuantity} / {batch.initialQuantity} {batch.unitLabel}
                              </div>
                              <div className="w-28 ml-auto h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
                                <motion.div
                                  initial={false}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                  className={`h-full ${
                                    isOut ? 'bg-red-600' : isLow ? 'bg-amber-600' : 'bg-teal-600'
                                  }`}
                                />
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              {isOut ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  Out of Stock · Order Now
                                </span>
                              ) : isLow ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  Restock Required (≤ {batch.lowStockThreshold})
                                </span>
                              ) : (
                                <span className="text-emerald-700 font-medium">
                                  Healthy (Threshold: {batch.lowStockThreshold})
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.92 }}
                                  disabled={busy || batch.remainingQuantity <= 0}
                                  onClick={() => handleAdjustStock(batch, batch.remainingQuantity - 5)}
                                  title="Sell 5 units"
                                  className="px-2 py-1 text-xs font-mono font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                                >
                                  -5
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.92 }}
                                  disabled={busy || batch.remainingQuantity <= 0}
                                  onClick={() => handleAdjustStock(batch, batch.remainingQuantity - 1)}
                                  title="Sell 1 unit"
                                  className="p-1.5 text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.92 }}
                                  disabled={busy || batch.remainingQuantity >= batch.initialQuantity}
                                  onClick={() => handleAdjustStock(batch, batch.remainingQuantity + 10)}
                                  title="Restock +10 units"
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-mono font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 disabled:opacity-40"
                                >
                                  <Plus className="w-3 h-3" />
                                  10
                                </motion.button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'notifications' && (
          <motion.div
            key="shop-notifications"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <NotificationCenter
              role="shopkeeper"
              shopkeeperCategory={category}
              notifications={shopNotifications}
              state={state}
              onStateChange={onStateChange}
              onInspectElectronic={(prod) => setSelectedWarrantyCard(prod)}
              onInspectBatch={(id) => {
                const batch = shopBatches.find((item) => item.id === id);
                if (!batch) return;
                setInspectedBatchId(batch.id);
                setBatchSearch(batch.batchNumber);
                onTabChange('batches');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleQrScan}
        title={
          scannerScope === 'electronic_only'
            ? 'Scan Electronic Product QR Code'
            : 'Scan Durable Batch QR Code'
        }
        description={
          scannerScope === 'electronic_only'
            ? 'Select an electronic gadget QR, scan via webcam, or upload a downloaded QR PNG.'
            : 'Select a durable batch QR (or batch-linked unit QR), scan via webcam, or upload a QR PNG.'
        }
        allowedScope={scannerScope}
        electronics={state.electronics}
        batches={state.batches}
      />

      <DigitalWarrantyCardModal
        product={selectedWarrantyCard}
        onClose={() => setSelectedWarrantyCard(null)}
      />
    </div>
  );
}
