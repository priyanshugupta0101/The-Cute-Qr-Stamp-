import QRCode from 'qrcode';
import {
  ErrorCorrection,
  ScanReport,
  StampConfig,
} from '../types';
import { drawArtTemplate, drawHeartPath, roundRectPath } from './artwork';

export interface QrMatrix {
  size: number;
  version: number;
  data: boolean[];
  finderCenters: Array<{ row: number; col: number }>;
  alignmentCenters: Array<{ row: number; col: number }>;
  isFinderZone: (r: number, c: number) => boolean;
  isAlignmentZone: (r: number, c: number) => boolean;
  isTimingZone: (r: number, c: number) => boolean;
}

const ALIGNMENT_TABLE: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
  11: [6, 30, 54],
  12: [6, 32, 58],
  13: [6, 34, 62],
  14: [6, 26, 46, 66],
  15: [6, 26, 48, 70],
  16: [6, 26, 50, 74],
  17: [6, 30, 54, 78],
  18: [6, 30, 56, 82],
  19: [6, 30, 58, 86],
  20: [6, 34, 62, 90],
};

function getAlignmentCenters(version: number, size: number): Array<{ row: number; col: number }> {
  const coords = ALIGNMENT_TABLE[version] || [];
  if (coords.length === 0) return [];
  const centers: Array<{ row: number; col: number }> = [];
  for (const r of coords) {
    for (const c of coords) {
      // Skip corners overlapping the 3 finder patterns
      if (r <= 8 && c <= 8) continue;
      if (r <= 8 && c >= size - 9) continue;
      if (r >= size - 9 && c <= 8) continue;
      centers.push({ row: r, col: c });
    }
  }
  return centers;
}

