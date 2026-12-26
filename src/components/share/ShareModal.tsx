import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Sparkles, X } from 'lucide-react';
import { StampConfig } from '../../types/stamp';
import {
  QrMatrix,
  renderQrStampToCanvas,
  slugifyFilename,
} from '../../lib/qrEngine';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: StampConfig;
  matrix: QrMatrix;
  uploadedImgEl: HTMLImageElement | null;
  onNotify: (message: string) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function copyImageBlobBestEffort(blob: Blob): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof window.ClipboardItem === 'undefined'
  ) {
    return Promise.resolve(false);
  }
  return navigator.clipboard
    .write([new window.ClipboardItem({ 'image/png': blob })])
    .then(() => true)
    .catch(() => false);
}

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function canShareFile(file: File): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  );
}

function openInstagramDeepLink(isStory: boolean) {
  const webUrl = 'https://www.instagram.com/';

  if (!isMobileDevice()) {
    window.open(webUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  // Story -> Story camera; Feed/Post -> Create Post gallery picker
  const deepLink = isStory ? 'instagram://story-camera' : 'instagram://library';
  const startedAt = Date.now();
  const fallbackTimer = window.setTimeout(() => {
    if (document.visibilityState === 'visible' && Date.now() - startedAt < 2500) {
      window.open(webUrl, '_blank', 'noopener,noreferrer');
    }
  }, 1200);

  const cancelFallback = () => window.clearTimeout(fallbackTimer);
  window.addEventListener('pagehide', cancelFallback, { once: true });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') cancelFallback();
    },
    { once: true }
  );

  const link = document.createElement('a');
  link.href = deepLink;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function clampCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  let out = text;
  while (out.length > 3 && ctx.measureText(out).width > maxWidth) {
    out = `${out.slice(0, -2)}…`;
  }
  return out;
}

function buildStoryCanvas(
  matrix: QrMatrix,
  config: StampConfig,
  uploadedImgEl: HTMLImageElement | null
): HTMLCanvasElement {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Match the app's mint craft-mat stage background
  ctx.fillStyle = '#c2f5e6';
  ctx.fillRect(0, 0, width, height);

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(1, 'rgba(157, 140, 255, 0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(30, 145, 118, 0.18)';
  for (let y = 22; y < height; y += 44) {
    for (let x = 22; x < width; x += 44) {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle dashed inner border like StampPreview
  ctx.save();
  ctx.strokeStyle = 'rgba(30, 22, 53, 0.16)';
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 16]);
  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 52);
  ctx.stroke();
  ctx.restore();

  // Render the stamp in high resolution inside the Story safe zone
  const stampCanvas = document.createElement('canvas');
  renderQrStampToCanvas(stampCanvas, matrix, config, {
    targetWidth: 820,
    uploadedImgEl,
  });

  const captionText = config.caption.trim();
  const linkText = config.text.trim();
  const hasFooter = Boolean(captionText || linkText);
  const maxStampWidth = 780;
  const maxStampHeight = hasFooter ? 960 : 1080;
  const scale = Math.min(
    maxStampWidth / stampCanvas.width,
    maxStampHeight / stampCanvas.height,
    1
  );
  const drawW = stampCanvas.width * scale;
  const drawH = stampCanvas.height * scale;
  const drawX = (width - drawW) / 2;
  const drawY = hasFooter ? (height - drawH) / 2 - 110 : (height - drawH) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(30, 22, 53, 0.22)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 20;
  ctx.drawImage(stampCanvas, drawX, drawY, drawW, drawH);
  ctx.restore();

  let nextY = drawY + drawH + 56;

  // Optional caption pill below the stamp
  if (captionText) {
    ctx.save();
    ctx.font =
      '700 44px "Fredoka", "Plus Jakarta Sans", ui-rounded, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const displayCaption = clampCanvasText(ctx, captionText, 760);
    const pillWidth = Math.min(
      900,
      Math.max(260, ctx.measureText(displayCaption).width + 96)
    );
    const pillHeight = 92;
    const pillX = (width - pillWidth) / 2;

    ctx.fillStyle = '#1e1635';
    drawRoundedRect(ctx, pillX, nextY + 8, pillWidth, pillHeight, 46);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e1635';
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, pillX, nextY, pillWidth, pillHeight, 46);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e1635';
    ctx.fillText(displayCaption, width / 2, nextY + pillHeight / 2 + 2);
    ctx.restore();
    nextY += pillHeight + 28;
  }

  // Visible link pill so both the QR and the link are shown together
  if (linkText) {
    ctx.save();
    ctx.font = '600 30px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const displayLink = clampCanvasText(ctx, linkText, 780);
    const pillWidth = Math.min(
      900,
      Math.max(240, ctx.measureText(displayLink).width + 72)
    );
    const pillHeight = 68;
    const pillX = (width - pillWidth) / 2;
    const pillY = Math.min(nextY, height - 260);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = '#1e1635';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, pillX, pillY, pillWidth, pillHeight, 34);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e1635';
    ctx.fillText(displayLink, width / 2, pillY + pillHeight / 2 + 1);
    ctx.restore();
  }

  return canvas;
}

function InstagramIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="17.5" cy="6.5" r="1.3" fill="currentColor" />
    </svg>
  );
}

function WhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 11.7a8 8 0 0 1-11.8 7l-4.2 1.1 1.1-4.1A8 8 0 1 1 20 11.7Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.4 8.9c.2-.3.5-.3.7-.3h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.4.5c-.1.1-.2.3-.1.5.4.8 1.2 1.6 2.1 2 .2.1.4 0 .5-.1l.6-.6c.2-.2.4-.2.6-.1l1.5.7c.2.1.3.3.3.5v.5c0 .4-.4 1-.9 1.2-.5.2-1.3.3-2.4-.1-1.3-.4-2.8-1.4-4-2.9-1-1.2-1.6-2.5-1.5-3.4.1-.5.4-1 .8-1.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ShareModal({
  isOpen,
  onClose,
  config,
  matrix,
  uploadedImgEl,
  onNotify,
}: ShareModalProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showInstagramOptions, setShowInstagramOptions] = useState(false);
  const [statusHint, setStatusHint] = useState<string | null>(null);

  const shareText = config.text.trim();
  const shareCaption = config.caption.trim();
  const shareMessage = shareCaption
    ? shareText
      ? `${shareCaption}\n${shareText}`
      : shareCaption
    : shareText;

  // Reset modal sub-menu and hint when closed
  useEffect(() => {
    if (!isOpen) {
      setShowInstagramOptions(false);
      setStatusHint(null);
    }
  }, [isOpen]);

  // Close on Escape and lock page scrolling while open
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  // Render live stamp thumbnail inside the modal
  useEffect(() => {
    if (!isOpen) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const rafId = window.requestAnimationFrame(() => {
      renderQrStampToCanvas(canvas, matrix, config, {
        targetWidth: 480,
        uploadedImgEl,
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, matrix, config, uploadedImgEl]);

  const shareQrCanvas = useCallback(
    (
      canvas: HTMLCanvasElement,
      filename: string,
      title: string,
      onFallbackOpen: () => void,
      fallbackHint: string,
      sharedToast: string
    ) => {
      const dataUrl = canvas.toDataURL('image/png');
      const blob = dataUrlToBlob(dataUrl);
      const file = new File([blob], filename, { type: 'image/png' });

      // Pass the actual QR image + link synchronously inside the click gesture
      // so Instagram, Stories, and WhatsApp receive the QR PNG directly.
      if (canShareFile(file)) {
        navigator
          .share({
            files: [file],
            title,
            text: shareMessage,
          })
          .then(() => {
            onNotify(sharedToast);
            onClose();
          })
          .catch((err) => {
            if (err instanceof DOMException && err.name === 'AbortError') {
              return;
            }
            downloadDataUrl(dataUrl, filename);
            void copyImageBlobBestEffort(blob);
            onFallbackOpen();
            setStatusHint(fallbackHint);
            onNotify('QR image saved!');
          });
        return;
      }

      // Fallback for browsers without file sharing support
      downloadDataUrl(dataUrl, filename);
      void copyImageBlobBestEffort(blob);
      onFallbackOpen();
      setStatusHint(fallbackHint);
      onNotify('QR image copied & saved!');
    },
    [shareMessage, onNotify, onClose]
  );

  const handleShareInstagram = useCallback(() => {
    const exportCanvas = document.createElement('canvas');
    renderQrStampToCanvas(exportCanvas, matrix, config, {
      targetWidth: 1600,
      uploadedImgEl,
    });
    const filename = `${slugifyFilename(config.caption)}-instagram.png`;

    shareQrCanvas(
      exportCanvas,
      filename,
      'Cute QR Stamp',
      () => openInstagramDeepLink(false),
      'QR stamp saved & copied! In Instagram, pick it in Create (+) or paste it into a DM.',
      'Shared QR stamp to Instagram!'
    );
  }, [matrix, config, uploadedImgEl, shareQrCanvas]);

  const handleShareInstagramStory = useCallback(() => {
    const storyCanvas = buildStoryCanvas(matrix, config, uploadedImgEl);
    const filename = `${slugifyFilename(config.caption)}-story.png`;

    shareQrCanvas(
      storyCanvas,
      filename,
      'Cute QR Stamp Story',
      () => openInstagramDeepLink(true),
      '9:16 Story QR saved & copied! Select it in Instagram → Your Story to post with the link.',
      'Shared QR Story to Instagram!'
    );
  }, [matrix, config, uploadedImgEl, shareQrCanvas]);

  const handleShareWhatsApp = useCallback(() => {
    const exportCanvas = document.createElement('canvas');
    renderQrStampToCanvas(exportCanvas, matrix, config, {
      targetWidth: 1200,
      uploadedImgEl,
    });
    const filename = `${slugifyFilename(config.caption)}-whatsapp.png`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

    shareQrCanvas(
      exportCanvas,
      filename,
      'Cute QR Stamp',
      () => window.open(waUrl, '_blank', 'noopener,noreferrer'),
      'QR image copied & saved! Paste (Ctrl+V) or attach it in WhatsApp to send the QR with your link.',
      'Shared QR stamp to WhatsApp!'
    );
  }, [matrix, config, uploadedImgEl, shareMessage, shareQrCanvas]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-[3px] p-4"
    >
      <div className="ink-card w-full max-w-[440px] max-h-[90vh] overflow-y-auto rounded-[28px] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="share-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-ink"
            >
              Share your stamp
            </h2>
            <p className="text-xs sm:text-sm text-ink/65">
              Share your QR stamp and link to Instagram or WhatsApp.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share menu"
            className="ink-btn shrink-0 w-9 h-9 rounded-xl bg-cream flex items-center justify-center text-ink"
          >
            <X className="w-4 h-4 stroke-[2.75]" />
          </button>
        </div>

        <div className="relative stage-mint rounded-[22px] border-2 border-ink p-4 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-[16px] border-2 border-dashed border-ink/15"
          />
          <canvas
            ref={previewCanvasRef}
            aria-label="Preview of QR stamp to share"
            className="relative w-[132px] h-auto max-w-full drop-shadow-[0_10px_14px_rgba(30,22,53,0.2)]"
          />
        </div>

        <div className="space-y-3">
          <div className="space-y-2.5">
            <button
              type="button"
              aria-expanded={showInstagramOptions}
              onClick={() => setShowInstagramOptions((open) => !open)}
              className="ink-btn w-full rounded-2xl bg-[#ffe6f0] px-4 py-3.5 flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] border-2 border-ink text-white flex items-center justify-center">
                  <InstagramIcon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="font-display font-bold text-base text-ink leading-tight">
                    Instagram
                  </div>
                  <div className="text-xs text-ink/65 truncate">
                    Post QR to your Story, feed, or DMs
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 stroke-[2.5] text-ink shrink-0 transition-transform duration-150 ${
                  showInstagramOptions ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showInstagramOptions && (
              <div className="pl-3 sm:pl-4 space-y-2 border-l-[3px] border-ink/20 ml-5">
                <button
                  type="button"
                  onClick={handleShareInstagramStory}
                  className="ink-btn w-full rounded-xl bg-stamp-pink px-3.5 py-3 flex items-center gap-3 text-left"
                >
                  <Sparkles className="w-4.5 h-4.5 stroke-[2.5] text-ink shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-ink leading-tight">
                      Post to Instagram Story
                    </div>
                    <div className="text-[11px] text-ink/75">
                      9:16 Story image with QR &amp; visible link
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleShareInstagram}
                  className="ink-btn w-full rounded-xl bg-cream px-3.5 py-3 flex items-center gap-3 text-left"
                >
                  <InstagramIcon className="w-4.5 h-4.5 text-ink shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-ink leading-tight">
                      Share to Instagram
                    </div>
                    <div className="text-[11px] text-ink/65">
                      Send QR image as a post or in DMs
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="ink-btn w-full rounded-2xl bg-butter px-4 py-3.5 flex items-center gap-3 text-left"
          >
            <span className="shrink-0 w-10 h-10 rounded-xl bg-[#25d366] border-2 border-ink text-white flex items-center justify-center">
              <WhatsAppIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-ink leading-tight">
                WhatsApp
              </div>
              <div className="text-xs text-ink/65 truncate">
                Share the QR image and your link together
              </div>
            </div>
          </button>
        </div>

        {statusHint ? (
          <p className="rounded-xl bg-cream border-2 border-ink px-3.5 py-2.5 text-xs font-medium text-ink leading-snug">
            {statusHint}
          </p>
        ) : (
          <p className="text-[11px] text-ink/55 text-center leading-snug">
            Shares the actual QR image with your link via your device share
            menu. If unsupported, copies &amp; downloads the PNG automatically.
          </p>
        )}
      </div>
    </div>
  );
}
