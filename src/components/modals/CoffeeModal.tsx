import { MouseEvent, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Check,
  Coffee,
  Copy,
  Download,
  X,
} from 'lucide-react';

const UPI_ID = '7304180637@fam';
const PAYEE_NAME = 'Priyanshu Gupta';
const PAYMENT_NOTE = 'Coffee for Cute QR Stamp';
const UPI_QR_URL =
  `upi://pay?pa=${UPI_ID}` +
  `&pn=${encodeURIComponent(PAYEE_NAME)}` +
  `&cu=INR` +
  `&tn=${encodeURIComponent(PAYMENT_NOTE)}`;

type ModalStep = 'prompt' | 'pay';

interface CoffeeModalProps {
  open: boolean;
  initialStep?: ModalStep;
  onClose: () => void;
  onShowToast: (message: string) => void;
}

export function CoffeeModal({
  open,
  initialStep = 'prompt',
  onClose,
  onShowToast,
}: CoffeeModalProps) {
  const [step, setStep] = useState<ModalStep>(initialStep);
  const [upiCopied, setUpiCopied] = useState(false);
  const [qrDownloaded, setQrDownloaded] = useState(false);

  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const downloadTimerRef = useRef<number | null>(null);

  // Reset modal state every time it opens
  useEffect(() => {
    if (!open) return;
    setStep(initialStep);
    setUpiCopied(false);
    setQrDownloaded(false);
  }, [open, initialStep]);

  // Close on Escape key & lock body scroll while open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
    };
  }, []);

  // Render crisp scannable UPI QR code whenever the pay step is visible
  useEffect(() => {
    if (!open || step !== 'pay' || !qrCanvasRef.current) return;
    QRCode.toCanvas(qrCanvasRef.current, UPI_QR_URL, {
      width: 192,
      margin: 3,
      color: {
        dark: '#1e1635',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    }).catch(() => {
      // Silently ignore QR render failures
    });
  }, [open, step]);

  if (!open) return null;

  const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setUpiCopied(true);
      onShowToast('UPI ID copied!');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setUpiCopied(false), 2000);
    } catch {
      onShowToast('Could not copy UPI ID');
    }
  };

  const handleDownloadQr = async () => {
    try {
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, UPI_QR_URL, {
        width: 440,
        margin: 4,
        color: {
          dark: '#1e1635',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      });

      const card = document.createElement('canvas');
      card.width = 600;
      card.height = 736;
      const ctx = card.getContext('2d');
      if (!ctx) {
        onShowToast('Could not create QR image');
        return;
      }

      // Clean white background with crisp deep-plum frame for easy gallery scanning
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, card.width, card.height);

      ctx.strokeStyle = '#1e1635';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(24, 24, card.width - 48, card.height - 48, 36);
      ctx.stroke();

      // Header text
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1e1635';
      ctx.font = '700 36px "Fredoka", system-ui, sans-serif';
      ctx.fillText('Buy me a coffee', card.width / 2, 92);

      ctx.fillStyle = 'rgba(30, 22, 53, 0.65)';
      ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Cute QR Stamp · Scan with any UPI app', card.width / 2, 126);

      // Sharp scannable QR code centered with generous quiet zone
      const qrX = (card.width - qrCanvas.width) / 2;
      const qrY = 152;
      ctx.drawImage(qrCanvas, qrX, qrY);

      // UPI ID badge
      ctx.fillStyle = '#fff7e6';
      ctx.beginPath();
      ctx.roundRect(84, 608, card.width - 168, 66, 18);
      ctx.fill();
      ctx.strokeStyle = '#1e1635';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#1e1635';
      ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(UPI_ID, card.width / 2, 650);

      // Footer line
      ctx.fillStyle = 'rgba(30, 22, 53, 0.62)';
      ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`${PAYEE_NAME} · Enter any amount`, card.width / 2, 700);

      const url = card.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cute-qr-stamp-coffee-upi.png';
      document.body.appendChild(a);
      a.click();
      a.remove();

      setQrDownloaded(true);
      onShowToast('UPI QR downloaded! Open it from Gallery');
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
      downloadTimerRef.current = window.setTimeout(() => setQrDownloaded(false), 2200);
    } catch {
      onShowToast('Could not download QR image');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/45 backdrop-blur-[2px]"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="coffee-modal-title"
    >
      <div className="ink-card relative w-full max-w-[420px] max-h-[92vh] overflow-y-auto rounded-[28px] bg-white p-5 sm:p-6 text-ink">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-3.5 right-3.5 inline-flex items-center justify-center w-9 h-9 rounded-full bg-cream border-2 border-ink text-ink hover:bg-butter transition-colors"
        >
          <X className="w-4 h-4 stroke-[2.75]" />
        </button>

        {step === 'prompt' ? (
          <div className="flex flex-col items-center text-center pt-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-butter border-[2.5px] border-ink shadow-[0_3px_0_#1e1635] -rotate-3 mb-4">
              <Coffee className="w-8 h-8 stroke-[2.4] text-ink" />
            </div>

            <h2
              id="coffee-modal-title"
              className="font-display text-2xl font-bold text-ink leading-tight"
            >
              Stamp saved! Buy me a coffee?
            </h2>

            <p className="mt-2.5 text-sm text-ink/70 max-w-[320px] leading-relaxed">
              Cute QR Stamp is free forever. If your new QR made you smile, even ₹5 helps keep things cozy.
            </p>

            <div className="mt-6 w-full flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setStep('pay')}
                className="ink-btn w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-stamp-pink text-ink font-display font-bold text-base"
              >
                <Coffee className="w-4.5 h-4.5 stroke-[2.6]" />
                <span>Buy me a coffee</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl text-sm font-display font-semibold text-ink/60 hover:text-ink hover:bg-cream transition-colors"
              >
                Maybe later
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setStep('prompt')}
              className="inline-flex items-center gap-1 text-xs font-display font-bold text-ink/65 hover:text-ink mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[2.75]" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-3 pr-8">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-butter border-2 border-ink shadow-[0_2px_0_#1e1635] shrink-0">
                <Coffee className="w-5 h-5 stroke-[2.5] text-ink" />
              </div>
              <div>
                <h2
                  id="coffee-modal-title"
                  className="font-display text-xl font-bold text-ink leading-tight"
                >
                  Buy me a coffee
                </h2>
                <p className="text-xs text-ink/65">
                  Scan, download QR, or copy the UPI ID &amp; enter any amount.
                </p>
              </div>
            </div>

            {/* Always-visible scannable UPI QR card */}
            <div className="mt-4 flex flex-col items-center p-3.5 rounded-[22px] stage-mint border-2 border-ink">
              <div className="p-1.5 rounded-2xl bg-white border-2 border-ink shadow-[0_3px_0_#1e1635]">
                <canvas
                  ref={qrCanvasRef}
                  className="w-[192px] h-[192px] rounded-xl block"
                  aria-label={`UPI QR code for ${UPI_ID}`}
                />
              </div>
              <span className="mt-2 font-display text-xs font-bold text-ink/80">
                Scan with GPay, PhonePe, Paytm, FamPay or BHIM
              </span>
            </div>

            {/* Recipient UPI ID readout */}
            <div className="mt-3.5 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-mint-paper border-2 border-ink">
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-ink/55">
                  UPI ID ({PAYEE_NAME})
                </span>
                <span className="block font-mono text-sm font-bold text-ink truncate">
                  {UPI_ID}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-white border-[1.5px] border-ink font-display text-[11px] font-bold text-ink shrink-0">
                UPI
              </span>
            </div>

            {/* Two main reliable actions: Copy UPI ID + Download QR */}
            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyUpi}
                className="ink-btn inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-2xl bg-stamp-pink text-ink font-display font-bold text-sm whitespace-nowrap"
              >
                {upiCopied ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.75]" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 stroke-[2.5]" />
                    <span>Copy UPI ID</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadQr}
                className="ink-btn inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-2xl bg-butter text-ink font-display font-bold text-sm whitespace-nowrap"
              >
                {qrDownloaded ? (
                  <>
                    <Check className="w-4 h-4 stroke-[2.75]" />
                    <span>QR Saved!</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>Download QR</span>
                  </>
                )}
              </button>
            </div>

            {/* Simple 3-step tip for paying on the same phone */}
            <div className="mt-3 px-3 py-2.5 rounded-2xl bg-cream border-2 border-dashed border-ink/20 text-[11px] text-ink/75 leading-relaxed text-center">
              <strong className="font-display text-ink">Same phone?</strong>{' '}
              Download the QR (or copy UPI ID), open your UPI app, pick the QR from{' '}
              <strong className="font-semibold text-ink">Gallery</strong> (or paste the ID), and enter any amount you like — even ₹5!
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
