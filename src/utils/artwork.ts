import { ArtTemplateId } from '../types';

/**
 * Renders cute procedural high-resolution artwork onto a square canvas context.
 * The 'sunset' template closely captures the retro striped coral sun, bubblegum
 * pink sky, golden horizon, and cobalt ocean with orange sun reflection bands.
 */
export function drawArtTemplate(
  ctx: CanvasRenderingContext2D,
  template: ArtTemplateId,
  size: number,
  paperColor: string
) {
  ctx.save();
  ctx.fillStyle = paperColor;
  ctx.fillRect(0, 0, size, size);

  switch (template) {
    case 'sunset':
      drawRetroSunset(ctx, size);
      break;
    case 'strawberry':
      drawStrawberry(ctx, size);
      break;
    case 'clouds':
      drawSkyClouds(ctx, size);
      break;
    case 'checker':
      drawPastelChecker(ctx, size);
      break;
    case 'matcha':
      drawMatchaHills(ctx, size);
      break;
    case 'peachy':
      drawPeachyWaves(ctx, size);
      break;
    case 'disco':
      drawDiscoTwilight(ctx, size);
      break;
    case 'none':
    default:
      break;
  }

  ctx.restore();
}

function drawRetroSunset(ctx: CanvasRenderingContext2D, s: number) {
  const horizon = s * 0.62;

  // Sky gradient (pink -> peach -> warm butter gold)
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#ff7bc4');
  sky.addColorStop(0.28, '#ffa4b1');
  sky.addColorStop(0.64, '#ffc987');
  sky.addColorStop(1, '#ffd966');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, s, horizon + 1);

  // Subtle soft cloud puffs on the sides
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.arc(s * 0.16, s * 0.27, s * 0.055, 0, Math.PI * 2);
  ctx.arc(s * 0.22, s * 0.25, s * 0.04, 0, Math.PI * 2);
  ctx.arc(s * 0.78, s * 0.18, s * 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Giant striped retro sun
  const sunCx = s * 0.5;
  const sunCy = s * 0.56;
  const sunR = s * 0.305;

  ctx.save();
  ctx.beginPath();
  ctx.arc(sunCx, sunCy, sunR, 0, Math.PI * 2);
  ctx.clip();

  const sunGrad = ctx.createLinearGradient(0, sunCy - sunR, 0, horizon);
  sunGrad.addColorStop(0, '#ff531a');
  sunGrad.addColorStop(0.65, '#ff4514');
  sunGrad.addColorStop(1, '#ff7b1c');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunCx - sunR, sunCy - sunR, sunR * 2, sunR * 2);

  // Horizontal golden cut stripes across bottom half of sun
  const stripeColors = ['#ffaa4f', '#ffd26b', '#ffe07d'];
  const stripeStartY = s * 0.48;
  const stripeGap = s * 0.036;
  for (let i = 0; i < 4; i++) {
    const sy = stripeStartY + i * stripeGap;
    const sh = s * (0.008 + i * 0.0038);
    ctx.fillStyle = stripeColors[Math.min(i, stripeColors.length - 1)];
    ctx.fillRect(0, sy, s, sh);
  }
  ctx.restore();

  // Cobalt blue ocean
  const sea = ctx.createLinearGradient(0, horizon, 0, s);
  sea.addColorStop(0, '#1945ef');
  sea.addColorStop(1, '#0e33d1');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, s, s - horizon);

  // Tiny cute pastel wave arcs on ocean
  ctx.strokeStyle = 'rgba(135, 195, 255, 0.45)';
  ctx.lineWidth = Math.max(2, s * 0.011);
  ctx.lineCap = 'round';
  const waves = [
    [0.14, 0.88],
    [0.39, 0.84],
    [0.72, 0.87],
    [0.91, 0.82],
    [0.64, 0.72],
    [0.24, 0.75],
  ];
  for (const [wx, wy] of waves) {
    ctx.beginPath();
    ctx.arc(s * wx, s * wy, s * 0.025, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Sun reflection horizontal orange bars on ocean
  const reflCount = 6;
  for (let i = 0; i < reflCount; i++) {
    const t = i / (reflCount - 1);
    const ry = horizon + s * (0.03 + t * 0.255);
    const rw = s * (0.5 - t * 0.34);
    const rh = s * (0.022 - t * 0.005);
    ctx.fillStyle = i % 2 === 0 ? '#ff6a26' : '#ff8c3a';
    roundRectPath(ctx, sunCx - rw / 2, ry, rw, rh, rh / 2);
    ctx.fill();
  }
}

function drawStrawberry(ctx: CanvasRenderingContext2D, s: number) {
  // Warm blush base
  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#ffe1eb');
  grad.addColorStop(0.55, '#ffb7cf');
  grad.addColorStop(1, '#ff80ab');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Diagonal soft gingham stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  const band = s * 0.14;
  for (let x = 0; x < s; x += band * 2) {
    ctx.fillRect(x, 0, band, s);
  }
  for (let y = 0; y < s; y += band * 2) {
    ctx.fillRect(0, y, s, band);
  }

  // Big cute center heart
  ctx.save();
  ctx.translate(s * 0.5, s * 0.53);
  const hs = s * 0.34;
  ctx.beginPath();
  ctx.moveTo(0, hs * 0.65);
  ctx.bezierCurveTo(-hs * 1.15, hs * 0.1, -hs * 1.0, -hs * 0.9, 0, -hs * 0.32);
  ctx.bezierCurveTo(hs * 1.0, -hs * 0.9, hs * 1.15, hs * 0.1, 0, hs * 0.65);
  ctx.closePath();
  ctx.fillStyle = '#ff477e';
  ctx.fill();
  ctx.restore();

  // Floating mini cream sparkles/dots
  const dots = [
    [0.2, 0.2, 0.04],
    [0.82, 0.24, 0.045],
    [0.18, 0.76, 0.036],
    [0.8, 0.8, 0.042],
  ];
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  for (const [dx, dy, r] of dots) {
    ctx.beginPath();
    ctx.arc(s * dx, s * dy, s * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSkyClouds(ctx: CanvasRenderingContext2D, s: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, s);
  sky.addColorStop(0, '#5bb4ff');
  sky.addColorStop(0.55, '#9ed4ff');
  sky.addColorStop(1, '#dcf1ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, s, s);

  // Soft golden sun in upper right
  ctx.fillStyle = '#ffe169';
  ctx.beginPath();
  ctx.arc(s * 0.76, s * 0.24, s * 0.13, 0, Math.PI * 2);
  ctx.fill();

  // Big fluffy clouds
  const drawCloud = (cx: number, cy: number, sc: number, alpha: number) => {
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(cx - sc * 0.45, cy + sc * 0.08, sc * 0.36, 0, Math.PI * 2);
    ctx.arc(cx, cy - sc * 0.06, sc * 0.46, 0, Math.PI * 2);
    ctx.arc(cx + sc * 0.45, cy + sc * 0.08, sc * 0.34, 0, Math.PI * 2);
    ctx.fill();
  };

  drawCloud(s * 0.28, s * 0.45, s * 0.22, 0.94);
  drawCloud(s * 0.74, s * 0.64, s * 0.24, 0.96);
  drawCloud(s * 0.32, s * 0.84, s * 0.27, 0.88);
}

function drawPastelChecker(ctx: CanvasRenderingContext2D, s: number) {
  const cols = 6;
  const cell = s / cols;
  const palette = ['#ff9ecb', '#ffe97f', '#b8f2d8', '#ffd1a1'];
  for (let y = 0; y < cols; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = (x + y) % 2 === 0 ? (y < 3 ? 0 : 2) : y < 3 ? 1 : 3;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x * cell, y * cell, cell + 1, cell + 1);
    }
  }
  // Friendly center burst circle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.5, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function drawMatchaHills(ctx: CanvasRenderingContext2D, s: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, s * 0.6);
  sky.addColorStop(0, '#eefae0');
  sky.addColorStop(1, '#d3f0b6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, s, s);

  // Cream sun
  ctx.fillStyle = '#fff5bd';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.33, s * 0.16, 0, Math.PI * 2);
  ctx.fill();

  // Layered rolling hills
  ctx.fillStyle = '#9cd97d';
  ctx.beginPath();
  ctx.arc(s * 0.22, s * 0.96, s * 0.52, Math.PI, 0, false);
  ctx.lineTo(s, s);
  ctx.lineTo(0, s);
  ctx.fill();

  ctx.fillStyle = '#6db85c';
  ctx.beginPath();
  ctx.arc(s * 0.78, s * 1.0, s * 0.55, Math.PI, 0, false);
  ctx.lineTo(s, s);
  ctx.lineTo(0, s);
  ctx.fill();

  ctx.fillStyle = '#479447';
  ctx.beginPath();
  ctx.arc(s * 0.48, s * 1.12, s * 0.48, Math.PI, 0, false);
  ctx.lineTo(s, s);
  ctx.lineTo(0, s);
  ctx.fill();
}

function drawPeachyWaves(ctx: CanvasRenderingContext2D, s: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, s);
  bg.addColorStop(0, '#fff0c2');
  bg.addColorStop(0.5, '#ffb58a');
  bg.addColorStop(1, '#ff7373');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  const bands = [
    { y: 0.42, amp: 0.045, color: '#ff9671' },
    { y: 0.62, amp: 0.055, color: '#ff7068' },
    { y: 0.8, amp: 0.04, color: '#f2546d' },
  ];
  bands.forEach((b, idx) => {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(0, s);
    for (let x = 0; x <= s; x += 6) {
      const wave =
        Math.sin((x / s) * Math.PI * 2 + idx * 1.2) * s * b.amp + s * b.y;
      ctx.lineTo(x, wave);
    }
    ctx.lineTo(s, s);
    ctx.closePath();
    ctx.fill();
  });

  // Soft apricot orb
  ctx.fillStyle = '#fff3b8';
  ctx.beginPath();
  ctx.arc(s * 0.5, s * 0.28, s * 0.14, 0, Math.PI * 2);
  ctx.fill();
}

function drawDiscoTwilight(ctx: CanvasRenderingContext2D, s: number) {
  const grad = ctx.createLinearGradient(0, 0, s, s);
  grad.addColorStop(0, '#9b72ff');
  grad.addColorStop(0.45, '#ff6ec7');
  grad.addColorStop(0.8, '#ffb86c');
  grad.addColorStop(1, '#ffe47a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Subtle concentric rings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = s * 0.025;
  for (let r = 0.18; r <= 0.58; r += 0.14) {
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.5, s * r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft diamond glow center
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.28);
  ctx.lineTo(s * 0.72, s * 0.5);
  ctx.lineTo(s * 0.5, s * 0.72);
  ctx.lineTo(s * 0.28, s * 0.5);
  ctx.closePath();
  ctx.fill();
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawHeartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.beginPath();
  const topY = cy - r * 0.25;
  ctx.moveTo(cx, cy + r * 0.85);
  ctx.bezierCurveTo(
    cx - r * 1.15,
    cy + r * 0.2,
    cx - r * 1.1,
    topY - r * 0.75,
    cx,
    topY
  );
  ctx.bezierCurveTo(
    cx + r * 1.1,
    topY - r * 0.75,
    cx + r * 1.15,
    cy + r * 0.2,
    cx,
    cy + r * 0.85
  );
  ctx.closePath();
}
