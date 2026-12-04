import { FabricSwatch } from '../data/products';

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(url: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });

  imageCache.set(url, promise);
  return promise;
}

/**
 * Recolors a green-screen studio photograph (front/side/back) onto an offscreen canvas
 * using the exact satin chroma-key formula from the WebGL shader.
 */
export async function renderRecoloredStudioDataUrl(
  imageUrl: string,
  swatch: FabricSwatch,
  options?: {
    mirror?: boolean;
    cropCenterStrip?: boolean;
    width?: number;
    height?: number;
  }
): Promise<string> {
  const img = await loadImage(imageUrl);
  const w = options?.width ?? 320;
  const h = options?.height ?? 440;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return imageUrl;

  ctx.save();
  if (options?.mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  if (options?.cropCenterStrip) {
    // Tightly frame the modest full-length figure standing on the glowing floor ring
    const sx = img.width * 0.34;
    const sy = img.height * 0.05;
    const sw = img.width * 0.32;
    const sh = img.height * 0.87;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  } else {
    // 3:4 portrait crop centered on the figure
    const targetAspect = w / h;
    const sh = img.height * 0.92;
    const sw = Math.min(img.width, sh * targetAspect);
    const sx = (img.width - sw) * 0.5;
    const sy = img.height * 0.04;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const [cr, cg, cb] = swatch.linear;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;

    const maxRB = r > b ? r : b;
    const key = g > 0.001 ? (g - maxRB) / g : 0;

    let mask = 0;
    if (key > 0.03) {
      const t = Math.min(1, Math.max(0, (key - 0.03) / 0.13));
      mask = t * t * (3 - 2 * t);
    }

    // Despill residual green
    const dg = Math.min(g, 0.54 * (r + b));

    if (mask > 0.001) {
      const v = Math.min(1, g * 1.18);
      const spec = v * v * v * 0.36;
      const roomR = 0.055 * (1 - v) * 0.65;
      const roomG = 0.025 * (1 - v) * 0.65;
      const roomB = 0.11 * (1 - v) * 0.65;

      const nr = Math.min(1, cr * (0.46 + 1.06 * v) + spec + roomR);
      const ng = Math.min(1, cg * (0.46 + 1.06 * v) + spec + roomG);
      const nb = Math.min(1, cb * (0.46 + 1.06 * v) + spec + roomB);

      d[i] = Math.round((r + (nr - r) * mask) * 255);
      d[i + 1] = Math.round((dg + (ng - dg) * mask) * 255);
      d[i + 2] = Math.round((b + (nb - b) * mask) * 255);
    } else if (g > dg) {
      d[i + 1] = Math.round(dg * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.88);
}

/**
 * Cuts out the pale ivory modest satin dress from its dark plum background
 * and recolors its satin shading to match the chosen swatch.
 */
export async function renderRecoloredGarmentCutout(
  imageUrl: string,
  swatch: FabricSwatch,
  options?: { keepBackground?: boolean; width?: number; height?: number }
): Promise<string> {
  const img = await loadImage(imageUrl);
  const w = options?.width ?? 360;
  const h = options?.height ?? 480;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return imageUrl;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const [cr, cg, cb] = swatch.linear;

  // Sample corner background color (#1A1140-ish)
  const bgR = d[0] / 255;
  const bgG = d[1] / 255;
  const bgB = d[2] / 255;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const distBg = Math.hypot(r - bgR, g - bgG, b - bgB);
    // Warm ivory dress has high luminance and red/green > blue relative to dark plum background
    const warmth = (r + g) * 0.5 - b;
    const dressSignal = distBg * 1.15 + Math.max(0, warmth) * 0.65;

    let alpha = 0;
    if (dressSignal > 0.16) {
      const t = Math.min(1, (dressSignal - 0.16) / 0.2);
      alpha = t * t * (3 - 2 * t);
    }

    if (alpha > 0.005) {
      const v = Math.min(1, Math.max(0, (lum - 0.12) / 0.85));
      const spec = v * v * v * 0.34;
      const roomR = 0.045 * (1 - v);
      const roomG = 0.02 * (1 - v);
      const roomB = 0.095 * (1 - v);

      const nr = Math.min(1, cr * (0.44 + 1.04 * v) + spec + roomR);
      const ng = Math.min(1, cg * (0.44 + 1.04 * v) + spec + roomG);
      const nb = Math.min(1, cb * (0.44 + 1.04 * v) + spec + roomB);

      if (options?.keepBackground) {
        d[i] = Math.round((bgR + (nr - bgR) * alpha) * 255);
        d[i + 1] = Math.round((bgG + (ng - bgG) * alpha) * 255);
        d[i + 2] = Math.round((bgB + (nb - bgB) * alpha) * 255);
        d[i + 3] = 255;
      } else {
        d[i] = Math.round(nr * 255);
        d[i + 1] = Math.round(ng * 255);
        d[i + 2] = Math.round(nb * 255);
        d[i + 3] = Math.round(alpha * 255);
      }
    } else if (!options?.keepBackground) {
      d[i + 3] = 0;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}