export function generateQrMatrix(
  rawText: string,
  ec: ErrorCorrection
): QrMatrix {
  const safeText = rawText.trim() || 'https://example.com';
  const qr = QRCode.create(safeText, { errorCorrectionLevel: ec });
  const size = qr.modules.size;
  const version = Math.round((size - 17) / 4);
  const data: boolean[] = new Array(size * size);

  for (let i = 0; i < size * size; i++) {
    data[i] = Boolean(qr.modules.data[i]);
  }

  const finderCenters = [
    { row: 3, col: 3 },
    { row: 3, col: size - 4 },
    { row: size - 4, col: 3 },
  ];

  const alignmentCenters = getAlignmentCenters(version, size);

  const isFinderZone = (r: number, c: number) => {
    // 8x8 corner zones including 1-module separator
    if (r <= 7 && c <= 7) return true;
    if (r <= 7 && c >= size - 8) return true;
    if (r >= size - 8 && c <= 7) return true;
    return false;
  };

  const isAlignmentZone = (r: number, c: number) => {
    for (const ac of alignmentCenters) {
      if (Math.abs(r - ac.row) <= 2 && Math.abs(c - ac.col) <= 2) {
        return true;
      }
    }
    return false;
  };

  const isTimingZone = (r: number, c: number) => {
    if (isFinderZone(r, c)) return false;
    return r === 6 || c === 6;
  };

  return {
    size,
    version,
    data,
    finderCenters,
    alignmentCenters,
    isFinderZone,
    isAlignmentZone,
    isTimingZone,
  };
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function computeContrast(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

export function evaluateScanReport(config: StampConfig): ScanReport {
  const contrast = computeContrast(config.paperColor, config.inkColor);
  let score = 100;

  if (contrast < 3.5) score -= 50;
  else if (contrast < 5.5) score -= 22;

  if (config.dotSize < 0.65) score -= 22;
  else if (config.dotSize < 0.78) score -= 8;

  if (config.skinMode === 'blend' && config.artTemplate !== 'none') {
    if (config.scanSafety < 30) score -= 22;
    else if (config.scanSafety < 55) score -= 8;
  }

  if (!config.lockPatterns) score -= 18;

  if (config.spotlightEnabled && config.spotlightMode === 'window') {
    if (config.spotlightSize > 33) score -= 30;
    else if (config.spotlightSize > 25) score -= 14;
    if (config.errorCorrection === 'L') score -= 35;
    else if (config.errorCorrection === 'M') score -= 20;
  }

  if (config.dotStyle === 'diamond' && config.dotSize < 0.75) {
    score -= 10;
  }

  if (score >= 76) {
    return {
      level: 'great',
      label: 'Easy scan',
      tip: 'Strong contrast and crisp eyes for phone cameras.',
      contrast,
    };
  }
  if (score >= 52) {
    return {
      level: 'good',
      label: 'Good scan',
      tip: 'Try bumping Scan safety or using Error correction H for best results.',
      contrast,
    };
  }
  return {
    level: 'tricky',
    label: 'Test with camera',
    tip: 'Boost contrast, keep eyes locked, or shrink the spotlight window.',
    contrast,
  };
}

function isInsideSpotlight(
  nx: number,
  ny: number,
  config: StampConfig
): number {
  // Returns 0 outside, 1 deep inside (with soft transition edge)
  if (!config.spotlightEnabled) return 0;
  const cx = config.spotlightX / 100;
  const cy = config.spotlightY / 100;
  const r = config.spotlightSize / 100;
  const dx = nx - cx;
  const dy = ny - cy;

  let dist = 10;
  if (config.spotlightShape === 'circle') {
    dist = Math.hypot(dx, dy) / r;
  } else if (config.spotlightShape === 'square') {
    dist = Math.max(Math.abs(dx), Math.abs(dy)) / (r * 0.92);
  } else {
    // Heart normalized distance approximation
    const hx = dx / (r * 0.95);
    const hy = -(dy - r * 0.14) / (r * 0.95);
    const a = hx * hx + hy * hy - 0.65;
    const eq = a * a * a - hx * hx * hy * hy * hy * 1.15;
    dist = eq <= 0 ? 0.5 : 1 + Math.min(1, eq * 2.4);
  }

  if (dist <= 0.92) return 1;
  if (dist >= 1.06) return 0;
  return 1 - (dist - 0.92) / 0.14;
}

function getLayoutDimensions(config: StampConfig, targetWidth: number) {
  const isPlain = config.frameStyle === 'plain';
  const showFooter =
    !isPlain && (config.showCaption || config.showTag);

  if (isPlain) {
    const pad = targetWidth * 0.08;
    const qrSize = targetWidth - pad * 2;
    return {
      width: targetWidth,
      height: targetWidth,
      pad,
      qrX: pad,
      qrY: pad,
      qrSize,
      footerH: 0,
      innerInset: pad * 0.4,
    };
  }

  const isStamp = config.frameStyle === 'stamp';
  const outerMargin = isStamp ? targetWidth * 0.042 : targetWidth * 0.018;
  const innerPad = targetWidth * 0.055;
  const qrSize = targetWidth - (outerMargin + innerPad) * 2;
  const qrX = outerMargin + innerPad;
  const qrY = outerMargin + innerPad;
  const footerH = showFooter ? targetWidth * 0.175 : innerPad * 0.35;
  const height = qrY + qrSize + footerH + outerMargin + innerPad * 0.55;

  return {
    width: targetWidth,
    height,
    pad: outerMargin + innerPad,
    qrX,
    qrY,
    qrSize,
    footerH,
    innerInset: outerMargin,
  };
}

export interface RenderOptions {
  targetWidth?: number;
  uploadedImgEl?: HTMLImageElement | null;
}

export function renderQrStampToCanvas(
  canvas: HTMLCanvasElement,
  matrix: QrMatrix,
  config: StampConfig,
  options: RenderOptions = {}
) {
  const targetWidth = options.targetWidth ?? 1000;
  const layout = getLayoutDimensions(config, targetWidth);
  const { width, height, qrX, qrY, qrSize, innerInset } = layout;

  canvas.width = Math.round(width);
  canvas.height = Math.round(height);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);

  // Build offscreen artwork square canvas first (used for sampling + drawing)
  const artRes = Math.min(800, Math.round(qrSize));
  const artCanvas = document.createElement('canvas');
  artCanvas.width = artRes;
  artCanvas.height = artRes;
  const artCtx = artCanvas.getContext('2d');
  if (artCtx) {
    renderArtSource(artCtx, artRes, config, options.uploadedImgEl ?? null);
  }

  let artPixels: Uint8ClampedArray | null = null;
  if (artCtx && config.skinMode === 'tinted') {
    try {
      artPixels = artCtx.getImageData(0, 0, artRes, artRes).data;
    } catch {
      artPixels = null;
    }
  }

  // 1. Draw the outer stamp / card / plain paper shape onto an isolated layer
  //    so perforations cleanly cut transparent holes without erasing anything else.
  const stampLayer = document.createElement('canvas');
  stampLayer.width = canvas.width;
  stampLayer.height = canvas.height;
  const sctx = stampLayer.getContext('2d');
  if (!sctx) return;

  // Base paper fill
  sctx.fillStyle = config.paperColor;
  if (config.frameStyle === 'card') {
    const strokeW = Math.max(4, width * 0.012);
    roundRectPath(
      sctx,
      strokeW / 2,
      strokeW / 2,
      width - strokeW,
      height - strokeW,
      width * 0.055
    );
    sctx.fill();
    sctx.lineWidth = strokeW;
    sctx.strokeStyle = config.inkColor;
    sctx.stroke();
  } else if (config.frameStyle === 'plain') {
    roundRectPath(sctx, 0, 0, width, height, width * 0.06);
    sctx.fill();
  } else {
    // Stamp body
    roundRectPath(sctx, 0, 0, width, height, width * 0.016);
    sctx.fill();
  }

  // Inner thin ink border line for stamp/card
  if (config.frameStyle !== 'plain' && config.showInnerBorder) {
    const borderMargin =
      config.frameStyle === 'stamp' ? innerInset : width * 0.044;
    const borderRad = config.frameStyle === 'stamp' ? width * 0.014 : width * 0.036;
    sctx.save();
    sctx.strokeStyle = config.inkColor;
    sctx.lineWidth = Math.max(2.5, width * 0.006);
    roundRectPath(
      sctx,
      borderMargin,
      borderMargin,
      width - borderMargin * 2,
      height - borderMargin * 2,
      borderRad
    );
    sctx.stroke();
    sctx.restore();
  }

  // 2. Render QR Artwork + Modules inside rounded square
  const qrRadius = qrSize * 0.045;
  const cellSize = qrSize / matrix.size;
  const hasArt =
    Boolean(config.uploadedImage && options.uploadedImgEl) ||
    config.artTemplate !== 'none';

  sctx.save();
  roundRectPath(sctx, qrX, qrY, qrSize, qrSize, qrRadius);
  sctx.clip();

  // Fill QR box base with paper color
  sctx.fillStyle = config.paperColor;
  sctx.fillRect(qrX, qrY, qrSize, qrSize);

  // Draw artwork underneath when active
  if (hasArt && config.artOpacity > 0) {
    sctx.save();
    let alpha = config.artOpacity / 100;
    if (config.skinMode === 'solid') {
      alpha *= 0.16;
    } else if (config.skinMode === 'tinted') {
      alpha *= 0.24;
    } else {
      // Blend skin: gently soften very busy art if scanSafety is cranked near max
      const safetyFade = Math.max(0.58, 1 - Math.max(0, config.scanSafety - 55) * 0.0075);
      alpha *= safetyFade;
    }
    sctx.globalAlpha = alpha;
    sctx.drawImage(artCanvas, qrX, qrY, qrSize, qrSize);
    sctx.restore();
  }

  // Spotlight bright halo / glow backdrop
  if (config.spotlightEnabled) {
    const scx = qrX + (config.spotlightX / 100) * qrSize;
    const scy = qrY + (config.spotlightY / 100) * qrSize;
    const sr = (config.spotlightSize / 100) * qrSize;

    sctx.save();
    if (config.spotlightShape === 'circle') {
      sctx.beginPath();
      sctx.arc(scx, scy, sr, 0, Math.PI * 2);
    } else if (config.spotlightShape === 'square') {
      roundRectPath(sctx, scx - sr * 0.9, scy - sr * 0.9, sr * 1.8, sr * 1.8, sr * 0.35);
    } else {
      drawHeartPath(sctx, scx, scy, sr * 1.05);
    }
    sctx.clip();

    if (hasArt) {
      // Restore full-clarity crisp artwork inside spotlight
      sctx.drawImage(artCanvas, qrX, qrY, qrSize, qrSize);
      if (config.spotlightMode === 'glow') {
        sctx.fillStyle = 'rgba(255,255,255,0.12)';
        sctx.fillRect(qrX, qrY, qrSize, qrSize);
      }
    } else {
      sctx.fillStyle = 'rgba(255,255,255,0.65)';
      sctx.fillRect(qrX, qrY, qrSize, qrSize);
    }
    sctx.restore();

    // Soft spotlight outline ring
    sctx.save();
    sctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    sctx.lineWidth = Math.max(2, qrSize * 0.008);
    if (config.spotlightShape === 'circle') {
      sctx.beginPath();
      sctx.arc(scx, scy, sr, 0, Math.PI * 2);
    } else if (config.spotlightShape === 'square') {
      roundRectPath(sctx, scx - sr * 0.9, scy - sr * 0.9, sr * 1.8, sr * 1.8, sr * 0.35);
    } else {
      drawHeartPath(sctx, scx, scy, sr * 1.05);
    }
    sctx.stroke();
    sctx.restore();
  }

  // Clear crisp paper quiet backing around finder patterns when locked
  if (config.lockPatterns) {
    sctx.fillStyle = config.paperColor;
    const fpad = cellSize * 0.14;
    // Top-left separator box
    roundRectPath(
      sctx,
      qrX - fpad,
      qrY - fpad,
      cellSize * 8 + fpad,
      cellSize * 8 + fpad,
      cellSize * 1.8
    );
    sctx.fill();
    // Top-right separator box
    roundRectPath(
      sctx,
      qrX + (matrix.size - 8) * cellSize,
      qrY - fpad,
      cellSize * 8 + fpad,
      cellSize * 8 + fpad,
      cellSize * 1.8
    );
    sctx.fill();
    // Bottom-left separator box
    roundRectPath(
      sctx,
      qrX - fpad,
      qrY + (matrix.size - 8) * cellSize,
      cellSize * 8 + fpad,
      cellSize * 8 + fpad,
      cellSize * 1.8
    );
    sctx.fill();
  }

  // Pre-compute ink RGB for tinted mode
  const [inkR, inkG, inkB] = hexToRgb(config.inkColor);
  const [papR, papG, papB] = hexToRgb(config.paperColor);
  const safetyNorm = config.scanSafety / 100;

  // Draw data & timing modules
  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (matrix.isFinderZone(r, c)) continue;
      if (config.lockPatterns && matrix.isAlignmentZone(r, c)) continue;

      const isDark = matrix.data[r * matrix.size + c];
      const isTiming = matrix.isTimingZone(r, c);
      const cx = qrX + (c + 0.5) * cellSize;
      const cy = qrY + (r + 0.5) * cellSize;
      const nx = (c + 0.5) / matrix.size;
      const ny = (r + 0.5) / matrix.size;

      // Spotlight factor (never affect locked timing patterns)
      const spot =
        isTiming && config.lockPatterns ? 0 : isInsideSpotlight(nx, ny, config);

      if (spot > 0.75 && config.spotlightMode === 'window') {
        continue;
      }

      const scaleFactor =
        spot > 0
          ? config.spotlightMode === 'glow'
            ? 1 - spot * 0.64
            : 1 - spot * 0.5
          : 1;

      if (isTiming && config.lockPatterns) {
        // Iconic crisp alternating dot timing strip just like the screenshot!
        sctx.fillStyle = isDark ? config.inkColor : config.paperColor;
        const tr = cellSize * 0.42;
        sctx.beginPath();
        sctx.arc(cx, cy, tr, 0, Math.PI * 2);
        sctx.fill();
        continue;
      }

      if (!isDark) {
        // Subtle light-module boost when art blend + scan safety are enabled
        if (hasArt && config.skinMode === 'blend' && safetyNorm > 0.08) {
          const boostAlpha = safetyNorm * 0.34 * (1 - spot);
          if (boostAlpha > 0.02) {
            sctx.fillStyle = `rgba(${papR}, ${papG}, ${papB}, ${boostAlpha.toFixed(3)})`;
            const lr = cellSize * 0.44;
            sctx.beginPath();
            sctx.arc(cx, cy, lr, 0, Math.PI * 2);
            sctx.fill();
          }
        }
        continue;
      }

      // Compute dot fill color
      let fillColor = config.inkColor;
      if (config.skinMode === 'tinted' && artPixels) {
        const px = Math.min(artRes - 1, Math.floor(nx * artRes));
        const py = Math.min(artRes - 1, Math.floor(ny * artRes));
        const idx = (py * artRes + px) * 4;
        const ar = artPixels[idx];
        const ag = artPixels[idx + 1];
        const ab = artPixels[idx + 2];
        // Blend art hue deeply with ink so it stays reliably dark & scannable
        const mix = 0.52 - safetyNorm * 0.25;
        const fr = Math.round(inkR * (1 - mix) + ar * 0.55 * mix);
        const fg = Math.round(inkG * (1 - mix) + ag * 0.55 * mix);
        const fb = Math.round(inkB * (1 - mix) + ab * 0.55 * mix);
        fillColor = `rgb(${fr}, ${fg}, ${fb})`;
      }

      const drawSize = cellSize * config.dotSize * scaleFactor;
      sctx.fillStyle = fillColor;

      // Subtle paper halo behind dark dot when art is busy and scan safety is high
      if (hasArt && config.skinMode === 'blend' && safetyNorm > 0.78 && config.dotStyle !== 'diamond') {
        sctx.fillStyle = `rgba(${papR}, ${papG}, ${papB}, ${((safetyNorm - 0.78) * 1.4).toFixed(3)})`;
        sctx.beginPath();
        sctx.arc(cx, cy, Math.min(cellSize * 0.52, drawSize * 0.62), 0, Math.PI * 2);
        sctx.fill();
        sctx.fillStyle = fillColor;
      }

      drawModuleShape(sctx, cx, cy, drawSize, config.dotStyle);
    }
  }

  // Draw chunky cute Finder Eyes (3 corners)
  for (const fc of matrix.finderCenters) {
    drawFinderEye(
      sctx,
      qrX + (fc.col - 3) * cellSize,
      qrY + (fc.row - 3) * cellSize,
      cellSize,
      config.inkColor,
      config.paperColor,
      config.dotStyle
    );
  }

  // Draw Alignment Patterns (e.g. bottom-right 5x5 eye on 29x29+ QR codes)
  for (const ac of matrix.alignmentCenters) {
    drawAlignmentEye(
      sctx,
      qrX + (ac.col - 2) * cellSize,
      qrY + (ac.row - 2) * cellSize,
      cellSize,
      config.inkColor,
      config.paperColor,
      config.dotStyle
    );
  }

  sctx.restore(); // End QR clip

  // 3. Draw Cute Caption & Tag/Price (stamp / card modes)
  if (config.frameStyle !== 'plain') {
    const borderMargin =
      config.frameStyle === 'stamp' ? innerInset : width * 0.044;
    const footerCenterY =
      qrY + qrSize + (height - borderMargin - (qrY + qrSize)) * 0.52;
    const textLeft = qrX + width * 0.008;
    const textRight = qrX + qrSize - width * 0.008;

    sctx.save();
    sctx.fillStyle = config.inkColor;
    sctx.textBaseline = 'middle';

    if (config.showCaption && config.caption.trim()) {
      sctx.textAlign = 'left';
      const maxCapW = config.showTag && config.tag.trim() ? qrSize * 0.62 : qrSize * 0.96;
      const capFontPx = Math.round(width * 0.056);
      sctx.font = `700 ${capFontPx}px "Fredoka", "Plus Jakarta Sans", sans-serif`;
      const trimmedCap = fitCanvasText(sctx, config.caption.trim(), maxCapW);
      sctx.fillText(trimmedCap, textLeft, footerCenterY + width * 0.006);
    }

    if (config.showTag && config.tag.trim()) {
      sctx.textAlign = 'right';
      const tagText = config.tag.trim();
      const tagScale = tagText.length > 4 ? 0.088 : 0.118;
      const tagFontPx = Math.round(width * tagScale);
      sctx.font = `700 ${tagFontPx}px "Fredoka", "Plus Jakarta Sans", sans-serif`;
      sctx.fillText(tagText, textRight, footerCenterY);
    }
    sctx.restore();
  }

  // 4. Punch crisp scalloped / round postage perforations around the stamp edges
  if (config.frameStyle === 'stamp' && config.showPerforation) {
    punchPerforations(
      sctx,
      width,
      height,
      config.perforationSize,
      config.perforationShape
    );
  }

  // Transfer isolated stamp layer onto final canvas
  ctx.drawImage(stampLayer, 0, 0);
}

