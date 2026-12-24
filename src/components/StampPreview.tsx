import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  ImagePlus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ScanReport, StampConfig } from '../types';
import { QrMatrix, renderQrStampToCanvas } from '../utils/qrEngine';

interface StampPreviewProps {
  config: StampConfig;
  matrix: QrMatrix;
  uploadedImgEl: HTMLImageElement | null;
  scanReport: ScanReport;
  onImageDrop: (file: File) => void;
  onDownloadPng: () => void;
  onDownloadSvg: () => void;
  onCopyPng: () => Promise<boolean>;
}

export function StampPreview({
  config,
  matrix,
  uploadedImgEl,
  scanReport,
  onImageDrop,
  onDownloadPng,
  onDownloadSvg,
  onCopyPng,
}: StampPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = () =>
      renderQrStampToCanvas(canvas, matrix, config, {
        targetWidth: 960,
        uploadedImgEl,
      });
    draw();

    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) draw();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [matrix, config, uploadedImgEl]);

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

  const handleCopy = async () => {
    const ok = await onCopyPng();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      {/* Butter-yellow halftone preview stage */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative halftone-butter ink-card rounded-[28px] p-5 sm:p-8 flex flex-col items-center justify-center min-h-[380px] sm:min-h-[480px] lg:min-h-[540px] overflow-hidden transition-transform duration-150 ${
          isDragging ? 'ring-4 ring-stamp-pink ring-offset-2 scale-[0.995]' : ''
        }`}
      >
        {/* Top bar inside stage matching screenshot */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10 pointer-events-none">
          <div className="px-3.5 py-1.5 rounded-full bg-white/95 border-2 border-ink text-[12px] sm:text-xs font-semibold text-ink shadow-[0_2px_0_rgba(21,20,26,0.18)] whitespace-nowrap truncate max-w-[70%]">
            drop or paste a pic anywhere here
          </div>
          <div className="px-3 py-1.5 rounded-full bg-stamp-pink border-2 border-ink text-xs font-mono font-semibold text-ink tabular-nums shadow-[0_2px_0_#15141a] whitespace-nowrap shrink-0">
            {matrix.size} × {matrix.size}
          </div>
        </div>

        {/* Center tilted QR Stamp Canvas */}
        <div
          className={`relative mt-8 mb-3 flex items-center justify-center transition-transform duration-200 ease-out ${
            config.tiltPreview && config.frameStyle !== 'plain'
              ? '-rotate-[2.4deg] hover:rotate-0'
              : 'rotate-0'
          }`}
        >
          <canvas
            ref={canvasRef}
            aria-label={`QR stamp preview for ${config.text || 'link'}`}
            className="w-[248px] sm:w-[300px] lg:w-[330px] h-auto max-w-full drop-shadow-[0_12px_18px_rgba(21,20,26,0.22)]"
          />
        </div>

        {/* Drag overlay */}
        {isDragging && (
          <div className="absolute inset-0 bg-stamp-pink/90 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 z-20 text-ink">
            <ImagePlus className="w-10 h-10 stroke-[2.5]" />
            <p className="font-display font-bold text-xl">Drop your pic!</p>
          </div>
        )}

        {/* Quiet scanability note tucked at bottom */}
        <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-ink/85 bg-white/75 px-3 py-1 rounded-full">
          {scanReport.level === 'tricky' ? (
            <ShieldAlert className="w-3.5 h-3.5 text-[#b54708] stroke-[2.5]" />
          ) : (
            <ShieldCheck className="w-3.5 h-3.5 text-[#146c43] stroke-[2.5]" />
          )}
          <span>{scanReport.label}</span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span className="font-normal opacity-80">
            EC {config.errorCorrection}
          </span>
        </div>
      </div>

      {/* Prominent Download Action Bar */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
        <button
          type="button"
          onClick={onDownloadPng}
          className="ink-btn flex-1 min-w-[160px] flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-stamp-pink text-ink font-display font-bold text-base whitespace-nowrap"
        >
          <Download className="w-4.5 h-4.5 stroke-[2.75]" />
          <span>Download PNG</span>
        </button>

        <button
          type="button"
          onClick={onDownloadSvg}
          className="ink-btn inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-white text-ink font-display font-semibold text-sm whitespace-nowrap shrink-0"
        >
          <FileCode2 className="w-4 h-4 stroke-[2.5]" />
          <span>SVG</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="ink-btn inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-white text-ink font-display font-semibold text-sm whitespace-nowrap shrink-0"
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
  );
}
