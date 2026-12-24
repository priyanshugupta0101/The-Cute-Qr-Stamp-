import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Download, FileCode2 } from 'lucide-react';
import { ControlPanel } from './components/ControlPanel';
import { Header } from './components/Header';
import { StampPreview } from './components/StampPreview';
import { DEFAULT_CONFIG, StampConfig, TabId } from './types';
import {
  buildStampSvg,
  generateQrMatrix,
  renderQrStampToCanvas,
  slugifyFilename,
} from './utils/qrEngine';
import { createSurpriseConfig } from './utils/surprise';

const MAX_HISTORY = 40;

export default function App() {
  const [config, setConfig] = useState<StampConfig>(DEFAULT_CONFIG);
  const [past, setPast] = useState<StampConfig[]>([]);
  const [future, setFuture] = useState<StampConfig[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>('link');
  const [uploadedImgEl, setUploadedImgEl] = useState<HTMLImageElement | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2000);
  }, []);

  // Load uploaded image data URL into an HTMLImageElement whenever it changes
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

  const updateConfig = useCallback((patch: Partial<StampConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [config, ...f.slice(0, MAX_HISTORY - 1)]);
      setConfig(previous);
      return p.slice(0, -1);
    });
  }, [config]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), config]);
      setConfig(next);
      return f.slice(1);
    });
  }, [config]);

  const handleSurprise = useCallback(() => {
    setConfig((prev) => {
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
      setFuture([]);
      return createSurpriseConfig(prev);
    });
    showToast('New stamp style!');
  }, [showToast]);

  const handleImageFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          updateConfig({
            uploadedImage: reader.result,
            artOpacity: 100,
            artZoom: 1,
            artOffsetX: 0,
            artOffsetY: 0,
            skinMode: 'blend',
          });
          setActiveTab('art');
          showToast('Photo added to your stamp');
        }
      };
      reader.readAsDataURL(file);
    },
    [updateConfig, showToast]
  );

  // Global paste handler ("drop or paste a pic anywhere here")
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

  // Global Undo / Redo shortcuts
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

  // Generate QR matrix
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
          {/* Left: Sticky fresh mint QR Stamp preview */}
          <div className="lg:sticky lg:top-5">
            <StampPreview
              config={config}
              matrix={matrix}
              uploadedImgEl={uploadedImgEl}
              onImageDrop={handleImageFile}
            />
          </div>

          {/* Right: 4-tab customizer card */}
          <div>
            <ControlPanel
              activeTab={activeTab}
              onTabChange={setActiveTab}
              config={config}
              gridSize={matrix.size}
              onChange={updateConfig}
              onImageFile={handleImageFile}
              onSurprise={handleSurprise}
            />
          </div>
        </div>

        {/* Last section: Download PNG / Save SVG / Copy bar */}
        <section
          aria-label="Download options"
          className="ink-card rounded-[28px] bg-white p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
        >
          <div className="px-1">
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
              Save your stamp
            </h2>
            <p className="text-xs sm:text-sm text-ink/65">
              Export high-res PNG, vector SVG, or copy straight to clipboard.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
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

      {/* Subtle ephemeral toast */}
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
  );
}
