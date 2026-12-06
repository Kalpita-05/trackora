import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import jsQR from 'jsqr';
import { Camera, ImageUp, Keyboard, Search, X } from 'lucide-react';
import { extractIdFromUrl } from '../lib/api';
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
}: QrScannerModalProps) {
  // Requirement 5: "Remove the 'Issued QR Codes' directory tab that lists every QR."
  const [mode, setMode] = useState<'camera' | 'manual'>('camera');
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

  const handleDetectedCode = (rawPayload: string) => {
    stopCamera();
    // Requirement 5: The scanner extracts the ID from the scanned URL
    const id = extractIdFromUrl(rawPayload.trim());
    onScan(id);
  };

  const startCamera = async () => {
    setScanError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setScanError('Camera access is not available in this browser context. Upload a QR PNG image or enter the ID manually.');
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
      setScanError('Could not access camera permission. You can upload a downloaded QR PNG image or enter the ID manually.');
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
          handleDetectedCode(code.data);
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
          handleDetectedCode(decoded.data);
        } else {
          setScanError('No valid QR code found in the uploaded image.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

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
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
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
                  Enter QR URL / ID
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
                          Point your webcam at a printed QR code or upload a QR image.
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
                      <span className="text-xs text-slate-600">Scanning live video frames for QR URL...</span>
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
                    handleDetectedCode(manualInput.trim());
                  }}
                  className="space-y-3"
                >
                  <label className="block text-sm font-medium text-slate-700">
                    Exact QR ID or Full QR URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      placeholder={allowedScope === 'durable_only' ? 'Enter a batch or linked-unit QR URL or ID' : 'Enter a QR URL or ID'}
                      className="flex-1 px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Search className="w-4 h-4" />
                      Lookup ID
                    </motion.button>
                  </div>
                  <p className="text-xs text-slate-500">
                    Only exact QR IDs or full scan URLs are accepted. Serial numbers and batch numbers cannot be used for direct QR lookup (Requirement 5).
                  </p>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
