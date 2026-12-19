// Hides parts of a photo and creates the safe copy.
// The safe copy is a brand-new image drawn on a canvas, so it carries none of
// the original file's hidden data (EXIF, GPS, XMP, IPTC, thumbnails).
import { makeCanvas } from './image.js';

const MAX_PIXELS = 16_000_000; // Safari's canvas limit; larger photos are scaled down to fit

function expand(r, f, w, h) {
  const dx = r.w * f;
  const dy = r.h * f;
  const x = Math.max(0, r.x - dx);
  const y = Math.max(0, r.y - dy);
  return { x, y, w: Math.min(w - x, r.w + 2 * dx), h: Math.min(h - y, r.h + 2 * dy), shape: r.shape };
}

function shapePath(ctx, r) {
  ctx.beginPath();
  if (r.shape === 'ellipse') {
    ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
  } else if (ctx.roundRect) {
    ctx.roundRect(r.x, r.y, r.w, r.h, Math.min(r.w, r.h) * 0.12);
  } else {
    ctx.rect(r.x, r.y, r.w, r.h);
  }
}

/** Hides one region. `ctx` draws on a canvas that already holds the photo. */
export function hideRegion(ctx, region, style) {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const r = expand(region, region.shape === 'ellipse' ? 0.08 : 0.15, cw, ch);
  if (r.w < 1 || r.h < 1) return;
  ctx.save();
  shapePath(ctx, r);
  ctx.clip();
  if (style === 'box') {
    ctx.fillStyle = '#111118';
    ctx.fillRect(r.x, r.y, r.w, r.h);
  } else {
    // Shrink the area to a few pixels, then stretch it back. Detail is gone for good,
    // unlike a light blur that tools could partly undo.
    const pixelate = style === 'pixelate';
    const cells = pixelate ? 8 : 5;
    const sw = Math.max(2, Math.round((r.w / Math.min(r.w, r.h)) * cells));
    const sh = Math.max(2, Math.round((r.h / Math.min(r.w, r.h)) * cells));
    const small = makeCanvas(sw, sh);
    const sctx = small.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(ctx.canvas, r.x, r.y, r.w, r.h, 0, 0, sw, sh);
    ctx.imageSmoothingEnabled = !pixelate;
    ctx.imageSmoothingQuality = 'high';
    if (!pixelate && 'filter' in ctx) ctx.filter = `blur(${Math.max(2, Math.min(r.w, r.h) / 14)}px)`;
    ctx.drawImage(small, 0, 0, sw, sh, r.x - (pixelate ? 0 : r.w * 0.05), r.y - (pixelate ? 0 : r.h * 0.05), r.w * (pixelate ? 1 : 1.1), r.h * (pixelate ? 1 : 1.1));
    ctx.filter = 'none';
    ctx.imageSmoothingEnabled = true;
    // A little grain so the area does not look like a flat smear.
    if (!pixelate) {
      const g = Math.max(2, Math.round(Math.min(r.w, r.h) / 40));
      ctx.globalAlpha = 0.07;
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#fff' : '#000';
        ctx.fillRect(r.x + Math.random() * r.w, r.y + Math.random() * r.h, g, g);
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/**
 * Draws the photo at `scale` and hides every region marked as hidden.
 * Region coordinates are in original-photo pixels.
 */
export function renderPhoto(bitmap, regions, style, scale = 1) {
  const c = makeCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  const ctx = c.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  for (const r of regions) {
    if (!r.hidden) continue;
    hideRegion(ctx, { x: r.x * scale, y: r.y * scale, w: r.w * scale, h: r.h * scale, shape: r.shape }, style);
  }
  return c;
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Creates the safe copy as a file. */
export async function exportSafe(bitmap, regions, style, originalType) {
  const pixels = bitmap.width * bitmap.height;
  let scale = pixels > MAX_PIXELS ? Math.sqrt(MAX_PIXELS / pixels) : 1;
  const type = /png/i.test(originalType) ? 'image/png' : 'image/jpeg';
  for (let attempt = 0; attempt < 3; attempt++) {
    const canvas = renderPhoto(bitmap, regions, style, scale);
    const blob = await toBlob(canvas, type, 0.92);
    if (blob) return { blob, width: canvas.width, height: canvas.height, scaled: scale < 1 };
    scale *= 0.7;
  }
  throw new Error('Your browser ran out of memory while saving. Try a smaller photo.');
}
