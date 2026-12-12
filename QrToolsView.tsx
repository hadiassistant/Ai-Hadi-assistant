import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { Camera, Check, Copy, Download, ImagePlus, QrCode, StopCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const QrToolsView: React.FC = () => {
  const { lang } = useApp();
  const [tab, setTab] = useState<'scan' | 'make'>('make');

  // Maker state
  const [qrInput, setQrInput] = useState('https://hadi-assistant.pages.dev');
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Scanner state
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState('');
  const [scanError, setScanError] = useState('');
  const [copied, setCopied] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!qrInput.trim()) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(qrInput, {
      width: 400,
      margin: 2,
      color: { dark: '#07111a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [qrInput]);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCameraScan = async () => {
    setScanError('');
    setScanResult('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanning(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          tickScan();
        }
      });
    } catch {
      setScanError(
        lang === 'bn'
          ? 'ক্যামেরা চালু করা যায়নি — অনুগ্রহ করে গ্যালারি থেকে QR ছবি আপলোড করুন।'
          : 'Camera permission unavailable — please upload a QR image from gallery.'
      );
    }
  };

  const tickScan = () => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code?.data) {
          setScanResult(code.data);
          stopCamera();
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(tickScan);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code?.data) {
          setScanResult(code.data);
        } else {
          setScanError(lang === 'bn' ? 'ছবিতে কোনো বৈধ QR কোড পাওয়া যায়নি।' : 'No valid QR code found in image.');
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `Hadi_QR_${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0c1a26] border border-amber-500/20 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {lang === 'bn' ? 'কিউআর কোড স্ক্যানার ও মেকার' : 'QR Code Scanner & Maker'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'bn' ? 'ক্যামেরা/গ্যালারি স্ক্যান ও তাৎক্ষণিক QR তৈরি' : 'Camera/Gallery scanner & instant generator'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#07111a] border border-white/10">
          <button
            onClick={() => {
              stopCamera();
              setTab('make');
            }}
            className={`min-h-[42px] rounded-lg text-xs font-bold ${
              tab === 'make' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300'
            }`}
          >
            {lang === 'bn' ? 'QR তৈরি করুন' : 'QR Maker'}
          </button>
          <button
            onClick={() => setTab('scan')}
            className={`min-h-[42px] rounded-lg text-xs font-bold ${
              tab === 'scan' ? 'bg-amber-500 text-[#07111a]' : 'text-slate-300'
            }`}
          >
            {lang === 'bn' ? 'QR স্ক্যান করুন' : 'QR Scanner'}
          </button>
        </div>
      </div>

      {tab === 'make' && (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-4">
          <textarea
            rows={3}
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            placeholder={lang === 'bn' ? 'লিংক, টেক্সট, ফোন বা মেসেজ লিখুন...' : 'Enter URL, text, or contact...'}
            className="w-full p-3 rounded-xl bg-[#07111a] border border-white/15 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
          />

          {qrDataUrl && (
            <div className="flex flex-col items-center gap-3">
              <div className="p-3 rounded-2xl bg-white shadow-lg">
                <img src={qrDataUrl} alt="Generated QR Code" className="w-52 h-52" />
              </div>
              <button
                onClick={downloadQr}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-sm font-bold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'bn' ? 'QR কোড PNG ডাউনলোড' : 'Download QR PNG'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'scan' && (
        <div className="rounded-2xl bg-[#0c1a26] border border-white/10 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {!scanning ? (
              <button
                onClick={startCameraScan}
                className="min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#07111a] text-xs font-bold flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>{lang === 'bn' ? 'ক্যামেরা দিয়ে স্ক্যান' : 'Camera Scan'}</span>
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="min-h-[46px] rounded-xl bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <StopCircle className="w-4 h-4" />
                <span>{lang === 'bn' ? 'ক্যামেরা বন্ধ' : 'Stop Camera'}</span>
              </button>
            )}

            <label className="min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-amber-400" />
              <span>{lang === 'bn' ? 'গ্যালারি থেকে স্ক্যান' : 'Scan from Gallery'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          {scanning && (
            <div className="rounded-xl overflow-hidden bg-black aspect-square max-h-72 mx-auto">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            </div>
          )}

          {scanError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
              {scanError}
            </div>
          )}

          {scanResult && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 space-y-2">
              <div className="text-xs font-bold text-emerald-300">
                {lang === 'bn' ? 'স্ক্যান ফলাফল:' : 'Decoded Result:'}
              </div>
              <p className="text-sm text-white break-all font-mono-num">{scanResult}</p>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(scanResult);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-emerald-500 text-[#07111a] text-xs font-bold inline-flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : lang === 'bn' ? 'কপি করুন' : 'Copy'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