function renderArtSource(
  ctx: CanvasRenderingContext2D,
  size: number,
  config: StampConfig,
  uploadedImgEl: HTMLImageElement | null
) {
  ctx.save();
  if (config.artBrightness !== 100) {
    ctx.filter = `brightness(${config.artBrightness}%)`;
  }

  if (config.uploadedImage && uploadedImgEl && uploadedImgEl.naturalWidth > 0) {
    ctx.fillStyle = config.paperColor;
    ctx.fillRect(0, 0, size, size);

    const iw = uploadedImgEl.naturalWidth;
    const ih = uploadedImgEl.naturalHeight;
    const baseScale = Math.max(size / iw, size / ih);
    const scale = baseScale * config.artZoom;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (size - dw) / 2 + (config.artOffsetX / 100) * (dw * 0.5);
    const dy = (size - dh) / 2 + (config.artOffsetY / 100) * (dh * 0.5);
    ctx.drawImage(uploadedImgEl, dx, dy, dw, dh);
  } else {
    drawArtTemplate(ctx, config.artTemplate, size, config.paperColor);
  }
  ctx.restore();
}

function drawModuleShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  style: StampConfig['dotStyle']
) {
  const half = size / 2;

  switch (style) {
    case 'circle': {
      ctx.beginPath();
      ctx.arc(cx, cy, half * 0.94, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'dots': {
      // Soft rounded chunky dot/squircle
      roundRectPath(ctx, cx - half * 0.9, cy - half * 0.9, size * 0.9, size * 0.9, size * 0.36);
      ctx.fill();
      break;
    }
    case 'square': {
      roundRectPath(ctx, cx - half, cy - half, size, size, size * 0.16);
      ctx.fill();
      break;
    }
    case 'diamond': {
      // Crisp 4-point sparkle-diamond matching the user's sunset QR stamp!
      const outer = half * 1.12;
      const ctrl = half * 0.22;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outer);
      ctx.quadraticCurveTo(cx + ctrl, cy - ctrl, cx + outer, cy);
      ctx.quadraticCurveTo(cx + ctrl, cy + ctrl, cx, cy + outer);
      ctx.quadraticCurveTo(cx - ctrl, cy + ctrl, cx - outer, cy);
      ctx.quadraticCurveTo(cx - ctrl, cy - ctrl, cx, cy - outer);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cellSize: number,
  inkColor: string,
  paperColor: string,
  dotStyle: StampConfig['dotStyle']
) {
  const outerSize = cellSize * 7;
  const innerGapSize = cellSize * 5;
  const centerSize = cellSize * 3;
  const isSharp = dotStyle === 'square';
  const rOuter = isSharp ? cellSize * 0.95 : cellSize * 1.85;
  const rGap = isSharp ? cellSize * 0.5 : cellSize * 1.18;
  const rCenter = isSharp ? cellSize * 0.45 : cellSize * 0.95;

  // Outer ring
  ctx.fillStyle = inkColor;
  roundRectPath(ctx, x, y, outerSize, outerSize, rOuter);
  ctx.fill();

  // Inner paper gap
  ctx.fillStyle = paperColor;
  roundRectPath(
    ctx,
    x + cellSize,
    y + cellSize,
    innerGapSize,
    innerGapSize,
    rGap
  );
  ctx.fill();

  // Center core
  ctx.fillStyle = inkColor;
  roundRectPath(
    ctx,
    x + cellSize * 2,
    y + cellSize * 2,
    centerSize,
    centerSize,
    rCenter
  );
  ctx.fill();
}

function drawAlignmentEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cellSize: number,
  inkColor: string,
  paperColor: string,
  dotStyle: StampConfig['dotStyle']
) {
  const outerSize = cellSize * 5;
  const gapSize = cellSize * 3;
  const isSharp = dotStyle === 'square';

  ctx.fillStyle = inkColor;
  roundRectPath(ctx, x, y, outerSize, outerSize, isSharp ? cellSize * 0.6 : cellSize * 1.35);
  ctx.fill();

  ctx.fillStyle = paperColor;
  roundRectPath(
    ctx,
    x + cellSize,
    y + cellSize,
    gapSize,
    gapSize,
    isSharp ? cellSize * 0.35 : cellSize * 0.85
  );
  ctx.fill();

  ctx.fillStyle = inkColor;
  ctx.beginPath();
  ctx.arc(x + cellSize * 2.5, y + cellSize * 2.5, cellSize * 0.62, 0, Math.PI * 2);
  ctx.fill();
}

function punchPerforations(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  perfSize: number,
  shape: StampConfig['perforationShape']
) {
  // Larger perfSize -> bigger, bolder holes spaced slightly further apart
  const radius = width * (0.014 + perfSize * 0.0022);
  const spacing = radius * (shape === 'scallop' ? 2.55 : 3.05);
  const inset = shape === 'scallop' ? 0 : radius * 0.16;

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';

  const countX = Math.max(8, Math.round((width - radius * 1.6) / spacing));
  const stepX = (width - radius * 1.6) / countX;
  for (let i = 0; i <= countX; i++) {
    const px = radius * 0.8 + i * stepX;
    // Top edge
    ctx.beginPath();
    ctx.arc(px, inset, radius, 0, Math.PI * 2);
    ctx.fill();
    // Bottom edge
    ctx.beginPath();
    ctx.arc(px, height - inset, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const countY = Math.max(9, Math.round((height - radius * 1.6) / spacing));
  const stepY = (height - radius * 1.6) / countY;
  for (let i = 0; i <= countY; i++) {
    const py = radius * 0.8 + i * stepY;
    // Left edge
    ctx.beginPath();
    ctx.arc(inset, py, radius, 0, Math.PI * 2);
    ctx.fill();
    // Right edge
    ctx.beginPath();
    ctx.arc(width - inset, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function fitCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 2 && ctx.measureText(clipped + '…').width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return clipped + '…';
}

/**
 * Generates a crisp standalone SVG string (embeds rasterized artwork layer if art is enabled
 * so the downloaded SVG stays visually identical to the canvas preview).
 */
export function buildStampSvg(
  matrix: QrMatrix,
  config: StampConfig,
  uploadedImgEl: HTMLImageElement | null
): string {
  const width = 1000;
  const layout = getLayoutDimensions(config, width);
  const { height, qrX, qrY, qrSize, innerInset } = layout;
  const cellSize = qrSize / matrix.size;
  const qrRadius = qrSize * 0.045;

  const hasArt =
    Boolean(config.uploadedImage && uploadedImgEl) ||
    config.artTemplate !== 'none';

  // Render clean art square data URL for SVG embedding
  let artDataUrl = '';
  if (hasArt && config.artOpacity > 0) {
    const artCanvas = document.createElement('canvas');
    artCanvas.width = 640;
    artCanvas.height = 640;
    const actx = artCanvas.getContext('2d');
    if (actx) {
      renderArtSource(actx, 640, config, uploadedImgEl);
      artDataUrl = artCanvas.toDataURL('image/png');
    }
  }

  const holes: string[] = [];
  if (config.frameStyle === 'stamp' && config.showPerforation) {
    const radius = width * (0.014 + config.perforationSize * 0.0022);
    const spacing = radius * (config.perforationShape === 'scallop' ? 2.55 : 3.05);
    const inset = config.perforationShape === 'scallop' ? 0 : radius * 0.16;

    const countX = Math.max(8, Math.round((width - radius * 1.6) / spacing));
    const stepX = (width - radius * 1.6) / countX;
    for (let i = 0; i <= countX; i++) {
      const px = radius * 0.8 + i * stepX;
      holes.push(`<circle cx="${px.toFixed(1)}" cy="${inset.toFixed(1)}" r="${radius.toFixed(1)}" fill="black"/>`);
      holes.push(`<circle cx="${px.toFixed(1)}" cy="${(height - inset).toFixed(1)}" r="${radius.toFixed(1)}" fill="black"/>`);
    }
    const countY = Math.max(9, Math.round((height - radius * 1.6) / spacing));
    const stepY = (height - radius * 1.6) / countY;
    for (let i = 0; i <= countY; i++) {
      const py = radius * 0.8 + i * stepY;
      holes.push(`<circle cx="${inset.toFixed(1)}" cy="${py.toFixed(1)}" r="${radius.toFixed(1)}" fill="black"/>`);
      holes.push(`<circle cx="${(width - inset).toFixed(1)}" cy="${py.toFixed(1)}" r="${radius.toFixed(1)}" fill="black"/>`);
    }
  }

  const shapes: string[] = [];
  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (matrix.isFinderZone(r, c)) continue;
      if (config.lockPatterns && matrix.isAlignmentZone(r, c)) continue;

      const isDark = matrix.data[r * matrix.size + c];
      const isTiming = matrix.isTimingZone(r, c);
      const cx = qrX + (c + 0.5) * cellSize;
      const cy = qrY + (r + 0.5) * cellSize;
      const nx = (c + 0.5) / matrix.size;
      const ny = (r + 0.5) / matrix.size;
      const spot =
        isTiming && config.lockPatterns ? 0 : isInsideSpotlight(nx, ny, config);

      if (spot > 0.75 && config.spotlightMode === 'window') continue;
      const scaleFactor =
        spot > 0 ? (config.spotlightMode === 'glow' ? 1 - spot * 0.64 : 1 - spot * 0.5) : 1;

      if (isTiming && config.lockPatterns) {
        const fill = isDark ? config.inkColor : config.paperColor;
        shapes.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(cellSize * 0.42).toFixed(1)}" fill="${fill}"/>`);
        continue;
      }

      if (!isDark) continue;

      const s = cellSize * config.dotSize * scaleFactor;
      const h = s / 2;
      if (config.dotStyle === 'circle') {
        shapes.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(h * 0.94).toFixed(1)}" fill="${config.inkColor}"/>`);
      } else if (config.dotStyle === 'dots') {
        shapes.push(`<rect x="${(cx - h * 0.9).toFixed(1)}" y="${(cy - h * 0.9).toFixed(1)}" width="${(s * 0.9).toFixed(1)}" height="${(s * 0.9).toFixed(1)}" rx="${(s * 0.36).toFixed(1)}" fill="${config.inkColor}"/>`);
      } else if (config.dotStyle === 'square') {
        shapes.push(`<rect x="${(cx - h).toFixed(1)}" y="${(cy - h).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" rx="${(s * 0.16).toFixed(1)}" fill="${config.inkColor}"/>`);
      } else {
        const outer = h * 1.12;
        const ctrl = h * 0.22;
        shapes.push(
          `<path d="M ${cx.toFixed(1)} ${(cy - outer).toFixed(1)} Q ${(cx + ctrl).toFixed(1)} ${(cy - ctrl).toFixed(1)} ${(cx + outer).toFixed(1)} ${cy.toFixed(1)} Q ${(cx + ctrl).toFixed(1)} ${(cy + ctrl).toFixed(1)} ${cx.toFixed(1)} ${(cy + outer).toFixed(1)} Q ${(cx - ctrl).toFixed(1)} ${(cy + ctrl).toFixed(1)} ${(cx - outer).toFixed(1)} ${cy.toFixed(1)} Q ${(cx - ctrl).toFixed(1)} ${(cy - ctrl).toFixed(1)} ${cx.toFixed(1)} ${(cy - outer).toFixed(1)} Z" fill="${config.inkColor}"/>`
        );
      }
    }
  }

  const eyeSvg = matrix.finderCenters
    .map((fc) => {
      const x = qrX + (fc.col - 3) * cellSize;
      const y = qrY + (fc.row - 3) * cellSize;
      const isSharp = config.dotStyle === 'square';
      const rO = isSharp ? cellSize * 0.95 : cellSize * 1.85;
      const rG = isSharp ? cellSize * 0.5 : cellSize * 1.18;
      const rC = isSharp ? cellSize * 0.45 : cellSize * 0.95;
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(cellSize * 7).toFixed(1)}" height="${(cellSize * 7).toFixed(1)}" rx="${rO.toFixed(1)}" fill="${config.inkColor}"/>
        <rect x="${(x + cellSize).toFixed(1)}" y="${(y + cellSize).toFixed(1)}" width="${(cellSize * 5).toFixed(1)}" height="${(cellSize * 5).toFixed(1)}" rx="${rG.toFixed(1)}" fill="${config.paperColor}"/>
        <rect x="${(x + cellSize * 2).toFixed(1)}" y="${(y + cellSize * 2).toFixed(1)}" width="${(cellSize * 3).toFixed(1)}" height="${(cellSize * 3).toFixed(1)}" rx="${rC.toFixed(1)}" fill="${config.inkColor}"/>
      `;
    })
    .join('');

  const alignSvg = matrix.alignmentCenters
    .map((ac) => {
      const x = qrX + (ac.col - 2) * cellSize;
      const y = qrY + (ac.row - 2) * cellSize;
      const isSharp = config.dotStyle === 'square';
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(cellSize * 5).toFixed(1)}" height="${(cellSize * 5).toFixed(1)}" rx="${(isSharp ? cellSize * 0.6 : cellSize * 1.35).toFixed(1)}" fill="${config.inkColor}"/>
        <rect x="${(x + cellSize).toFixed(1)}" y="${(y + cellSize).toFixed(1)}" width="${(cellSize * 3).toFixed(1)}" height="${(cellSize * 3).toFixed(1)}" rx="${(isSharp ? cellSize * 0.35 : cellSize * 0.85).toFixed(1)}" fill="${config.paperColor}"/>
        <circle cx="${(x + cellSize * 2.5).toFixed(1)}" cy="${(y + cellSize * 2.5).toFixed(1)}" r="${(cellSize * 0.62).toFixed(1)}" fill="${config.inkColor}"/>
      `;
    })
    .join('');

  const borderMargin =
    config.frameStyle === 'stamp' ? innerInset : width * 0.044;
  const footerY =
    qrY + qrSize + (height - borderMargin - (qrY + qrSize)) * 0.54;

  const escXml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const artAlpha =
    config.skinMode === 'solid'
      ? (config.artOpacity / 100) * 0.16
      : config.skinMode === 'tinted'
      ? (config.artOpacity / 100) * 0.24
      : (config.artOpacity / 100) *
        Math.max(0.58, 1 - Math.max(0, config.scanSafety - 55) * 0.0075);

  const maskDef =
    config.frameStyle === 'stamp' && config.showPerforation
      ? `<mask id="perfMask"><rect width="${width}" height="${height}" fill="white"/>${holes.join('')}</mask>`
      : '';

  const outerShape =
    config.frameStyle === 'card'
      ? `<rect x="6" y="6" width="${width - 12}" height="${height - 12}" rx="${(width * 0.055).toFixed(1)}" fill="${config.paperColor}" stroke="${config.inkColor}" stroke-width="12"/>`
      : config.frameStyle === 'plain'
      ? `<rect width="${width}" height="${height}" rx="${(width * 0.06).toFixed(1)}" fill="${config.paperColor}"/>`
      : `<rect width="${width}" height="${height}" rx="${(width * 0.016).toFixed(1)}" fill="${config.paperColor}"/>`;

  const innerBorder =
    config.frameStyle !== 'plain' && config.showInnerBorder
      ? `<rect x="${borderMargin.toFixed(1)}" y="${borderMargin.toFixed(1)}" width="${(width - borderMargin * 2).toFixed(1)}" height="${(height - borderMargin * 2).toFixed(1)}" rx="${(config.frameStyle === 'stamp' ? width * 0.014 : width * 0.036).toFixed(1)}" fill="none" stroke="${config.inkColor}" stroke-width="6"/>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${Math.round(height)}" width="${width}" height="${Math.round(height)}">
  <defs>
    ${maskDef}
    <clipPath id="qrClip">
      <rect x="${qrX.toFixed(1)}" y="${qrY.toFixed(1)}" width="${qrSize.toFixed(1)}" height="${qrSize.toFixed(1)}" rx="${qrRadius.toFixed(1)}"/>
    </clipPath>
  </defs>
  <g${maskDef ? ' mask="url(#perfMask)"' : ''}>
    ${outerShape}
    ${innerBorder}
    <g clip-path="url(#qrClip)">
      <rect x="${qrX.toFixed(1)}" y="${qrY.toFixed(1)}" width="${qrSize.toFixed(1)}" height="${qrSize.toFixed(1)}" fill="${config.paperColor}"/>
      ${artDataUrl ? `<image href="${artDataUrl}" x="${qrX.toFixed(1)}" y="${qrY.toFixed(1)}" width="${qrSize.toFixed(1)}" height="${qrSize.toFixed(1)}" opacity="${artAlpha.toFixed(2)}"/>` : ''}
      ${config.lockPatterns ? `
        <rect x="${(qrX - cellSize * 0.2).toFixed(1)}" y="${(qrY - cellSize * 0.2).toFixed(1)}" width="${(cellSize * 8.2).toFixed(1)}" height="${(cellSize * 8.2).toFixed(1)}" rx="${(cellSize * 1.8).toFixed(1)}" fill="${config.paperColor}"/>
        <rect x="${(qrX + (matrix.size - 8) * cellSize).toFixed(1)}" y="${(qrY - cellSize * 0.2).toFixed(1)}" width="${(cellSize * 8.2).toFixed(1)}" height="${(cellSize * 8.2).toFixed(1)}" rx="${(cellSize * 1.8).toFixed(1)}" fill="${config.paperColor}"/>
        <rect x="${(qrX - cellSize * 0.2).toFixed(1)}" y="${(qrY + (matrix.size - 8) * cellSize).toFixed(1)}" width="${(cellSize * 8.2).toFixed(1)}" height="${(cellSize * 8.2).toFixed(1)}" rx="${(cellSize * 1.8).toFixed(1)}" fill="${config.paperColor}"/>
      ` : ''}
      ${shapes.join('\n      ')}
      ${eyeSvg}
      ${alignSvg}
    </g>
    ${config.frameStyle !== 'plain' && config.showCaption && config.caption.trim()
      ? `<text x="${(qrX + 8).toFixed(1)}" y="${footerY.toFixed(1)}" fill="${config.inkColor}" font-family="Fredoka, 'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="${Math.round(width * 0.056)}" dominant-baseline="middle">${escXml(config.caption.trim())}</text>`
      : ''}
    ${config.frameStyle !== 'plain' && config.showTag && config.tag.trim()
      ? `<text x="${(qrX + qrSize - 8).toFixed(1)}" y="${footerY.toFixed(1)}" fill="${config.inkColor}" font-family="Fredoka, 'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="${Math.round(width * (config.tag.trim().length > 4 ? 0.088 : 0.118))}" text-anchor="end" dominant-baseline="middle">${escXml(config.tag.trim())}</text>`
      : ''}
  </g>
</svg>`;
}

export function slugifyFilename(caption: string): string {
  const clean = caption
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return clean ? `cute-qr-stamp-${clean}` : 'cute-qr-stamp';
}
