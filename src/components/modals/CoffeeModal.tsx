import { MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Check,
  Coffee,
  Copy,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';

const UPI_ID = '7304180637@fam';
const PAYEE_NAME = 'Priyanshu Gupta';
const PAYMENT_NOTE = 'Coffee for Cute QR Stamp';
const PRESET_AMOUNTS = [5, 10, 20, 50, 100];
const MAX_AMOUNT = 100000;

interface CoffeeModalProps {
  open: boolean;
  initialStep?: ModalStep;
  onClose: () => void;
  onShowToast: (message: string) => void;
}

type ModalStep = 'prompt' | 'pay';

function parseAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0 || num > MAX_AMOUNT) return null;
  return num;
}

function formatUpiAmount(amount: number): string {
  const fixed = amount.toFixed(2);
  return fixed.endsWith('.00') ? String(Math.round(amount)) : fixed;
}

function buildUpiUrl(amount: number): string {
  const formatted = formatUpiAmount(amount);
  return (
    `upi://pay?pa=${UPI_ID}` +
    `&pn=${encodeURIComponent(PAYEE_NAME)}` +
    `&am=${encodeURIComponent(formatted)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(PAYMENT_NOTE)}`
  );
}

export function CoffeeModal({
  open,
  initialStep = 'prompt',
  onClose,
  onShowToast,
}: CoffeeModalProps) {
  const [step, setStep] = useState<ModalStep>(initialStep);
  const [amountInput, setAmountInput] = useState('5');
  const [error, setError] = useState<string | null>(null);
  const [upiCopied, setUpiCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const amountInputRef = useRef<HTMLInputElement | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const parsedAmount = useMemo(() => parseAmount(amountInput), [amountInput]);
  const upiUrl = useMemo(
    () => (parsedAmount !== null ? buildUpiUrl(parsedAmount) : null),
    [parsedAmount]
  );

  // Reset modal state every time it opens
  useEffect(() => {
    if (!open) return;
    setStep(initialStep);
    setAmountInput('5');
    setError(null);
    setUpiCopied(false);
    setShowQr(false);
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
    };
  }, []);

  // Focus amount input when entering pay step
  useEffect(() => {
    if (open && step === 'pay') {
      const id = window.setTimeout(() => amountInputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [open, step]);

  // Render scannable UPI QR code for desktop users
  useEffect(() => {
    if (!open || step !== 'pay' || !showQr || !upiUrl || !qrCanvasRef.current) {
      return;
    }
    QRCode.toCanvas(qrCanvasRef.current, upiUrl, {
      width: 172,
      margin: 2,
      color: {
        dark: '#1e1635',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    }).catch(() => {
      // Silently ignore QR render failures
    });
  }, [open, step, showQr, upiUrl]);

  if (!open) return null;

  const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleAmountChange = (value: string) => {
    setAmountInput(value);
    if (error) setError(null);
  };

  const handlePresetClick = (preset: number) => {
    setAmountInput(String(preset));
    setError(null);
  };

  const handlePayClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (parsedAmount === null || !upiUrl) {
      e.preventDefault();
      setError(`Please enter an amount between ₹1 and ₹${MAX_AMOUNT.toLocaleString('en-IN')}.`);
      amountInputRef.current?.focus();
      return;
    }
    onShowToast(`Opening UPI app for ₹${formatUpiAmount(parsedAmount)}…`);
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setUpiCopied(true);
      onShowToast('UPI ID copied!');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setUpiCopied(false), 1800);
    } catch {
      onShowToast('Could not copy UPI ID');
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
              onClick={() => {
                setStep('prompt');
                setError(null);
              }}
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
                  Pick or enter any amount in rupees (INR).
                </p>
              </div>
            </div>

            {/* Quick amount presets */}
            <div className="mt-4 flex flex-wrap gap-2">
              {PRESET_AMOUNTS.map((preset) => {
                const isSelected = parsedAmount === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className={`px-3.5 py-1.5 rounded-xl border-2 border-ink font-display font-bold text-sm transition-all ${
                      isSelected
                        ? 'bg-lilac text-ink shadow-[0_2px_0_#1e1635] -translate-y-0.5'
                        : 'bg-cream text-ink hover:bg-butter'
                    }`}
                  >
                    ₹{preset}
                  </button>
                );
              })}
            </div>

            {/* Amount input */}
            <div className="mt-4">
              <label
                htmlFor="coffee-amount-input"
                className="block font-display text-sm font-bold text-ink mb-1.5"
              >
                Enter amount (₹)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 font-display font-bold text-lg text-ink/70 select-none">
                  ₹
                </span>
                <input
                  ref={amountInputRef}
                  id="coffee-amount-input"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  max={MAX_AMOUNT}
                  step="any"
                  value={amountInput}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="5"
                  aria-invalid={error ? true : undefined}
                  className="w-full pl-9 pr-4 py-3 rounded-2xl bg-cream border-[2.5px] border-ink font-display font-bold text-lg text-ink placeholder:text-ink/35 focus:bg-white transition-colors"
                />
              </div>
              {error && (
                <p role="alert" className="mt-1.5 text-xs font-semibold text-[#c9332b]">
                  {error}
                </p>
              )}
            </div>

            {/* Recipient UPI ID */}
            <div className="mt-3.5 flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-mint-paper border-2 border-ink">
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-ink/55">
                  UPI ID ({PAYEE_NAME})
                </span>
                <span className="block font-mono text-xs sm:text-sm font-semibold text-ink truncate">
                  {UPI_ID}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border-2 border-ink font-display font-bold text-xs text-ink hover:bg-butter shrink-0 transition-colors"
              >
                {upiCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 stroke-[2.75] text-[#146c43]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Primary UPI app redirect link */}
            <a
              href={upiUrl ?? '#'}
              onClick={handlePayClick}
              className="ink-btn mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-stamp-pink text-ink font-display font-bold text-base no-underline"
            >
              <Smartphone className="w-4.5 h-4.5 stroke-[2.6]" />
              <span>
                Pay{parsedAmount !== null ? ` ₹${formatUpiAmount(parsedAmount)}` : ''} with any UPI app
              </span>
            </a>

            <p className="mt-2 text-center text-[11px] text-ink/55">
              Works with GPay, PhonePe, Paytm, FamPay, BHIM &amp; more.
            </p>

            {/* Optional desktop QR scan */}
            <div className="mt-3 pt-3 border-t-2 border-dashed border-ink/15 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setShowQr((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-display font-bold text-ink/70 hover:text-ink hover:bg-cream transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{showQr ? 'Hide QR code' : 'On desktop? Scan with UPI app'}</span>
              </button>

              {showQr && parsedAmount !== null && (
                <div className="mt-2.5 flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-white border-2 border-ink shadow-[0_3px_0_#1e1635]">
                  <canvas
                    ref={qrCanvasRef}
                    className="w-[172px] h-[172px] rounded-lg"
                    aria-label={`UPI payment QR code for ₹${formatUpiAmount(parsedAmount)} to ${UPI_ID}`}
                  />
                  <span className="text-[11px] font-semibold text-ink/70">
                    Scan to pay ₹{formatUpiAmount(parsedAmount)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
