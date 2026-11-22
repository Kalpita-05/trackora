import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import jsQR from 'jsqr';
import { Camera, ImageUp, Keyboard, QrCode, Search, X } from 'lucide-react';
import type { DurableBatch, ElectronicProduct } from '../types/domain';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScan: (qrCode: string) => void;
  title: string;
  description: string;
  allowedScope: 'electronic_only' | 'durable_only' | 'all';
  electronics: ElectronicProduct[];
  batches: DurableBatch[];
}

export function QrScannerModal({
  open,
  onClose,
  onScan,
  title,
  description,
  allowedScope,
  electronics,
  batches,
}: QrScannerModalProps) {
  const [mode, setMode] = useState<'directory' | 'camera' | 'manual'>('directory');
  const [manualInput, setManualInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [scanError, setScanError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setScanError('');
      setManualInput('');
    }
    return () => {
      stopCamera();
    };
  }, [open]);

  const startCamera = async () => {
    setScanError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setScanError('Camera access is not available in this browser context. Upload a QR PNG or pick from issued QR codes.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          scanFrame();
        }
      });
    } catch {
      setScanError('Could not access camera permission. You can upload a downloaded QR PNG image or select an issued QR code.');
      stopCamera();
    }
  };

  const scanFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data) {
          stopCamera();
          onScan(code.data.trim());
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setScanError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setScanError('Unable to decode image.');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded?.data) {
          stopCamera();
          onScan(decoded.data.trim());
        } else {
          setScanError('No valid QR code found in the uploaded image.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const showElectronics = allowedScope === 'electronic_only' || allowedScope === 'all';
  const showBatches = allowedScope === 'durable_only' || allowedScope === 'all';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-scanner-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-slate-900 to-blue-950 text-white flex items-start justify-between gap-4">
              <div>
                <h2 id="qr-scanner-title" className="text-lg font-semibold">
                  {title}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">{description}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close scanner"
                className="p-2 text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 pt-4">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setMode('directory');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'directory' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Issued QR Codes
                </button>
                <button
                  type="button"
                  onClick={() => setMode('camera')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'camera' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  Camera / Image Scan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setMode('manual');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'manual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  Enter QR Code
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {scanError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
                  {scanError}
                </div>
              )}

              {mode === 'camera' && (
                <div className="space-y-4">
                  <div className="border border-slate-200 rounded-xl bg-slate-950 overflow-hidden aspect-video flex items-center justify-center relative">
                    {cameraActive ? (
                      <>
                        <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                        <canvas ref={canvasRef} className="hidden" />
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                          <div className="w-48 h-48 relative flex items-center justify-center">
                            <span className="absolute top-0 left-0 w-6 h-6 border-t-3 border-l-3 border-sky-400 rounded-tl-lg" />
                            <span className="absolute top-0 right-0 w-6 h-6 border-t-3 border-r-3 border-sky-400 rounded-tr-lg" />
                            <span className="absolute bottom-0 left-0 w-6 h-6 border-b-3 border-l-3 border-sky-400 rounded-bl-lg" />
                            <span className="absolute bottom-0 right-0 w-6 h-6 border-b-3 border-r-3 border-sky-400 rounded-br-lg" />
                            <div className="w-44 h-0.5 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_12px_rgba(56,189,248,0.9)] animate-qr-sweep" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-6 space-y-3">
                        <div className="w-12 h-12 mx-auto rounded-xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center">
                          <Camera className="w-6 h-6 text-sky-400" />
                        </div>
                        <p className="text-sm text-slate-300">
                          Point your webcam at a printed QR code or upload a downloaded QR PNG file.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <motion.button
                            type="button"
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={startCamera}
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-500 transition-colors"
                          >
                            <Camera className="w-4 h-4" />
                            Start Camera
                          </motion.button>
                          <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-900 bg-white rounded-xl hover:bg-slate-100 cursor-pointer transition-colors">
                            <ImageUp className="w-4 h-4" />
                            Upload QR Image
                            <input type="file" accept="image/*" onChange={handleImageUpload} className="sr-only" />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                  {cameraActive && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-600">Scanning live video frames for QR payload...</span>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        Stop Camera
                      </button>
                    </div>
                  )}
                </div>
              )}

              {mode === 'manual' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!manualInput.trim()) return;
                    onScan(manualInput.trim());
                  }}
                  className="space-y-3"
                >
                  <label className="block text-sm font-medium text-slate-700">
                    QR Payload, Product ID, Serial Number, or Batch Number
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder="e.g. VERICHAIN:ELC:ELC-2026-1044 or VERICHAIN:BAT:BAT-2026-304"
                      className="flex-1 px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Search className="w-4 h-4" />
                      Lookup QR
                    </motion.button>
                  </div>
                </form>
              )}

              {mode === 'directory' && (
                <div className="space-y-5">
                  {showElectronics && (
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 tracking-wide mb-2">
                        Electronic Gadgets (Individual Unit QR Codes)
                      </h3>
                      <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                        {electronics.map((item) => (
                          <div
                            key={item.id}
                            className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-blue-50/40 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums truncate">
                                {item.qrCode} · S/N {item.serialNumber} ·{' '}
                                <span className={item.status === 'registered' ? 'text-emerald-700' : 'text-amber-700'}>
                                  {item.status === 'registered' ? 'Registered' : 'Unregistered'}
                                </span>
                              </p>
                            </div>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => onScan(item.qrCode)}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                            >
                              Scan Unit QR
                            </motion.button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {showBatches && (
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 tracking-wide mb-2">
                        Durable / Expiry-Based Products (Batch & Unit QR Codes)
                      </h3>
                      <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                        {batches.map((batch) => (
                          <div
                            key={batch.id}
                            className="px-4 py-3 space-y-2 hover:bg-teal-50/40 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-4">
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">{batch.productName}</p>
                                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums truncate">
                                  {batch.qrCode} · Batch {batch.batchNumber} · Exp {batch.expiryDate} ·{' '}
                                  <span
                                    className={
                                      batch.status === 'in_shopkeeper_inventory' ? 'text-emerald-700' : 'text-amber-700'
                                    }
                                  >
                                    {batch.status === 'in_shopkeeper_inventory'
                                      ? 'Linked to Shopkeeper'
                                      : 'At Manufacturer'}
                                  </span>
                                </p>
                              </div>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.96 }}
                                onClick={() => onScan(batch.qrCode)}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
                              >
                                Scan Batch QR
                              </motion.button>
                            </div>
                            {batch.unitQrCodes.length > 0 && (
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <span className="text-xs text-slate-500">Associated unit QRs:</span>
                                {batch.unitQrCodes.slice(0, 3).map((u) => (
                                  <button
                                    key={u.id}
                                    type="button"
                                    onClick={() => onScan(u.qrCode)}
                                    className="px-2 py-1 text-xs font-mono text-slate-700 bg-slate-100 border border-slate-200 rounded hover:bg-slate-200 transition-colors"
                                  >
                                    {u.id}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
