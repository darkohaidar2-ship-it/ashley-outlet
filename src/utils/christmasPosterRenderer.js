import { fetchImageBlob } from '../services/imageExportService';
import { getOptimizedImageUrl } from './imageUrl';

export const FORMAT_DIMENSIONS = {
  story: { width: 1080, height: 1920, ratio: '9:16', labelKu: 'ستۆری (9:16)', labelEn: 'Story 9:16' },
  post: { width: 1080, height: 1080, ratio: '1:1', labelKu: 'پۆست (1:1)', labelEn: 'Square 1:1' },
  portrait: { width: 1080, height: 1350, ratio: '4:5', labelKu: 'کاتەلۆگ (4:5)', labelEn: 'Portrait 4:5' },
};

export const POSTER_TEMPLATES = [
  {
    id: 'podium',
    nameKu: 'سەکۆی سپی کریسمس',
    nameEn: '3D Podium Stage',
    bestForKu: 'باشترین بۆ سێپایە، تەپڵەک و ئێکسسوارات',
    accent: '#0f766e',
    stageImage: '/christmas/podium-stage.jpg',
    defaultBlend: 'cutout',
    defaultScale: 0.78,
    defaultOffsetY: 0.06,
  },
  {
    id: 'velvet',
    nameKu: 'مەخمەڵی سوور و ئاڵتونی',
    nameEn: 'Velvet Royal Luxury',
    bestForKu: 'باشترین بۆ قەنەفە، کۆڕنەر و ژووری نووستن',
    accent: '#991b1b',
    stageImage: '/christmas/velvet-luxury.jpg',
    defaultBlend: 'frame',
    defaultScale: 0.88,
    defaultOffsetY: 0.0,
  },
  {
    id: 'frost',
    nameKu: 'بەفری شین و سوور',
    nameEn: 'Winter Ice & Crimson',
    bestForKu: 'گونجاو بۆ هەموو داشکاندن و مۆدێلەکان',
    accent: '#0284c7',
    stageImage: null,
    defaultBlend: 'cutout',
    defaultScale: 0.84,
    defaultOffsetY: 0.02,
  },
  {
    id: 'gold_showroom',
    nameKu: 'نماییشگای شەوانەی زێڕین',
    nameEn: 'Midnight Gold Showroom',
    bestForKu: 'بۆ سێتە شاهانە و بلاک فرایدەییەکان',
    accent: '#d97706',
    stageImage: null,
    defaultBlend: 'frame',
    defaultScale: 0.88,
    defaultOffsetY: 0.02,
  },
];

const imageCache = new Map();

/**
 * Loads an image URL (with CORS blob fallback for Supabase images) and caches the HTMLImageElement.
 */
export async function loadRenderableImage(url) {
  if (!url) return null;
  if (imageCache.has(url)) return imageCache.get(url);

  const loadFromSrc = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  try {
    // Local public assets load directly; remote URLs go through CORS-safe fetchImageBlob first
    if (url.startsWith('/') || url.startsWith('data:') || url.startsWith('blob:')) {
      const img = await loadFromSrc(url);
      imageCache.set(url, img);
      return img;
    }

    const optimized = getOptimizedImageUrl(url, 'hero') || url;
    const blob = await fetchImageBlob(optimized);
    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      const img = await loadFromSrc(objectUrl);
      imageCache.set(url, img);
      return img;
    }
  } catch (e) {
    // fallback direct attempt below
  }

  try {
    const img = await loadFromSrc(url);
    imageCache.set(url, img);
    return img;
  } catch {
    return null;
  }
}

/**
 * Edge-flood-fill white/near-white studio background removal for furniture & accessory photos.
 * Leaves interior whites intact by flooding only from image boundaries.
 */
