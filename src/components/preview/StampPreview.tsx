import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { StampConfig } from '../../types/stamp';
import { QrMatrix, renderQrStampToCanvas } from '../../lib/qrEngine';

interface StampPreviewProps {
  config: StampConfig;
  matrix: QrMatrix;
  uploadedImgEl: HTMLImageElement | null;
  onImageDrop: (file: File) => void;
}

export function StampPreview({
  config,
  matrix,
  uploadedImgEl,
  onImageDrop,
}: StampPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fontsLoadedTick, setFontsLoadedTick] = useState(0);

  // Wait for custom fonts once on mount instead of re-attaching listeners on every color/slider update.
  useEffect(() => {
    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          setFontsLoadedTick((t) => t + 1);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  // Batch rapid updates (like dragging the color picker) into a single animation frame.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rafId = window.requestAnimationFrame(() => {
      renderQrStampToCanvas(canvas, matrix, config, {
        targetWidth: 960,
        uploadedImgEl,
      });
    });
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [matrix, config, uploadedImgEl, fontsLoadedTick]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImageDrop(file);
    }
  };

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative stage-mint ink-card rounded-[30px] p-5 sm:p-8 flex flex-col items-center justify-center min-h-[380px] sm:min-h-[480px] lg:min-h-[540px] overflow-hidden transition-transform duration-150 ${
        isDragging ? 'ring-4 ring-lilac ring-offset-2 scale-[0.995]' : ''
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-[22px] border-2 border-dashed border-ink/15"
      />

      <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 z-10 pointer-events-none">
        <div className="px-3.5 py-1.5 rounded-xl bg-white/95 border-2 border-ink text-[12px] sm:text-xs font-semibold text-ink shadow-[0_2px_0_rgba(30,22,53,0.2)] whitespace-nowrap truncate max-w-[70%]">
          drop or paste a pic anywhere here
        </div>
        <div className="px-3 py-1.5 rounded-xl bg-lilac border-2 border-ink text-xs font-mono font-semibold text-white tabular-nums shadow-[0_2px_0_#1e1635] whitespace-nowrap shrink-0">
          {matrix.size} × {matrix.size}
        </div>
      </div>

      <div
        className={`relative mt-8 mb-2 flex items-center justify-center transition-transform duration-200 ease-out ${
          config.tiltPreview && config.frameStyle !== 'plain'
            ? 'rotate-[2.2deg] hover:rotate-0'
            : 'rotate-0'
        }`}
      >
        <canvas
          ref={canvasRef}
          aria-label={`QR stamp preview for ${config.text || 'link'}`}
          className="w-[248px] sm:w-[300px] lg:w-[335px] h-auto max-w-full drop-shadow-[0_14px_20px_rgba(30,22,53,0.22)]"
        />
      </div>

      {isDragging && (
        <div className="absolute inset-0 bg-lilac/90 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 z-20 text-white">
          <ImagePlus className="w-10 h-10 stroke-[2.5]" />
          <p className="font-display font-bold text-xl">Drop your pic!</p>
        </div>
      )}
    </section>
  );
}
