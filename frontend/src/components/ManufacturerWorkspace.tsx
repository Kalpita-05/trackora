import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import QRCode from 'qrcode';
import { Boxes, CheckCircle2, Cpu, Factory, Plus, Printer, QrCode, Search, ShieldCheck, X } from 'lucide-react';
import { createDurableBatch, createElectronicGadget, generateAdditionalBatchUnitQrs } from '../lib/api';
import { formatReadableDate, getExpiryStatusInfo } from '../lib/format';
import type { DurableBatch, ElectronicProduct, RegistryStateResponse } from '../types/domain';
import { QrCodeDisplay } from './QrCodeDisplay';
import { RoleHeroBanner } from './RoleHeroBanner';

interface ManufacturerWorkspaceProps {
  activeTab: 'overview' | 'electronics' | 'batches';
  onTabChange: (tab: 'overview' | 'electronics' | 'batches') => void;
  state: RegistryStateResponse;
  onStateChange: (next: RegistryStateResponse) => void;
}

export function ManufacturerWorkspace({
  activeTab,
  onTabChange,
  state,
  onStateChange,
}: ManufacturerWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectElectronic, setInspectElectronic] = useState<ElectronicProduct | null>(null);
  const [inspectBatch, setInspectBatch] = useState<DurableBatch | null>(null);
  const [addingUnits, setAddingUnits] = useState(false);

  const [elecForm, setElecForm] = useState({
    name: '',
    brand: '',
    modelNumber: '',
    sku: '',
    serialNumber: '',
    manufacturerName: '',
    manufacturingFacility: '',
    manufacturingDate: state.serverDate,
    warrantyMonths: '12',
    coverageType: 'Comprehensive Hardware & Battery',
    warrantyTerms: '',
  });
  const [elecSubmitting, setElecSubmitting] = useState(false);
  const [elecFeedback, setElecFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [batchForm, setBatchForm] = useState({
    productName: '',
    brand: '',
    productType: 'Nutraceuticals & Supplements',
    sku: '',
    batchNumber: '',
    manufacturerName: '',
    manufacturingDate: state.serverDate,
    expiryDate: '',
    initialQuantity: '100',
    lowStockThreshold: '20',
    unitLabel: 'bottles',
    generateUnitQrCount: '3',
  });
  const [batchSubmitting, setBatchSubmitting] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const totalRegisteredWarranties = state.electronics.filter((e) => e.status === 'registered').length;
  const totalUnitQrsInBatches = state.batches.reduce((acc, b) => acc + b.unitQrCodes.length, 0);

  const filteredElectronics = state.electronics.filter((e) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.brand.toLowerCase().includes(q) ||
      e.serialNumber.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q)
    );
  });

  const filteredBatches = state.batches.filter((b) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      b.productName.toLowerCase().includes(q) ||
      b.brand.toLowerCase().includes(q) ||
      b.batchNumber.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q)
    );
  });

  const handleCreateElectronic = async (e: React.FormEvent) => {
    e.preventDefault();
    setElecFeedback(null);
    setElecSubmitting(true);
    try {
      const res = await createElectronicGadget({
        ...elecForm,
        warrantyMonths: Number(elecForm.warrantyMonths),
      });
      onStateChange(res.state);
      setInspectElectronic(res.product);
      setElecFeedback({
        type: 'success',
        message: `Issued unique unit QR ${res.product.qrCode} for ${res.product.name}.`,
      });
      setElecForm({
        name: '',
        brand: '',
        modelNumber: '',
        sku: '',
        serialNumber: '',
        manufacturerName: '',
        manufacturingFacility: '',
        manufacturingDate: state.serverDate,
        warrantyMonths: '12',
        coverageType: 'Comprehensive Hardware & Battery',
        warrantyTerms: '',
      });
    } catch (err) {
      setElecFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to generate product QR.',
      });
    } finally {
      setElecSubmitting(false);
    }
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBatchFeedback(null);
    setBatchSubmitting(true);
    try {
      const res = await createDurableBatch({
        ...batchForm,
        initialQuantity: Number(batchForm.initialQuantity),
        lowStockThreshold: Number(batchForm.lowStockThreshold),
        generateUnitQrCount: Number(batchForm.generateUnitQrCount),
      });
      onStateChange(res.state);
      setInspectBatch(res.batch);
      setBatchFeedback({
        type: 'success',
        message: `Generated batch QR ${res.batch.qrCode} with ${res.batch.unitQrCodes.length} linked unit QR codes.`,
      });
      setBatchForm({
        productName: '',
        brand: '',
        productType: 'Nutraceuticals & Supplements',
        sku: '',
        batchNumber: '',
        manufacturerName: '',
        manufacturingDate: state.serverDate,
        expiryDate: '',
        initialQuantity: '100',
        lowStockThreshold: '20',
        unitLabel: 'bottles',
        generateUnitQrCount: '3',
      });
    } catch (err) {
      setBatchFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to create batch QR.',
      });
    } finally {
      setBatchSubmitting(false);
    }
  };

  const handleGenerateMoreUnitQrs = async (batchId: string) => {
    setAddingUnits(true);
    try {
      const res = await generateAdditionalBatchUnitQrs(batchId, 2);
      onStateChange(res.state);
      setInspectBatch(res.batch);
    } finally {
      setAddingUnits(false);
    }
  };

  const handlePrintUnitLabels = async (batch: DurableBatch) => {
    const units = batch.unitQrCodes || [];
    if (!units.length) return;

    // Pre-generate QR data URLs in memory using the bundled qrcode library
    // to avoid external CDN scripts being blocked inside about:blank popups
    const cardsHtml = await Promise.all(
      units.map(async (u) => {
        try {
          const dataUrl = await QRCode.toDataURL(u.qrCode, { width: 140, margin: 1 });
          return `
            <div class="card">
              <img src="${dataUrl}" alt="QR Unit ${u.unitIndex}" style="width: 120px; height: 120px; display: block; margin: 0 auto;" />
              <div class="title">Unit #${u.unitIndex}</div>
              <div class="meta">EXP: ${batch.expiryDate || 'N/A'}</div>
              <div class="sub-meta">${u.qrCode}</div>
            </div>
          `;
        } catch {
          return `
            <div class="card">
              <div style="width: 120px; height: 120px; display: flex; align-items: center; justify-content: center; background: #f1f5f9; margin: 0 auto; font-size: 11px;">QR Failed</div>
              <div class="title">Unit #${u.unitIndex}</div>
              <div class="meta">EXP: ${batch.expiryDate || 'N/A'}</div>
            </div>
          `;
        }
      })
    );

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `<!DOCTYPE html>
<html>
  <head>
    <title>QR Labels - Batch ${batch.batchNumber}</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #0f172a; margin: 0; }
      h2 { margin: 0 0 4px; font-size: 18px; }
      p.subtitle { margin: 0 0 20px; font-size: 12px; color: #64748b; font-family: monospace; }
      .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
      .card { border: 1px dashed #cbd5e1; padding: 12px; text-align: center; border-radius: 8px; break-inside: avoid; }
      .title { font-weight: 600; font-size: 12px; margin-top: 6px; }
      .meta { font-size: 10px; color: #64748b; font-family: monospace; margin-top: 2px; }
      .sub-meta { font-size: 9px; color: #94a3b8; font-family: monospace; margin-top: 2px; word-break: break-all; }
      @media print {
        .no-print { display: none; }
        body { padding: 10px; }
      }
    </style>
  </head>
  <body>
    <div class="no-print" style="margin-bottom: 20px; display: flex; gap: 10px;">
      <button onclick="window.print()" style="padding: 8px 16px; font-size: 13px; font-weight: 600; cursor: pointer; background: #0f172a; color: #fff; border: none; border-radius: 6px;">🖨️ Print Labels</button>
    </div>
    <h2>${batch.productName}</h2>
    <p class="subtitle">Batch: ${batch.batchNumber} | Expiry: ${batch.expiryDate || 'N/A'} | Total Units: ${units.length}</p>
    <div class="grid">${cardsHtml.join('')}</div>
  </body>
</html>`;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const kpis = [
    {
      label: 'Electronic Unit QRs Issued',
      value: state.electronics.length,
      sub: 'Individual serial-level tracking',
      icon: <Cpu className="w-5 h-5 text-blue-600" />,
      iconBg: 'bg-blue-50 border-blue-100',
    },
    {
      label: 'Activated Warranties',
      value: totalRegisteredWarranties,
      sub: 'Customer OTP verified units',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-600" />,
      iconBg: 'bg-emerald-50 border-emerald-100',
    },
    {
      label: 'Durable Product Batches',
      value: state.batches.length,
      sub: 'Batch-level expiry tracking',
      icon: <Boxes className="w-5 h-5 text-indigo-600" />,
      iconBg: 'bg-indigo-50 border-indigo-100',
    },
    {
      label: 'Batch-Linked Unit QRs',
      value: totalUnitQrsInBatches,
      sub: 'Associated individual product QRs',
      icon: <QrCode className="w-5 h-5 text-violet-600" />,
      iconBg: 'bg-violet-50 border-violet-100',
    },
  ];

  return (
    <div className="space-y-6">
      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="mfg-overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <RoleHeroBanner
              accent="cobalt"
              kicker="Manufacturer Command Center"
              title="Issue serialized warranty QRs and trackable product batches"
              description="Register electronic hardware with unique unit QR codes or create expiry-tracked durable batches with optional linked unit codes for downstream shopkeeper inventory."
              imageSrc="/src/assets/images/hero_manufacturer_studio_1795364214508.jpg"
              imageAlt="Precision electronics hardware and serialized packaging in a manufacturer studio"
              fallbackIcon={<Factory className="w-10 h-10" />}
              primaryAction={{
                label: 'Issue Electronic QR',
                icon: <Cpu className="w-4 h-4" />,
                onClick: () => onTabChange('electronics'),
              }}
              secondaryAction={{
                label: 'Create Durable Batch',
                icon: <Boxes className="w-4 h-4" />,
                onClick: () => onTabChange('batches'),
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {kpis.map((kpi, idx) => (
                <motion.div
                  key={kpi.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -3 }}
                  className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                      <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1.5">{kpi.value}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                      {kpi.icon}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">{kpi.sub}</p>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Electronic Gadgets Registry</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Unique unit QR codes linked to hardware warranty terms
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onTabChange('electronics')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Issue Unit QR
                  </motion.button>
                </div>
                <div className="divide-y divide-slate-200">
                  {state.electronics.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-blue-50/35 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums truncate">
                          {item.id} · S/N {item.serialNumber} · {item.warrantyMonths}m warranty
                        </p>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setInspectElectronic(item)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        View QR
                      </motion.button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Durable / Expiry-Based Batches</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Batch QR codes available for shopkeeper inventory linking
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onTabChange('batches')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Batch QR
                  </motion.button>
                </div>
                <div className="divide-y divide-slate-200">
                  {state.batches.slice(0, 5).map((batch) => (
                    <div
                      key={batch.id}
                      className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-indigo-50/35 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{batch.productName}</p>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums truncate">
                          Batch {batch.batchNumber} · Exp {batch.expiryDate} · {batch.initialQuantity} {batch.unitLabel}
                        </p>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setInspectBatch(batch)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Batch & Unit QRs
                      </motion.button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'electronics' && (
          <motion.div
            key="mfg-electronics"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
          >
            <form
              onSubmit={handleCreateElectronic}
              className="xl:col-span-5 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                  <Cpu className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Register Electronic Gadget & Issue QR</h2>
                  <p className="text-xs text-slate-500">Generates one unique QR code per individual hardware unit</p>
                </div>
              </div>

              {elecFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                    elecFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  {elecFeedback.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                  <span>{elecFeedback.message}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Product Name</label>
                  <input
                    required
                    value={elecForm.name}
                    onChange={(e) => setElecForm({ ...elecForm, name: e.target.value })}
                    placeholder="e.g. StudioMic Pro USB Condenser"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Brand</label>
                  <input
                    required
                    value={elecForm.brand}
                    onChange={(e) => setElecForm({ ...elecForm, brand: e.target.value })}
                    placeholder="e.g. Kinetix Audio"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Model Number</label>
                  <input
                    required
                    value={elecForm.modelNumber}
                    onChange={(e) => setElecForm({ ...elecForm, modelNumber: e.target.value })}
                    placeholder="e.g. KX-MIC-200"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">SKU</label>
                  <input
                    value={elecForm.sku}
                    onChange={(e) => setElecForm({ ...elecForm, sku: e.target.value })}
                    placeholder="e.g. KX-200-SLV"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unique Serial Number</label>
                  <input
                    required
                    value={elecForm.serialNumber}
                    onChange={(e) => setElecForm({ ...elecForm, serialNumber: e.target.value })}
                    placeholder="e.g. SN-KX200-9914"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Manufacturer Name</label>
                  <input
                    value={elecForm.manufacturerName}
                    onChange={(e) => setElecForm({ ...elecForm, manufacturerName: e.target.value })}
                    placeholder="e.g. Kinetix Electronics"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Manufacturing Facility</label>
                  <input
                    value={elecForm.manufacturingFacility}
                    onChange={(e) => setElecForm({ ...elecForm, manufacturingFacility: e.target.value })}
                    placeholder="e.g. Bengaluru Unit B"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Manufacturing Date</label>
                  <input
                    required
                    type="date"
                    value={elecForm.manufacturingDate}
                    onChange={(e) => setElecForm({ ...elecForm, manufacturingDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Warranty Term (Months)</label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={120}
                    value={elecForm.warrantyMonths}
                    onChange={(e) => setElecForm({ ...elecForm, warrantyMonths: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Coverage Scope</label>
                  <input
                    value={elecForm.coverageType}
                    onChange={(e) => setElecForm({ ...elecForm, coverageType: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Warranty Terms & Conditions</label>
                  <textarea
                    rows={2}
                    value={elecForm.warrantyTerms}
                    onChange={(e) => setElecForm({ ...elecForm, warrantyTerms: e.target.value })}
                    placeholder="Describe hardware, battery, or replacement warranty coverage terms..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <motion.button
                type="submit"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                disabled={elecSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all shadow-sm"
              >
                <QrCode className="w-4 h-4" />
                {elecSubmitting ? 'Generating Unique Unit QR...' : 'Generate Unique Product QR'}
              </motion.button>
            </form>

            <div className="xl:col-span-7 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Issued Electronic Product QRs</h3>
                  <p className="text-xs text-slate-500">Individual serial-level warranty records</p>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by product or serial..."
                    className="pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 w-full sm:w-56"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Product & Model</th>
                      <th className="py-2.5 px-4">Serial / QR ID</th>
                      <th className="py-2.5 px-4 text-right">Term</th>
                      <th className="py-2.5 px-4">Registration Status</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredElectronics.map((item) => (
                      <tr key={item.id} className="hover:bg-blue-50/35 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{item.name}</p>
                          <p className="text-xs text-slate-500">
                            {item.brand} · {item.modelNumber}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                          <div>{item.serialNumber}</div>
                          <div className="text-slate-500">{item.id}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                          {item.warrantyMonths} mo
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {item.status === 'registered' ? (
                            <div>
                              <span className="font-medium text-emerald-700">Registered</span>
                              <p className="text-slate-500 font-mono mt-0.5">{item.customerMobile}</p>
                            </div>
                          ) : (
                            <span className="font-medium text-slate-600">Unregistered (Factory QR)</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setInspectElectronic(item)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap"
                          >
                            Inspect QR
                          </motion.button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'batches' && (
          <motion.div
            key="mfg-batches"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
          >
            <form
              onSubmit={handleCreateBatch}
              className="xl:col-span-5 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                  <Boxes className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Register Durable / Expiry Batch</h2>
                  <p className="text-xs text-slate-500">
                    Creates a batch QR code plus optional batch-linked individual unit QRs
                  </p>
                </div>
              </div>

              {batchFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                    batchFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  {batchFeedback.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                  <span>{batchFeedback.message}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Product Name</label>
                  <input
                    required
                    value={batchForm.productName}
                    onChange={(e) => setBatchForm({ ...batchForm, productName: e.target.value })}
                    placeholder="e.g. Omega-3 Triple Strength Softgels (90s)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Brand</label>
                  <input
                    required
                    value={batchForm.brand}
                    onChange={(e) => setBatchForm({ ...batchForm, brand: e.target.value })}
                    placeholder="e.g. VedaBio Nutrition"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category / Type</label>
                  <input
                    value={batchForm.productType}
                    onChange={(e) => setBatchForm({ ...batchForm, productType: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Batch Number</label>
                  <input
                    required
                    value={batchForm.batchNumber}
                    onChange={(e) => setBatchForm({ ...batchForm, batchNumber: e.target.value })}
                    placeholder="e.g. VB-B26-9901"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">SKU</label>
                  <input
                    value={batchForm.sku}
                    onChange={(e) => setBatchForm({ ...batchForm, sku: e.target.value })}
                    placeholder="e.g. VB-OM3-90"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Manufacturing Date</label>
                  <input
                    required
                    type="date"
                    value={batchForm.manufacturingDate}
                    onChange={(e) => setBatchForm({ ...batchForm, manufacturingDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Date</label>
                  <input
                    required
                    type="date"
                    value={batchForm.expiryDate}
                    onChange={(e) => setBatchForm({ ...batchForm, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Batch Quantity</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={batchForm.initialQuantity}
                    onChange={(e) => setBatchForm({ ...batchForm, initialQuantity: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit Label</label>
                  <input
                    value={batchForm.unitLabel}
                    onChange={(e) => setBatchForm({ ...batchForm, unitLabel: e.target.value })}
                    placeholder="bottles / boxes / packs"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Low-Stock Alert Threshold</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={batchForm.lowStockThreshold}
                    onChange={(e) => setBatchForm({ ...batchForm, lowStockThreshold: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Linked Individual Unit QRs (0–25)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={batchForm.generateUnitQrCount}
                    onChange={(e) => setBatchForm({ ...batchForm, generateUnitQrCount: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <motion.button
                type="submit"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                disabled={batchSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-blue-600 rounded-xl hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 transition-all shadow-sm"
              >
                <QrCode className="w-4 h-4" />
                {batchSubmitting ? 'Generating Batch QR...' : 'Generate Batch & Linked Unit QRs'}
              </motion.button>
            </form>

            <div className="xl:col-span-7 bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Issued Durable Product Batches</h3>
                  <p className="text-xs text-slate-500">Available for shopkeeper-level scanning and stock tracking</p>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by product or batch..."
                    className="pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 w-full sm:w-56"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Product & Batch</th>
                      <th className="py-2.5 px-4">Expiry</th>
                      <th className="py-2.5 px-4 text-right">Stock</th>
                      <th className="py-2.5 px-4 text-right">Unit QRs</th>
                      <th className="py-2.5 px-4">Tracking Status</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredBatches.map((batch) => {
                      const exp = getExpiryStatusInfo(batch.expiryDate);
                      return (
                        <tr key={batch.id} className="hover:bg-indigo-50/35 transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-900">{batch.productName}</p>
                            <p className="text-xs text-slate-500 font-mono">
                              {batch.batchNumber} · {batch.brand}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <div className="font-mono text-slate-800 tabular-nums">
                              {formatReadableDate(batch.expiryDate)}
                            </div>
                            <div
                              className={
                                exp.tone === 'critical'
                                  ? 'text-red-700 font-medium'
                                  : exp.tone === 'warning'
                                    ? 'text-amber-700 font-medium'
                                    : 'text-emerald-700'
                              }
                            >
                              {exp.label}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                            {batch.remainingQuantity} / {batch.initialQuantity} {batch.unitLabel}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                            {batch.unitQrCodes.length}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            {batch.status === 'in_shopkeeper_inventory' ? (
                              <div>
                                <span className="font-medium text-emerald-700">Shopkeeper Linked</span>
                                <p className="text-slate-500 font-mono mt-0.5">{batch.shopkeeperMobile}</p>
                              </div>
                            ) : (
                              <span className="font-medium text-slate-600">Ready for Dispatch</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setInspectBatch(batch)}
                              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap"
                            >
                              Inspect QRs
                            </motion.button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {inspectElectronic && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 bg-gradient-to-r from-slate-900 to-blue-950 text-white flex items-center justify-between">
                <h3 className="text-base font-semibold">Electronic Unit QR Label</h3>
                <button
                  type="button"
                  onClick={() => setInspectElectronic(null)}
                  className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-5">
                <QrCodeDisplay
                  value={inspectElectronic.qrCode}
                  title={inspectElectronic.name}
                  subtitle={`Serial ${inspectElectronic.serialNumber} · ${inspectElectronic.warrantyMonths} Months Warranty`}
                />
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
                  <p>
                    <span className="font-medium text-slate-900">Manufacturer:</span>{' '}
                    {inspectElectronic.manufacturerName} ({inspectElectronic.manufacturingFacility})
                  </p>
                  <p>
                    <span className="font-medium text-slate-900">Manufactured:</span>{' '}
                    {formatReadableDate(inspectElectronic.manufacturingDate)}
                  </p>
                  <p>
                    <span className="font-medium text-slate-900">Coverage:</span> {inspectElectronic.coverageType}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {inspectBatch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="px-6 py-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold">Batch & Associated Unit QR Codes</h3>
                  <p className="text-xs text-slate-300 font-mono">
                    {inspectBatch.batchNumber} · Exp {inspectBatch.expiryDate}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectBatch(null)}
                  className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-200">
                  <QrCodeDisplay
                    value={inspectBatch.qrCode}
                    title={inspectBatch.productName}
                    subtitle={`Batch ${inspectBatch.batchNumber} · ${inspectBatch.initialQuantity} ${inspectBatch.unitLabel}`}
                    size={150}
                  />
                  <div className="flex-1 text-sm space-y-2">
                    <p className="text-xs font-medium text-slate-500">Batch Specification</p>
                    <p className="font-semibold text-slate-900">{inspectBatch.productName}</p>
                    <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                      <div>
                        <span className="text-slate-500">Manufactured</span>
                        <p className="font-mono text-slate-900 mt-0.5">{inspectBatch.manufacturingDate}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Expiry Date</span>
                        <p className="font-mono text-slate-900 mt-0.5">{inspectBatch.expiryDate}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">Initial Quantity</span>
                        <p className="font-mono text-slate-900 mt-0.5">
                          {inspectBatch.initialQuantity} {inspectBatch.unitLabel}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Low-Stock Threshold</span>
                        <p className="font-mono text-slate-900 mt-0.5">
                          {inspectBatch.lowStockThreshold} {inspectBatch.unitLabel}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">
                        Associated Individual Unit QRs ({inspectBatch.unitQrCodes.length})
                      </h4>
                      <p className="text-xs text-slate-500">
                        Individual unit codes linked directly to batch {inspectBatch.batchNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {inspectBatch.unitQrCodes.length > 0 && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handlePrintUnitLabels(inspectBatch)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print Labels ({inspectBatch.unitQrCodes.length})
                        </motion.button>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        disabled={addingUnits}
                        onClick={() => handleGenerateMoreUnitQrs(inspectBatch.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {addingUnits ? 'Generating...' : 'Issue +2 Unit QRs'}
                      </motion.button>
                    </div>
                  </div>

                  {inspectBatch.unitQrCodes.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                      No individual unit QR codes generated for this batch yet. Click &ldquo;Issue +2 Unit QRs&rdquo; to
                      associate unit QRs.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {inspectBatch.unitQrCodes.map((unit) => (
                        <div
                          key={unit.id}
                          className="p-3 border border-slate-200 rounded-xl flex items-center justify-between gap-2 bg-slate-50/70"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-900">Unit #{unit.unitIndex}</p>
                            <p className="text-xs font-mono text-slate-600 truncate">{unit.qrCode}</p>
                          </div>
                          <span className="text-xs font-mono text-slate-500 shrink-0">{unit.id}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
