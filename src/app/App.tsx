import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ArrowUpRight, Check, Coffee, Copy, Download, FileCode2, Share2 } from 'lucide-react';
import { ControlPanel } from '../components/controls/ControlPanel';
import { Header } from '../components/layout/Header';
import { CoffeeModal } from '../components/modals/CoffeeModal';
import { StampPreview } from '../components/preview/StampPreview';
import { ShareModal } from '../components/share/ShareModal';
import {
  DEFAULT_CONFIG,
  IMAGE_INACTIVITY_TTL_MS,
  TEMP_IMAGE_ACTIVE_KEY,
  TEMP_IMAGE_STORAGE_KEY,
} from '../constants/presets';
import {
  buildStampSvg,
  generateQrMatrix,
  renderQrStampToCanvas,
  slugifyFilename,
} from '../lib/qrEngine';
import { createSurpriseConfig } from '../lib/surprise';
import { StampConfig, TabId } from '../types/stamp';

const MAX_HISTORY = 40;
const ACTIVITY_WRITE_THROTTLE_MS = 3000;

function readStoredImage(): { dataUrl: string; lastActiveAt: number } | null {
  try {
    const dataUrl = window.localStorage.getItem(TEMP_IMAGE_STORAGE_KEY);
    if (!dataUrl) return null;
    const rawTs = window.localStorage.getItem(TEMP_IMAGE_ACTIVE_KEY);
    const lastActiveAt = rawTs ? Number(rawTs) : 0;
    return {
      dataUrl,
      lastActiveAt: Number.isFinite(lastActiveAt) ? lastActiveAt : 0,
    };
  } catch {
    return null;
  }
}

function saveStoredImage(dataUrl: string, timestamp: number): boolean {
  try {
    window.localStorage.setItem(TEMP_IMAGE_STORAGE_KEY, dataUrl);
    window.localStorage.setItem(TEMP_IMAGE_ACTIVE_KEY, String(timestamp));
    return true;
  } catch {
    return false;
  }
}

function touchStoredImageTimestamp(timestamp: number) {
  try {
    if (window.localStorage.getItem(TEMP_IMAGE_STORAGE_KEY)) {
      window.localStorage.setItem(TEMP_IMAGE_ACTIVE_KEY, String(timestamp));
    }
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions).
  }
}

