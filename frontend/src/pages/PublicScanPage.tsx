import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, Calendar, CheckCircle2, Clock, PackageCheck, ShieldCheck } from 'lucide-react';

interface PublicScanData {
  found: boolean;
  type?: string;
  productName?: string;
  brand?: string;
  batchNumber?: string;
  manufacturingDate?: string;
  expiryDate?: string;
  genuine?: boolean;
  warrantyMonths?: number;
  registered?: boolean;
  message?: string;
}

export function PublicScanPage({ scanId, pathType }: { scanId: string; pathType?: string }) {
  const [data, setData] = useState<PublicScanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/public/scan/${encodeURIComponent(scanId)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (res.status === 429) {
          setError(json.message || 'Rate limit exceeded. Please wait a moment and try again.');
          return;
        }
        setData(json);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to verify product. Please check your network connection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [scanId]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center px-4 py-8 relative font-sans">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 shadow-inner">
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-semibold tracking-wide text-slate-200">Trackora Authenticity Verification</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Product Scan Verification</h1>
          <p className="text-xs text-slate-400 font-mono">ID: {scanId}</p>
        </div>

        {/* Verification Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xl backdrop-blur-md space-y-5">
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">Verifying authenticity against Trackora Registry...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <span>{error}</span>
            </div>
          ) : data && data.found && data.genuine ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              {/* Genuine Badge */}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold text-emerald-200">Genuine Product Verified</p>
                  <p className="text-xs text-emerald-400/80 mt-0.5">
                    Authentic serialized item recorded in Trackora.
                  </p>
                </div>
              </div>

              {/* Product Info */}
              <div className="space-y-3 divide-y divide-slate-800/80 text-xs">
                <div className="pt-1">
                  <span className="text-slate-500">Product Name</span>
                  <p className="text-sm font-semibold text-white mt-0.5">{data.productName}</p>
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <span className="text-slate-500">Brand</span>
                  <span className="font-medium text-slate-200">{data.brand}</span>
                </div>

                {data.batchNumber && (
                  <div className="pt-2 flex justify-between items-center">
                    <span className="text-slate-500">Batch Number</span>
                    <span className="font-mono text-slate-200">{data.batchNumber}</span>
                  </div>
                )}

                {data.manufacturingDate && (
                  <div className="pt-2 flex justify-between items-center">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Manufacturing Date
                    </span>
                    <span className="font-mono text-slate-200">{data.manufacturingDate}</span>
                  </div>
                )}

                {data.expiryDate && (
                  <div className="pt-2 flex justify-between items-center">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Expiry Date
                    </span>
                    <span className="font-mono text-slate-200">{data.expiryDate}</span>
                  </div>
                )}

                {data.warrantyMonths != null && (
                  <div className="pt-2 flex justify-between items-center">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                      Warranty Coverage
                    </span>
                    <span className="font-medium text-slate-200">{data.warrantyMonths} Months</span>
                  </div>
                )}

                {data.registered != null && (
                  <div className="pt-2 flex justify-between items-center">
                    <span className="text-slate-500">Warranty Registration</span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded-full text-[10px] ${
                        data.registered
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {data.registered ? 'Registered' : 'Not Registered'}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            /* Unknown ID (Requirement 4) */
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-semibold text-rose-300">Product Not Recognized</p>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  This QR code or identifier was not recognized in the Trackora Registry. Please verify with the retailer or manufacturer.
                </p>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-800 text-center">
            <a
              href="/"
              className="text-xs text-blue-400 hover:text-blue-300 transition-colors font-medium"
            >
              ← Go to Trackora Portal
            </a>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-600">
          Public verification endpoint · Protected by rate limiting · Personal info is never displayed
        </p>
      </div>
    </div>
  );
}
