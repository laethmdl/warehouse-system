'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { ScanLine, X, Camera, QrCode } from 'lucide-react';

interface BarcodeScannerProps {
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

export function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const [, setIsScanning] = useState(false);
  const [error, setError] = useState<string>('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerId = 'html5qr-code-full-region';

  useEffect(() => {
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    const startScanner = async () => {
      try {
        scannerRef.current = new Html5Qrcode(scannerId);
        
        await scannerRef.current.start(
          { facingMode: 'environment' },
          config,
          (decodedText) => {
            onScan(decodedText);
            stopScanner();
          },
          () => {
            // QR code not found error - ignore
          }
        );
        
        setIsScanning(true);
      } catch (err) {
        setError('لا يمكن الوصول إلى الكاميرا. يرجى التحقق من الأذونات.');
        console.error('Scanner error:', err);
      }
    };

    startScanner();

    return () => {
      stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
    setIsScanning(false);
  };

  const handleClose = async () => {
    await stopScanner();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-[var(--surface)] rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3b82f6] to-[#2563eb] flex items-center justify-center">
              <QrCode className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold">مسح الباركود</h3>
              <p className="text-sm text-[#64748b]">وجه الكاميرا نحو الباركود</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg hover:bg-[var(--surface-hover)] flex items-center justify-center transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scanner */}
        <div className="p-4">
          {error ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                <Camera className="h-8 w-8 text-red-500" />
              </div>
              <p className="text-red-600 font-medium mb-2">خطأ في الكاميرا</p>
              <p className="text-sm text-[#64748b]">{error}</p>
              <button
                onClick={handleClose}
                className="mt-4 px-4 py-2 bg-[var(--primary)] text-white rounded-lg hover:bg-[var(--primary-dark)] transition-colors"
              >
                إغلاق
              </button>
            </div>
          ) : (
            <>
              <div className="relative rounded-xl overflow-hidden bg-black">
                <div id={scannerId} className="w-full aspect-square" />
                
                {/* Scan Overlay */}
                <div className="absolute inset-0 pointer-events-none">
                  {/* Corner markers */}
                  <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-[#10b981]" />
                  <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-[#10b981]" />
                  <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-[#10b981]" />
                  <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-[#10b981]" />
                  
                  {/* Scan line */}
                  <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-[#10b981] to-transparent animate-pulse" />
                </div>
              </div>

              <div className="mt-4 text-center">
                <p className="text-sm text-[#64748b] flex items-center justify-center gap-2">
                  <ScanLine className="h-4 w-4 animate-pulse" />
                  جاري المسح...
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