export function removeWhiteBackdropFromImage(img, tolerance = 28) {
  const maxDim = 960;
  const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * ratio));
  const h = Math.max(1, Math.round(img.height * ratio));

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d', { willReadFrequently: true });
  octx.drawImage(img, 0, 0, w, h);

  const imageData = octx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const minCh = 255 - tolerance * 1.9;
  const maxDiff = tolerance * 1.1;

  const isBgLike = (idx) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    if (a < 20) return true;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC >= minCh && maxC - minC <= maxDiff;
  };

  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;

  const tryPush = (x, y) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    if (!isBgLike(pos * 4)) return;
    visited[pos] = 1;
    stack[sp++] = pos;
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (sp > 0) {
    const pos = stack[--sp];
    data[pos * 4 + 3] = 0;

    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) tryPush(x - 1, y);
    if (x < w - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < h - 1) tryPush(x, y + 1);
  }

  // Soft 1px feather pass next to cleared pixels to eliminate white halo
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const pos = y * w + x;
      if (!visited[pos]) {
        const hasClearedNeighbor =
          visited[pos - 1] || visited[pos + 1] || visited[pos - w] || visited[pos + w];
        if (hasClearedNeighbor) {
          const i = pos * 4;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (lum > 205) {
            data[i + 3] = Math.round(data[i + 3] * 0.45);
          }
        }
      }
    }
  }

  octx.putImageData(imageData, 0, 0);
  return off;
}

