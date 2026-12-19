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
// Each pass costs about a second on a phone, so keep this list short.
const PASSES = [
  { scale: 1, filter: 'none', psm: '11' },
  { scale: 0.5, filter: 'grayscale(1) invert(1)', psm: '3' },
  { scale: 0.5, filter: 'grayscale(1) contrast(2)', psm: '11' },
  { scale: 1, filter: 'grayscale(1) invert(1)', psm: '11' }, // light text on glass, dark signs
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

function sameSize(a, b) {
  return Math.max(a.h, b.h) / Math.max(1, Math.min(a.h, b.h)) <= 1.6;
}

const letters = (l) => l.text.replace(/\s/g, '').length;
const spaces = (l) => l.text.length - letters(l);

/** More characters wins; then fewer breaks ("HAWTHORNE" over "HAWT HORNE"); then confidence. */
function fuller(a, b) {
  if (letters(a) !== letters(b)) return letters(a) > letters(b);
  if (spaces(a) !== spaces(b)) return spaces(a) < spaces(b);
  return a.confidence > b.confidence;
}

/**
 * Combines lines from several passes. Where lines of a similar size cover the same spot,
 * they are the same text read twice: keep the fullest reading and one box around all of them.
 */
export function mergeLines(all) {
  const kept = [];
  for (const line of all) {
    const twins = kept.filter((k) => overlap(k.box, line.box) > 0.5 && sameSize(k.box, line.box));
    if (!twins.length) {
      kept.push({ ...line });
      continue;
    }
    const [first, ...rest] = twins;
    const best = [line, ...twins].reduce((a, b) => (fuller(b, a) ? b : a));
    const box = [line, ...twins].map((l) => l.box).reduce(union);
    Object.assign(first, { ...best, box });
    for (const extra of rest) kept.splice(kept.indexOf(extra), 1);
  }
  return kept;
}

function sameRow(a, b) {
  const h = Math.min(a.h, b.h);
  if (!sameSize(a, b) || Math.max(a.h, b.h) / Math.max(1, h) > 1.4) return false;
  const vertical = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  const gap = b.x - (a.x + a.w);
  return vertical / Math.max(1, h) >= 0.6 && gap >= -0.2 * h && gap <= 0.8 * h;
}

/**
 * Joins pieces of one line that OCR split apart, for example "JUNI" + "PER LN"
 * when a bolt sits between the letters of a street sign. Lines must come from one pass.
 */
export function joinSplitLines(lines) {
  const joined = [];
  for (const line of [...lines].sort((a, b) => a.box.x - b.box.x)) {
    const left = joined.find((j) => sameRow(j.box, line.box));
    if (!left) {
      joined.push({ ...line, box: { ...line.box } });
      continue;
    }
    // OCR cannot tell a space between words from a gap inside a word here, so keep a space.
    const chars = left.text.length + line.text.length;
    left.confidence = (left.confidence * left.text.length + line.confidence * line.text.length) / chars;
    left.text = `${left.text} ${line.text}`;
    left.box = union(left.box, line.box);
  }
  return joined;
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
    all.push(...joinSplitLines(linesFrom(data, scale * p.scale)));
  }
  return mergeLines(all);
}
