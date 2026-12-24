import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { Header } from './components/Header';
import { StampPreview } from './components/StampPreview';
import { DEFAULT_CONFIG, StampConfig, TabId } from './types';
import {
  buildStampSvg,
  evaluateScanReport,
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

  // Generate QR matrix & scan report
  const matrix = useMemo(() => {
    try {
      return generateQrMatrix(config.text, config.errorCorrection);
    } catch {
      return generateQrMatrix('https://example.com', config.errorCorrection);
    }
  }, [config.text, config.errorCorrection]);

  const scanReport = useMemo(() => evaluateScanReport(config), [config]);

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

  const handleCopyPng = useCallback(async (): Promise<boolean> => {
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
        return false;
      }
      await navigator.clipboard.write([
        new window.ClipboardItem({ 'image/png': blob }),
      ]);
      showToast('Copied image to clipboard');
      return true;
    } catch {
      showToast('Use Download PNG in this browser');
      return false;
    }
  }, [matrix, config, uploadedImgEl, showToast]);

  return (
    <div className="min-h-screen bg-cream text-ink pb-12">
      <Header
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSurprise={handleSurprise}
      />

      <main className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-3">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] gap-6 lg:gap-7 items-start">
          {/* Left: Sticky adorable QR Stamp preview + download buttons */}
          <div className="lg:sticky lg:top-5">
            <StampPreview
              config={config}
              matrix={matrix}
              uploadedImgEl={uploadedImgEl}
              scanReport={scanReport}
              onImageDrop={handleImageFile}
              onDownloadPng={handleDownloadPng}
              onDownloadSvg={handleDownloadSvg}
              onCopyPng={handleCopyPng}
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
      </main>

      {/* Subtle ephemeral toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-ink text-white font-display font-semibold text-sm shadow-[0_3px_0_#ff5fa2] whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