function drawCoverImage(ctx, img, dx, dy, dw, dh, focusY = 0.5) {
  const srcRatio = img.width / img.height;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (srcRatio > dstRatio) {
    sw = img.height * dstRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dstRatio;
    sy = (img.height - sh) * focusY;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawSnowflakes(ctx, width, height, count = 48, tint = 'rgba(255,255,255,0.75)') {
  ctx.save();
  for (let i = 0; i < count; i++) {
    // Deterministic seeded pattern so preview never flickers on slider drag
    const sx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const sy = ((Math.sin(i * 78.233) * 19341.123) % 1 + 1) % 1;
    const sr = ((Math.sin(i * 39.425) * 8512.77) % 1 + 1) % 1;
    const x = sx * width;
    const y = sy * height;
    const radius = 2 + sr * 6;
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.25 + sr * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPineCorners(ctx, width, height) {
  ctx.save();
  const clusters = [
    { cx: 0, cy: 0, startDeg: 0, endDeg: 95 },
    { cx: width, cy: 0, startDeg: 85, endDeg: 180 },
  ];
  for (const c of clusters) {
    for (let i = 0; i < 16; i++) {
      const ang = ((c.startDeg + (c.endDeg - c.startDeg) * (i / 15)) * Math.PI) / 180;
      const len = 110 + (i % 3) * 42;
      ctx.strokeStyle = i % 2 === 0 ? '#14532d' : '#166534';
      ctx.lineWidth = 10 - (i % 3) * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.cx, c.cy);
      ctx.lineTo(c.cx + Math.cos(ang) * len, c.cy + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawGoldBokeh(ctx, width, height, count = 34) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const sx = ((Math.sin(i * 91.7) * 24117.3) % 1 + 1) % 1;
    const sy = ((Math.sin(i * 44.3) * 17912.9) % 1 + 1) % 1;
    const sr = ((Math.sin(i * 19.1) * 9123.5) % 1 + 1) % 1;
    const x = sx * width;
    const y = sy * height;
    const r = 10 + sr * 48;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
    g.addColorStop(0.6, 'rgba(245, 158, 11, 0.08)');
    g.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Renders the full high-DPI Christmas poster onto a provided HTMLCanvasElement.
 */
export async function renderChristmasPoster({
  canvas,
  templateId = 'podium',
  format = 'story',
  productImg = null,
  stageImg = null,
  logoImg = null,
  model = {},
  categoryName = '',
  collectionName = '',
  headline = 'SEASONAL OFFER',
  subHeadline = 'ئۆفەری تایبەتی کریسمس و سەری ساڵ',
  blendMode = 'cutout', // 'cutout' | 'multiply' | 'frame'
  cutoutTolerance = 28,
  productScale = 0.8,
  offsetY = 0.04,
  showPrice = true,
  showFooter = true,
  currency = '$',
  aiBackgroundImg = null,
}) {
  if (!canvas) return;
  const dims = FORMAT_DIMENSIONS[format] || FORMAT_DIMENSIONS.story;
  const W = dims.width;
  const H = dims.height;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // If AI Stage mode generated a full composite background, draw it directly as the base
  if (aiBackgroundImg) {
    drawCoverImage(ctx, aiBackgroundImg, 0, 0, W, H, 0.5);
  } else if (templateId === 'podium') {
    if (stageImg) {
      // Slightly zoom height on portrait/story to preserve top foliage & bottom podium cleanly
      drawCoverImage(ctx, stageImg, 0, 0, W, H, 0.55);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#dbe4ec');
      grad.addColorStop(0.55, '#eef3f7');
      grad.addColorStop(1, '#cfd9e2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      drawPineCorners(ctx, W, H);
    }
    drawSnowflakes(ctx, W, H, 28, 'rgba(255,255,255,0.65)');
  } else if (templateId === 'velvet') {
    // Rich deep crimson velvet canvas
    const bgGrad = ctx.createRadialGradient(W * 0.72, H * 0.32, W * 0.05, W * 0.5, H * 0.5, H * 0.9);
    bgGrad.addColorStop(0, '#8f131d');
    bgGrad.addColorStop(0.5, '#590810');
    bgGrad.addColorStop(1, '#260306');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    if (stageImg) {
      // Blend right/top hero side softly while keeping bottom/left dark velvet clean for Ashley text & product
      ctx.save();
      ctx.globalAlpha = 0.85;
      if (format === 'story') {
        drawCoverImage(ctx, stageImg, 0, 0, W, Math.round(H * 0.44), 0.35);
      } else {
        drawCoverImage(ctx, stageImg, 0, 0, W, H, 0.4);
      }
      ctx.restore();

      // Cover mockup template dummy text on the left side with smooth velvet wash
      const wash = ctx.createLinearGradient(0, 0, W * 0.62, 0);
      wash.addColorStop(0, 'rgba(66, 6, 12, 0.96)');
      wash.addColorStop(0.7, 'rgba(66, 6, 12, 0.72)');
      wash.addColorStop(1, 'rgba(66, 6, 12, 0)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, H);

      const bottomWash = ctx.createLinearGradient(0, H * 0.28, 0, H * 0.75);
      bottomWash.addColorStop(0, 'rgba(42, 4, 8, 0)');
      bottomWash.addColorStop(0.35, 'rgba(42, 4, 8, 0.82)');
      bottomWash.addColorStop(1, 'rgba(28, 2, 5, 0.98)');
      ctx.fillStyle = bottomWash;
      ctx.fillRect(0, 0, W, H);
    }

    drawGoldBokeh(ctx, W, H, 26);

    // Metallic gold outer inner border
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 208, 118, 0.55)';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 26, 26, W - 52, H - 52, 34);
    ctx.stroke();
    ctx.restore();
  } else if (templateId === 'frost') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.45, '#e0f2fe');
    grad.addColorStop(1, '#f8fafc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Soft snowdrift hills at bottom
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.8);
    ctx.quadraticCurveTo(W * 0.25, H * 0.74, W * 0.55, H * 0.79);
    ctx.quadraticCurveTo(W * 0.82, H * 0.84, W, H * 0.77);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Top crimson festive banner strip
    ctx.save();
    ctx.fillStyle = '#dc2626';
    drawRoundedRect(ctx, 40, 36, W - 80, 128, 32);
    ctx.fill();
    ctx.restore();

    drawSnowflakes(ctx, W, H, 65, 'rgba(255,255,255,0.88)');
  } else {
    // gold_showroom
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#09090b');
    grad.addColorStop(0.55, '#18181b');
    grad.addColorStop(1, '#09090b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const floorGrad = ctx.createLinearGradient(0, H * 0.68, 0, H);
    floorGrad.addColorStop(0, '#1f1b18');
    floorGrad.addColorStop(1, '#050507');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, H * 0.68, W, H * 0.32);

    // Subtle showroom spotlight floor ring
    ctx.save();
    const glow = ctx.createRadialGradient(W / 2, H * 0.71, 20, W / 2, H * 0.71, W * 0.42);
    glow.addColorStop(0, 'rgba(245, 196, 81, 0.26)');
    glow.addColorStop(1, 'rgba(245, 196, 81, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(W / 2, H * 0.72, W * 0.44, H * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawGoldBokeh(ctx, W, H, 38);
    drawPineCorners(ctx, W, H);
  }

  // Header typography (Top Logo & Headline — skip painting over AI image unless showPrice/logo requested cleanly)
  if (!aiBackgroundImg) {
    if (templateId === 'podium') {
      // Top centered Ashley badge pill above SPECIAL OFFER
      if (logoImg) {
        const lw = 148;
        const lh = Math.round((logoImg.height / logoImg.width) * lw) || 44;
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        drawRoundedRect(ctx, W / 2 - (lw + 28) / 2, 18, lw + 28, Math.min(60, lh + 14), 999);
        ctx.fill();
        ctx.drawImage(logoImg, W / 2 - lw / 2, 25, lw, Math.min(44, lh));
        ctx.restore();
      }
      if (subHeadline) {
        ctx.save();
        ctx.font = 'bold 26px "42_Sarchia_Hawin", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#065f46';
        ctx.fillText(subHeadline, W / 2, format === 'story' ? H * 0.39 : H * 0.365);
        ctx.restore();
      }
    } else if (templateId === 'velvet') {
      ctx.save();
      if (logoImg) {
        const lw = 180;
        const lh = Math.min(54, Math.round((logoImg.height / logoImg.width) * lw) || 50);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        drawRoundedRect(ctx, 56, 52, lw + 30, lh + 20, 18);
        ctx.fill();
        ctx.drawImage(logoImg, 71, 62, lw, lh);
      }
      ctx.textAlign = 'start';
      ctx.direction = 'ltr';
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'italic 700 68px Georgia, "Times New Roman", serif';
      ctx.fillText('Merry Christmas', 58, logoImg ? 186 : 126);

      ctx.fillStyle = '#f5d076';
      ctx.font = '800 24px system-ui, sans-serif';
      ctx.fillText(headline.toUpperCase(), 60, logoImg ? 228 : 168);

      ctx.textAlign = 'right';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 28px "42_Sarchia_Hawin", system-ui, sans-serif';
      ctx.fillText(subHeadline, W - 58, H * (format === 'story' ? 0.38 : 0.27));
      ctx.restore();
    } else if (templateId === 'frost') {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.fillText(headline.toUpperCase(), W / 2, 100);
      ctx.font = '700 25px "42_Sarchia_Hawin", system-ui, sans-serif';
      ctx.fillStyle = '#fee2e2';
      ctx.fillText(subHeadline, W / 2, 138);
      if (logoImg) {
        const lw = 160;
        const lh = Math.min(54, Math.round((logoImg.height / logoImg.width) * lw) || 48);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        drawRoundedRect(ctx, W / 2 - (lw + 28) / 2, 182, lw + 28, lh + 16, 18);
        ctx.fill();
        ctx.drawImage(logoImg, W / 2 - lw / 2, 190, lw, lh);
      }
      ctx.restore();
    } else {
      // gold_showroom
      ctx.save();
      if (logoImg) {
        const lw = 185;
        const lh = Math.min(56, Math.round((logoImg.height / logoImg.width) * lw) || 50);
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        drawRoundedRect(ctx, W / 2 - (lw + 32) / 2, 42, lw + 32, lh + 18, 18);
        ctx.fill();
        ctx.drawImage(logoImg, W / 2 - lw / 2, 51, lw, lh);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 48px Georgia, serif';
      ctx.fillText(headline.toUpperCase(), W / 2, 168);
      ctx.fillStyle = '#e4e4e7';
      ctx.font = '600 28px "42_Sarchia_Hawin", system-ui, sans-serif';
      ctx.fillText(subHeadline, W / 2, 212);
      ctx.restore();
    }
  }

  // Draw the selected product on stage (skip when AI already fused the product into the scene!)
  if (!aiBackgroundImg && productImg) {
    const stageTopRatio = templateId === 'podium' ? (format === 'story' ? 0.41 : 0.36) : format === 'story' ? 0.39 : 0.24;
    const stageBottomRatio = templateId === 'podium' ? 0.785 : showPrice ? 0.74 : 0.84;
    const boxMaxW = (W - 110) * productScale;
    const boxMaxH = H * (stageBottomRatio - stageTopRatio) * productScale;
    const centerY = H * ((stageTopRatio + stageBottomRatio) / 2 + offsetY);

    let sourceForDraw = productImg;
    if (blendMode === 'cutout') {
      sourceForDraw = removeWhiteBackdropFromImage(productImg, cutoutTolerance);
    }

    const pRatio = sourceForDraw.width / sourceForDraw.height;
    let dw = boxMaxW;
    let dh = dw / pRatio;
    if (dh > boxMaxH) {
      dh = boxMaxH;
      dw = dh * pRatio;
    }

    const dx = (W - dw) / 2;
    const dy = centerY - dh / 2;

    if (blendMode === 'frame') {
      // Luxury framed showcase with gold/white border & crisp backdrop
      const pad = 20;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, dx - pad, dy - pad, dw + pad * 2, dh + pad * 2, 32);
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, dx - 6, dy - 6, dw + 12, dh + 12, 24);
      ctx.clip();
      ctx.drawImage(productImg, dx, dy, dw, dh);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = templateId === 'velvet' || templateId === 'gold_showroom' ? '#d4af37' : '#e2e8f0';
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, dx - pad, dy - pad, dw + pad * 2, dh + pad * 2, 32);
      ctx.stroke();
      ctx.restore();
    } else if (blendMode === 'multiply') {
      // Realistic soft contact shadow under product + multiply blend on light stages
      ctx.save();
      const shadowG = ctx.createRadialGradient(W / 2, dy + dh * 0.96, 10, W / 2, dy + dh * 0.96, dw * 0.46);
      shadowG.addColorStop(0, 'rgba(15, 23, 42, 0.35)');
      shadowG.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = shadowG;
      ctx.beginPath();
      ctx.ellipse(W / 2, dy + dh * 0.96, dw * 0.44, Math.max(16, dh * 0.08), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = templateId === 'podium' || templateId === 'frost' ? 'multiply' : 'source-over';
      ctx.drawImage(productImg, dx, dy, dw, dh);
      ctx.restore();
    } else {
      // Smart cutout with realistic contact shadow & drop shadow onto podium
      ctx.save();
      const shadowG = ctx.createRadialGradient(W / 2, dy + dh * 0.97, 8, W / 2, dy + dh * 0.97, dw * 0.44);
      shadowG.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
      shadowG.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowG;
      ctx.beginPath();
      ctx.ellipse(W / 2, dy + dh * 0.97, dw * 0.42, Math.max(16, dh * 0.08), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      ctx.drawImage(sourceForDraw, dx, dy, dw, dh);
      ctx.restore();
    }
  }

  // Price, Discount & Model Identity Card
  const hasPrice = Number(model?.salePrice || 0) > 0 || Number(model?.originalPrice || 0) > 0;
  if (showPrice && model?.name) {
    const cardW = W - 96;
    const isPodiumCompact = templateId === 'podium' && !aiBackgroundImg;
    const cardH = isPodiumCompact ? 124 : format === 'story' ? 196 : 162;
    const cardX = 48;
    const footerReserved = showFooter ? 82 : 24;
    const cardY = H - footerReserved - cardH;

    const isDark = templateId === 'velvet' || templateId === 'gold_showroom';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = isDark ? 'rgba(18, 8, 10, 0.90)' : 'rgba(255, 255, 255, 0.94)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(245, 208, 118, 0.65)' : templateId === 'podium' ? 'rgba(5, 150, 105, 0.35)' : 'rgba(220, 38, 38, 0.35)';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.stroke();
    ctx.restore();

    const orig = Number(model.originalPrice || 0);
    const sale = Number(model.salePrice || 0);
    const hasDiscount = orig > 0 && sale > 0 && orig > sale;
    const pct = hasDiscount ? Math.round(((orig - sale) / orig) * 100) : 0;

    // Left / Price Side
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    const priceX = cardX + 34;

    if (hasDiscount) {
      // Discount pill
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, priceX, cardY + 24, 128, 38, 999);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`-${pct}% OFF`, priceX + 64, cardY + 50);

      // Old price struck through
      ctx.textAlign = 'left';
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.font = '700 28px system-ui, sans-serif';
      const oldTxt = `${currency}${orig.toLocaleString()}`;
      ctx.fillText(oldTxt, priceX + 144, cardY + 52);
      const oldMetrics = ctx.measureText(oldTxt);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(priceX + 140, cardY + 43);
      ctx.lineTo(priceX + 148 + oldMetrics.width, cardY + 43);
      ctx.stroke();

      // Big Sale Price
      ctx.fillStyle = isDark ? '#fbbf24' : '#0f172a';
      ctx.font = `900 ${isPodiumCompact ? 50 : format === 'story' ? 68 : 56}px system-ui, sans-serif`;
      ctx.fillText(`${currency}${sale.toLocaleString()}`, priceX, cardY + (isPodiumCompact ? 108 : format === 'story' ? 142 : 124));
    } else if (hasPrice) {
      const displayP = sale > 0 ? sale : orig;
      ctx.fillStyle = isDark ? '#fbbf24' : '#0f172a';
      ctx.font = `900 ${isPodiumCompact ? 48 : format === 'story' ? 66 : 54}px system-ui, sans-serif`;
      ctx.fillText(`${currency}${displayP.toLocaleString()}`, priceX, cardY + (isPodiumCompact ? 84 : format === 'story' ? 124 : 110));
    }
    ctx.restore();

    // Right / Model Info Side
    ctx.save();
    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    const infoX = cardX + cardW - 34;

    if (!isPodiumCompact && (categoryName || collectionName)) {
      ctx.fillStyle = isDark ? '#fde68a' : '#0f766e';
      ctx.font = '700 22px "42_Sarchia_Hawin", system-ui, sans-serif';
      ctx.fillText([categoryName, collectionName].filter(Boolean).join(' • '), infoX, cardY + 48);
    }

    ctx.direction = 'ltr';
    ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
    ctx.font = `900 ${model.name.length > 18 ? 28 : 36}px system-ui, sans-serif`;
    ctx.fillText(model.name, infoX, cardY + (isPodiumCompact ? 56 : format === 'story' ? 104 : 94), cardW * 0.52);

    ctx.direction = 'rtl';
    ctx.fillStyle = isDark ? '#cbd5e1' : '#475569';
    ctx.font = '600 21px "42_Sarchia_Hawin", system-ui, sans-serif';
    const stockTxt = Number(model.stock || 0) > 0 ? `بەردەستە (${model.stock} دانە)` : 'ژمارەی دیاریکراو';
    ctx.fillText(stockTxt, infoX, cardY + (isPodiumCompact ? 98 : format === 'story' ? 152 : 132));
    ctx.restore();
  }

  // Clean Ashley Outlet Footer Pill Bar (also cleanly covers Podium watermark pills at bottom)
  if (showFooter) {
    const barH = 74;
    const barY = H - barH;
    ctx.save();
    ctx.fillStyle = templateId === 'velvet' ? '#1c0205' : templateId === 'gold_showroom' ? '#09090b' : '#064e3b';
    ctx.fillRect(0, barY, W, barH);

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, barY, W, 3);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    ctx.fillText('ashley-outlet.vercel.app', 42, barY + 46);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 23px "42_Sarchia_Hawin", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    ctx.fillText('ئاشڵی ئاوتلێت • سلێمانی', W - 42, barY + 46);
    ctx.restore();
  }
}

/**
 * Converts a local URL or image element into a clean compressed JPEG base64 string (max 1280px)
 * suitable for serverless Gemini API requests.
 */
export async function imageToCompressedBase64(url, maxDim = 1280) {
  const img = await loadRenderableImage(url);
  if (!img) throw new Error('وێنەکە بار نەبوو بۆ ئامادەکردن');

  const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * ratio));
  const h = Math.max(1, Math.round(img.height * ratio));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const dataUrl = c.toDataURL('image/jpeg', 0.88);
  return {
    base64: dataUrl.split(',')[1],
    mimeType: 'image/jpeg',
  };
}
