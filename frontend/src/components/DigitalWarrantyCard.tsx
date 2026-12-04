import { AnimatePresence, motion } from 'motion/react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Printer, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { formatReadableDate, getExpiryStatusInfo } from '../lib/format';
import type { ElectronicProduct } from '../types/domain';
import { QrCodeDisplay } from './QrCodeDisplay';

interface DigitalWarrantyCardModalProps {
  product: ElectronicProduct | null;
  onClose: () => void;
}

export function DigitalWarrantyCardModal({ product, onClose }: DigitalWarrantyCardModalProps) {
  const expiryInfo = getExpiryStatusInfo(product?.warrantyExpiryDate);

  return createPortal(
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="warranty-card-overlay fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="warranty-card-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl print-only-card"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 no-print">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <span>Digital Warranty Certificate</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-900">{product.warrantyCardNumber || product.id}</span>
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Card
                </motion.button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close warranty card"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 text-white p-6 sm:p-8 warranty-foil-sheen">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-sky-300 tracking-wide">
                    VeriChain Certified Digital Warranty
                  </p>
                  <h2 id="warranty-card-title" className="text-2xl font-bold text-white leading-tight">
                    {product.name}
                  </h2>
                  <p className="text-sm text-slate-300">
                    {product.brand} · Model <span className="font-mono text-white">{product.modelNumber}</span> · SKU{' '}
                    <span className="font-mono text-white">{product.sku}</span>
                  </p>
                  <div className="pt-2 flex items-center gap-2 text-sm font-medium">
                    {expiryInfo.tone === 'nominal' ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-300">
                        <ShieldCheck className="w-4 h-4" />
                        {expiryInfo.label}
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          expiryInfo.tone === 'critical' ? 'text-rose-300' : 'text-amber-300'
                        }`}
                      >
                        <ShieldAlert className="w-4 h-4" />
                        {expiryInfo.label}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 bg-white rounded-xl p-2 shadow-lg">
                  <QrCodeDisplay
                    value={product.qrCode}
                    title={product.warrantyCardNumber || product.id}
                    size={112}
                    showActions={false}
                  />
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Serial Number</p>
                  <p className="font-mono font-medium text-slate-900 mt-0.5">{product.serialNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Warranty Card Number</p>
                  <p className="font-mono font-medium text-slate-900 mt-0.5">{product.warrantyCardNumber || '—'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Warranty Term</p>
                  <p className="font-medium text-slate-900 tabular-nums mt-0.5">{product.warrantyMonths} Months</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Purchase / Activation Date</p>
                  <p className="font-medium text-slate-900 tabular-nums mt-0.5">
                    {formatReadableDate(product.purchaseDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Warranty Expiry Date</p>
                  <p className="font-medium text-slate-900 tabular-nums mt-0.5">
                    {formatReadableDate(product.warrantyExpiryDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Manufacturing Date</p>
                  <p className="font-medium text-slate-900 tabular-nums mt-0.5">
                    {formatReadableDate(product.manufacturingDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Customer Mobile (OTP Verified)</p>
                  <p className="font-mono font-medium text-slate-900 mt-0.5">
                    {product.customerMobile || '—'}
                    {product.customerName ? ` (${product.customerName})` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Registration Channel</p>
                  <p className="font-medium text-slate-900 mt-0.5">Shopkeeper-Assisted</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Issuing Shopkeeper</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {product.shopkeeperMobile
                      ? `${product.shopkeeperName || 'Partner Store'} · ${product.shopkeeperMobile}`
                      : 'Partner Store'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-2">
                <p className="text-xs font-medium text-slate-500">Coverage & Manufacturer Terms</p>
                <p className="text-sm font-medium text-slate-900">{product.coverageType}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{product.warrantyTerms}</p>
                <p className="text-xs text-slate-500 pt-1">
                  Manufactured by {product.manufacturerName} ({product.manufacturingFacility})
                </p>
              </div>

              {product.otpVerifiedAt && (
                <div className="pt-4 border-t border-slate-200 flex items-center gap-2 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Customer consent & mobile OTP verified on{' '}
                    <span className="font-mono">{new Date(product.otpVerifiedAt).toLocaleString()}</span>
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
