// Reads text in the photo (signs, labels, numbers) with Tesseract OCR,
// running as WebAssembly inside the browser. The model ships with PostSafe.
import { isUsefulWord } from './textClassify.js';

const ROOT = new URL('../../', import.meta.url);
let workerPromise = null;

export function getOcrWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { default: Tesseract } = await import('../../vendor/tesseract/tesseract.esm.min.js');
      return Tesseract.createWorker('eng', 1, {
        workerPath: new URL('vendor/tesseract/worker.min.js', ROOT).href,
        corePath: new URL('vendor/tesseract/tesseract-core-simd-lstm.wasm.js', ROOT).href,
        langPath: new URL('models/tesseract', ROOT).href,
        gzip: true,
        workerBlobURL: false,
        cacheMethod: 'none',
      });
    })();
    workerPromise.catch(() => { workerPromise = null; });
  }
  return workerPromise;
}

// Text in photos comes in every color and size: white on green street signs,
// dark labels on parcels, yellow on black shop signs. One OCR pass misses some
// of them, so PostSafe looks at the photo a few different ways and combines the results.
// psm 11 = "sparse text", psm 3 = "automatic page layout".
const PASSES = [
  { scale: 1, filter: 'none', psm: '11' },
  { scale: 0.5, filter: 'grayscale(1) invert(1)', psm: '3' },
  { scale: 0.5, filter: 'grayscale(1) contrast(2)', psm: '11' },
];

function prepare(canvas, scale, filter) {
  if (scale === 1 && filter === 'none') return canvas;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(canvas.width * scale));
  c.height = Math.max(1, Math.round(canvas.height * scale));
  const ctx = c.getContext('2d');
  ctx.filter = filter;
  ctx.drawImage(canvas, 0, 0, c.width, c.height);
  return c;
}

function linesFrom(data, factor) {
  const lines = [];
  for (const block of data.blocks || []) {
    for (const para of block.paragraphs || []) {
      for (const line of para.lines || []) {
        const words = (line.words || []).filter(isUsefulWord);
        if (!words.length) continue;
        const x0 = Math.min(...words.map((w) => w.bbox.x0));
        const y0 = Math.min(...words.map((w) => w.bbox.y0));
        const x1 = Math.max(...words.map((w) => w.bbox.x1));
        const y1 = Math.max(...words.map((w) => w.bbox.y1));
        lines.push({
          text: words.map((w) => w.text).join(' '),
          confidence: words.reduce((s, w) => s + w.confidence, 0) / words.length,
          box: { x: x0 / factor, y: y0 / factor, w: (x1 - x0) / factor, h: (y1 - y0) / factor },
        });
      }
    }
  }
  return lines;
}

function overlap(a, b) {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const small = Math.min(a.w * a.h, b.w * b.h);
  return small > 0 ? (ix * iy) / small : 0;
}

function union(a, b) {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

/** Combines lines from several passes; where two lines cover the same spot, keeps the fuller one. */
export function mergeLines(all) {
  const kept = [];
  for (const line of all) {
    const twin = kept.find((k) => overlap(k.box, line.box) > 0.5);
    if (!twin) {
      kept.push({ ...line });
      continue;
    }
    const better = line.text.length > twin.text.length || (line.text.length === twin.text.length && line.confidence > twin.confidence);
    const box = union(twin.box, line.box);
    if (better) Object.assign(twin, line);
    twin.box = box;
  }
  return kept;
}

/**
 * Finds lines of text. Boxes are returned in the coordinates of the
 * original photo (`scale` = analysis size / original size).
 */
export async function readText(canvas, scale, passes = PASSES) {
  const worker = await getOcrWorker();
  const all = [];
  for (const p of passes) {
    await worker.setParameters({ tessedit_pageseg_mode: p.psm });
    const img = prepare(canvas, p.scale, p.filter);
    const { data } = await worker.recognize(img, {}, { text: false, blocks: true });
    all.push(...linesFrom(data, scale * p.scale));
  }
  return mergeLines(all);
}