function clearStoredImage() {
  try {
    window.localStorage.removeItem(TEMP_IMAGE_STORAGE_KEY);
    window.localStorage.removeItem(TEMP_IMAGE_ACTIVE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function scrubImageFromHistory(
  items: StampConfig[],
  dataUrl: string
): StampConfig[] {
  return items.map((entry) =>
    entry.uploadedImage === dataUrl
      ? {
          ...entry,
          uploadedImage: null,
          artZoom: 1,
          artOffsetX: 0,
          artOffsetY: 0,
        }
      : entry
  );
}

export default function App() {
  const [config, setConfig] = useState<StampConfig>(DEFAULT_CONFIG);
  const [past, setPast] = useState<StampConfig[]>([]);
  const [future, setFuture] = useState<StampConfig[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>('link');
  const [uploadedImgEl, setUploadedImgEl] = useState<HTMLImageElement | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isCoffeeOpen, setIsCoffeeOpen] = useState(false);
  const [coffeeInitialStep, setCoffeeInitialStep] = useState<'prompt' | 'pay'>('prompt');
  const [isShareOpen, setIsShareOpen] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const configRef = useRef<StampConfig>(DEFAULT_CONFIG);
  const pendingHistoryBaseRef = useRef<StampConfig | null>(null);
  const activeImageDataRef = useRef<string | null>(null);
  const inactivityTimerRef = useRef<number | null>(null);
  const lastActiveAtRef = useRef<number>(0);
  const lastStorageTouchRef = useRef<number>(0);

  configRef.current = config;

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2000);
  }, []);

  const clearInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current !== null) {
      window.clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
  }, []);

  const purgeActiveImage = useCallback(
    (reason: 'expired' | 'manual' | 'replace') => {
      clearInactivityTimer();
      clearStoredImage();

      const oldDataUrl = activeImageDataRef.current;
      activeImageDataRef.current = null;
      lastActiveAtRef.current = 0;
      lastStorageTouchRef.current = 0;
      if (!oldDataUrl) return;

      if (pendingHistoryBaseRef.current?.uploadedImage === oldDataUrl) {
        pendingHistoryBaseRef.current = {
          ...pendingHistoryBaseRef.current,
          uploadedImage: null,
          artZoom: 1,
          artOffsetX: 0,
          artOffsetY: 0,
        };
      }

      setPast((p) => scrubImageFromHistory(p, oldDataUrl));
      setFuture((f) => scrubImageFromHistory(f, oldDataUrl));

      if (reason !== 'replace' && configRef.current.uploadedImage === oldDataUrl) {
        setConfig((prev) =>
          prev.uploadedImage === oldDataUrl
            ? {
                ...prev,
                uploadedImage: null,
                artZoom: 1,
                artOffsetX: 0,
                artOffsetY: 0,
              }
            : prev
        );
        setUploadedImgEl(null);
        if (reason === 'manual') {
          showToast('Photo removed');
        }
      }
    },
    [clearInactivityTimer, showToast]
  );

  const scheduleInactivityCheck = useCallback(
    (delayMs: number = IMAGE_INACTIVITY_TTL_MS) => {
      clearInactivityTimer();
      inactivityTimerRef.current = window.setTimeout(() => {
        if (!activeImageDataRef.current) return;
        const stored = readStoredImage();
        const latestTs = Math.max(
          lastActiveAtRef.current,
          stored?.lastActiveAt ?? 0
        );
        const elapsed = Date.now() - latestTs;
        if (elapsed >= IMAGE_INACTIVITY_TTL_MS) {
          purgeActiveImage('expired');
        } else {
          // Another tab or late activity refreshed the timestamp; check again for the remaining time.
          scheduleInactivityCheck(IMAGE_INACTIVITY_TTL_MS - elapsed);
        }
      }, Math.max(0, delayMs));
    },
    [clearInactivityTimer, purgeActiveImage]
  );

  const markUserActive = useCallback(
    (forceWrite = false) => {
      if (!activeImageDataRef.current) return;
      const now = Date.now();
      lastActiveAtRef.current = now;
      if (forceWrite || now - lastStorageTouchRef.current >= ACTIVITY_WRITE_THROTTLE_MS) {
        lastStorageTouchRef.current = now;
        touchStoredImageTimestamp(now);
      }
      scheduleInactivityCheck(IMAGE_INACTIVITY_TTL_MS);
    },
    [scheduleInactivityCheck]
  );

  // On page load: restore stored photo only if user was active within the last 32s; otherwise delete it.
  useEffect(() => {
    const stored = readStoredImage();
    if (stored) {
      const elapsed = Date.now() - stored.lastActiveAt;
      if (elapsed < IMAGE_INACTIVITY_TTL_MS) {
        const now = Date.now();
        activeImageDataRef.current = stored.dataUrl;
        lastActiveAtRef.current = now;
        lastStorageTouchRef.current = now;
        touchStoredImageTimestamp(now);
        setConfig((prev) => ({
          ...prev,
          uploadedImage: stored.dataUrl,
          artOpacity: 100,
          artZoom: 1,
          artOffsetX: 0,
          artOffsetY: 0,
          skinMode: 'blend',
        }));
        scheduleInactivityCheck(IMAGE_INACTIVITY_TTL_MS);
      } else {
        clearStoredImage();
      }
    }

    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      clearInactivityTimer();
    };
  }, [clearInactivityTimer, scheduleInactivityCheck]);

  // Open the Buy me a coffee UPI payment modal when linked via ?coffee=1 (e.g. from GitHub README).
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('coffee') === '1') {
        setCoffeeInitialStep('pay');
        setIsCoffeeOpen(true);
        url.searchParams.delete('coffee');
        const nextUrl = `${url.pathname}${url.search}${url.hash}`;
        window.history.replaceState(null, '', nextUrl);
      }
    } catch {
      // Ignore malformed URLs or restricted history environments.
    }
  }, []);

  // Keep the photo alive while user is active, and silently expire it 32s after deactivation.
  useEffect(() => {
    const onActivity = () => {
      if (document.visibilityState !== 'visible') return;
      markUserActive(false);
    };

    const onVisibilityChange = () => {
      if (!activeImageDataRef.current) return;
      if (document.visibilityState === 'hidden') {
        // User left/switched tab: record deactivation time and start the 32s removal timer.
        const now = Date.now();
        lastActiveAtRef.current = now;
        lastStorageTouchRef.current = now;
        touchStoredImageTimestamp(now);
        scheduleInactivityCheck(IMAGE_INACTIVITY_TTL_MS);
        return;
      }

      // User came back to the tab: immediately remove if >32s elapsed (handles throttled background timers).
      const stored = readStoredImage();
      const latestTs = Math.max(
        lastActiveAtRef.current,
        stored?.lastActiveAt ?? 0
      );
      if (Date.now() - latestTs >= IMAGE_INACTIVITY_TTL_MS) {
        purgeActiveImage('expired');
      } else {
        markUserActive(true);
      }
    };

    const onPageHide = () => {
      if (!activeImageDataRef.current) return;
      touchStoredImageTimestamp(Date.now());
    };

    const onFocus = () => {
      if (!activeImageDataRef.current) return;
      const stored = readStoredImage();
      const latestTs = Math.max(
        lastActiveAtRef.current,
        stored?.lastActiveAt ?? 0
      );
      if (Date.now() - latestTs >= IMAGE_INACTIVITY_TTL_MS) {
        purgeActiveImage('expired');
      } else {
        markUserActive(true);
      }
    };

    const events: Array<keyof WindowEventMap> = [
      'pointermove',
      'pointerdown',
      'keydown',
      'scroll',
      'touchstart',
      'input',
    ];
    events.forEach((evt) =>
      window.addEventListener(evt, onActivity, { passive: true })
    );
    window.addEventListener('focus', onFocus);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, onActivity));
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [markUserActive, purgeActiveImage, scheduleInactivityCheck]);

  useEffect(() => {
    if (!config.uploadedImage) {
      setUploadedImgEl(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setUploadedImgEl(img);
    };
    img.onerror = () => {
      if (!cancelled) {
        setUploadedImgEl(null);
        showToast('Could not read that image');
      }
    };
    img.src = config.uploadedImage;
    return () => {
      cancelled = true;
    };
  }, [config.uploadedImage, showToast]);

  const updateConfig = useCallback(
    (patch: Partial<StampConfig>, options?: { recordHistory?: boolean }) => {
      const recordHistory = options?.recordHistory ?? true;
      const current = configRef.current;
      const next = { ...current, ...patch };

      if (!recordHistory) {
        // Remember the state before a continuous drag (e.g. color picker) so undo works in one step.
        if (pendingHistoryBaseRef.current === null) {
          pendingHistoryBaseRef.current = current;
        }
        configRef.current = next;
        setConfig(next);
        return;
      }

      const historyBase = pendingHistoryBaseRef.current ?? current;
      pendingHistoryBaseRef.current = null;
      configRef.current = next;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), historyBase]);
      setFuture([]);
      setConfig(next);
    },
    []
  );

  const handleUndo = useCallback(() => {
    pendingHistoryBaseRef.current = null;
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      const current = configRef.current;
      setFuture((f) => [current, ...f.slice(0, MAX_HISTORY - 1)]);
      configRef.current = previous;
      setConfig(previous);
      return p.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    pendingHistoryBaseRef.current = null;
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      const current = configRef.current;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), current]);
      configRef.current = next;
      setConfig(next);
      return f.slice(1);
    });
  }, []);

  const handleSurprise = useCallback(() => {
    pendingHistoryBaseRef.current = null;
    const current = configRef.current;
    const next = createSurpriseConfig(current);
    configRef.current = next;
    setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), current]);
    setFuture([]);
    setConfig(next);
    showToast('New stamp style!');
  }, [showToast]);

  const handleImageFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const dataUrl = reader.result;
        const now = Date.now();

        // Remove any previous stored photo before saving the new one.
        purgeActiveImage('replace');
        activeImageDataRef.current = dataUrl;
        lastActiveAtRef.current = now;
        lastStorageTouchRef.current = now;

        const saved = saveStoredImage(dataUrl, now);

        updateConfig({
          uploadedImage: dataUrl,
          artOpacity: 100,
          artZoom: 1,
          artOffsetX: 0,
          artOffsetY: 0,
          skinMode: 'blend',
        });
        scheduleInactivityCheck(IMAGE_INACTIVITY_TTL_MS);
        setActiveTab('art');
        showToast(
          saved
            ? 'Photo added to your stamp'
            : 'Photo added (too large for local storage)'
        );
      };
      reader.readAsDataURL(file);
    },
    [purgeActiveImage, scheduleInactivityCheck, updateConfig, showToast]
  );

  const handleRemoveImage = useCallback(() => {
    purgeActiveImage('manual');
  }, [purgeActiveImage]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            handleImageFile(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleImageFile]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (isEditable) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const matrix = useMemo(() => {
    try {
      return generateQrMatrix(config.text, config.errorCorrection);
    } catch {
      return generateQrMatrix('https://example.com', config.errorCorrection);
    }
  }, [config.text, config.errorCorrection]);

  const handleDownloadPng = useCallback(() => {
    const exportCanvas = document.createElement('canvas');
    renderQrStampToCanvas(exportCanvas, matrix, config, {
      targetWidth: 1600,
      uploadedImgEl,
    });
    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugifyFilename(config.caption)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Saved PNG stamp');
    setCoffeeInitialStep('prompt');
    setIsCoffeeOpen(true);
  }, [matrix, config, uploadedImgEl, showToast]);

  const handleDownloadSvg = useCallback(() => {
    const svg = buildStampSvg(matrix, config, uploadedImgEl);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugifyFilename(config.caption)}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Saved SVG stamp');
    setCoffeeInitialStep('prompt');
    setIsCoffeeOpen(true);
  }, [matrix, config, uploadedImgEl, showToast]);

  const handleCopyPng = useCallback(async () => {
    try {
      const exportCanvas = document.createElement('canvas');
      renderQrStampToCanvas(exportCanvas, matrix, config, {
        targetWidth: 1200,
        uploadedImgEl,
      });
      const blob = await new Promise<Blob | null>((resolve) =>
        exportCanvas.toBlob(resolve, 'image/png')
      );
      if (!blob || !navigator.clipboard || !window.ClipboardItem) {
        showToast('Use Download PNG in this browser');
        return;
      }
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'image/png': blob }),
      ]);
      setCopied(true);
      showToast('Copied image to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Use Download PNG in this browser');
    }
  }, [matrix, config, uploadedImgEl, showToast]);

  return (
    <>
      <Analytics />
      <div className="min-h-screen text-ink pb-14">
      <Header
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSurprise={handleSurprise}
      />

      <main className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-3 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] gap-6 lg:gap-7 items-start">
          <div className="lg:sticky lg:top-5">
            <StampPreview
              config={config}
              matrix={matrix}
              uploadedImgEl={uploadedImgEl}
              onImageDrop={handleImageFile}
            />
          </div>

          <div>
            <ControlPanel
              activeTab={activeTab}
              onTabChange={setActiveTab}
              config={config}
              gridSize={matrix.size}
              onChange={updateConfig}
              onImageFile={handleImageFile}
              onRemoveImage={handleRemoveImage}
              onSurprise={handleSurprise}
            />
          </div>
        </div>

        <section
          aria-label="Download options"
          className="ink-card rounded-[28px] bg-white p-4 sm:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4"
        >
          <div className="px-1">
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
              Save your stamp
            </h2>
            <p className="text-xs sm:text-sm text-ink/65">
              Export high-res PNG, vector SVG, copy, or share to Instagram &amp; WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap items-center lg:justify-end gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="ink-btn flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-stamp-pink text-ink font-display font-bold text-base whitespace-nowrap"
            >
              <Download className="w-4.5 h-4.5 stroke-[2.75]" />
              <span>Download PNG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="ink-btn inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-butter text-ink font-display font-bold text-sm whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-4 h-4 stroke-[2.5]" />
              <span>Save SVG</span>
            </button>
            <button
              type="button"
              onClick={handleCopyPng}
              className="ink-btn inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-cream text-ink font-display font-bold text-sm whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 stroke-[2.75] text-[#146c43]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 stroke-[2.5]" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="ink-btn inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-lilac text-white font-display font-bold text-sm whitespace-nowrap shrink-0"
            >
              <Share2 className="w-4 h-4 stroke-[2.5]" />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCoffeeInitialStep('pay');
                setIsCoffeeOpen(true);
              }}
              className="ink-btn flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-mint-paper text-ink font-display font-bold text-sm whitespace-nowrap shrink-0"
            >
              <Coffee className="w-4 h-4 stroke-[2.5]" />
              <span>Buy me a coffee</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-2">
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 text-center text-sm sm:text-base text-ink">
          <span className="font-extrabold text-base sm:text-[1.08rem] tracking-tight text-ink">
            Made with love ❤️ by.
          </span>
          <a
            href="https://github.com/priyanshugupta0101"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#ffd3c2] border-2 border-ink shadow-[0_2px_0_#1e1635] hover:-translate-y-0.5 hover:shadow-[0_4px_0_#1e1635] active:translate-y-0.5 active:shadow-[0_1px_0_#1e1635] font-display font-bold text-ink -rotate-1 hover:rotate-0 transition-all whitespace-nowrap"
          >
            <span>Priyanshu Gupta</span>
            <ArrowUpRight className="w-4 h-4 stroke-[3] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
          <span className="font-display font-bold text-ink/70">&amp;</span>
          <a
            href="https://github.com/rishabhcodes5"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#d9d0ff] border-2 border-ink shadow-[0_2px_0_#1e1635] hover:-translate-y-0.5 hover:shadow-[0_4px_0_#1e1635] active:translate-y-0.5 active:shadow-[0_1px_0_#1e1635] font-display font-bold text-ink rotate-1 hover:rotate-0 transition-all whitespace-nowrap"
          >
            <span>Rishabh Gupta</span>
            <ArrowUpRight className="w-4 h-4 stroke-[3] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </footer>

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        config={config}
        matrix={matrix}
        uploadedImgEl={uploadedImgEl}
        onNotify={showToast}
      />

      <CoffeeModal
        open={isCoffeeOpen}
        initialStep={coffeeInitialStep}
        onClose={() => setIsCoffeeOpen(false)}
        onShowToast={showToast}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-ink text-white font-display font-semibold text-sm shadow-[0_3px_0_#ff784f] whitespace-nowrap"
        >
          {toast}
        </div>
      )}
      </div>
    </>
  );
}
