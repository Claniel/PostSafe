// Loads a photo into memory, upright (respecting the camera's rotation flag).

const ANALYSIS_MAX = 2000; // pixels on the long side used for the AI checks

export class UnsupportedImageError extends Error {}

export async function loadPhoto(blob) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    const type = (blob.type || '').toLowerCase();
    const name = (blob.name || '').toLowerCase();
    if (type.includes('heic') || type.includes('heif') || /\.(heic|heif)$/.test(name)) {
      throw new UnsupportedImageError('This browser cannot open HEIC photos. On iPhone, use Safari, or set Camera › Formats › “Most Compatible”.');
    }
    throw new UnsupportedImageError('This file could not be opened as a photo. Try a JPG, PNG or WebP image.');
  }
  const { width, height } = bitmap;
  const scale = Math.min(1, ANALYSIS_MAX / Math.max(width, height));
  const analysis = makeCanvas(Math.round(width * scale), Math.round(height * scale));
  const ctx = analysis.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, analysis.width, analysis.height);
  return { bitmap, width, height, analysis, scale };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

/** Copies part of a canvas into a new canvas. */
export function crop(source, x, y, w, h) {
  const c = makeCanvas(Math.round(w), Math.round(h));
  c.getContext('2d').drawImage(source, x, y, w, h, 0, 0, c.width, c.height);
  return c;
}
