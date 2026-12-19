// Finds faces with MediaPipe BlazeFace (via the Human library, TensorFlow.js).
// The model ships with PostSafe and runs on your graphics chip.
import { crop } from './image.js';

const ROOT = new URL('../../', import.meta.url);
let humanPromise = null;

const CONFIG = {
  modelBasePath: new URL('models/human/', ROOT).href,
  backend: 'webgl',
  wasmPath: new URL('vendor/human/', ROOT).href,
  debug: false,
  async: true,
  warmup: 'none',
  cacheSensitivity: 0,
  filter: { enabled: false },
  face: {
    enabled: true,
    detector: { modelPath: 'blazeface.json', rotation: false, maxDetected: 60, minConfidence: 0.45, iouThreshold: 0.3, skipFrames: 0, skipTime: 0, return: false },
    mesh: { enabled: false },
    iris: { enabled: false },
    emotion: { enabled: false },
    description: { enabled: false },
    antispoof: { enabled: false },
    liveness: { enabled: false },
    attention: { enabled: false },
    gear: { enabled: false },
  },
  body: { enabled: false },
  hand: { enabled: false },
  object: { enabled: false },
  gesture: { enabled: false },
  segmentation: { enabled: false },
};

export function getFaceModel() {
  if (!humanPromise) {
    humanPromise = (async () => {
      const { Human } = await import('../../vendor/human/human.esm.js');
      const human = new Human(CONFIG);
      await human.load();
      return human;
    })();
    humanPromise.catch(() => { humanPromise = null; });
  }
  return humanPromise;
}

function iou(a, b) {
  const x0 = Math.max(a.x, b.x);
  const y0 = Math.max(a.y, b.y);
  const x1 = Math.min(a.x + a.w, b.x + b.w);
  const y1 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
  const small = Math.min(a.w * a.h, b.w * b.h);
  return small > 0 ? inter / small : 0;
}

/** Keeps the best box where boxes overlap. */
export function mergeBoxes(boxes, threshold = 0.5) {
  const sorted = [...boxes].sort((a, b) => b.score - a.score);
  const kept = [];
  for (const b of sorted) if (!kept.some((k) => iou(k, b) > threshold)) kept.push(b);
  return kept;
}

const TILE_BIG = 0.3; // share of the tile width
const TILE_SURE = 0.75;

/** Splits the image into overlapping tiles so that small faces in the background are found too. */
function tiles(w, h) {
  const out = [{ x: 0, y: 0, w, h }];
  const n = Math.max(w, h) > 1400 ? 3 : Math.max(w, h) > 700 ? 2 : 1;
  if (n === 1) return out;
  const tw = w / n;
  const th = h / n;
  const pad = 0.25;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = Math.max(0, i * tw - tw * pad);
      const y = Math.max(0, j * th - th * pad);
      out.push({ x, y, w: Math.min(w - x, tw * (1 + 2 * pad)), h: Math.min(h - y, th * (1 + 2 * pad)) });
    }
  }
  return out;
}

/** Returns face boxes in the coordinates of the original photo. */
export async function findFaces(canvas, scale) {
  const human = await getFaceModel();
  const found = [];
  for (const t of tiles(canvas.width, canvas.height)) {
    const part = t.x === 0 && t.y === 0 && t.w === canvas.width && t.h === canvas.height ? canvas : crop(canvas, t.x, t.y, t.w, t.h);
    const res = await human.detect(part);
    const whole = part === canvas;
    for (const f of res.face || []) {
      const [bx, by, bw, bh] = f.box;
      if (bw < 8 || bh < 8) continue;
      const score = f.boxScore ?? f.score ?? 0;
      // Tiles are there to find small faces. A big, unsure box in a tile is usually a sweater,
      // flowers or a pattern: a real face that big is found in the whole-photo pass too.
      if (!whole && bw > TILE_BIG * t.w && score < TILE_SURE) continue;
      found.push({ x: (t.x + bx) / scale, y: (t.y + by) / scale, w: bw / scale, h: bh / scale, score });
    }
  }
  return mergeBoxes(found, 0.4);
}
