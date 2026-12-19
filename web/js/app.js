// PostSafe – main app. Everything runs on this device; nothing is uploaded.
import { loadPhoto, UnsupportedImageError } from './core/image.js';
import { readMetadata, countTags } from './core/metadata.js';
import { analyze, detectors, addDetector } from './detectors/index.js';
import { riskLevel } from './core/risk.js';
import { renderPhoto, exportSafe } from './core/redact.js';
import { drawMap } from './core/worldmap.js';
import { formatCoord } from './core/geo.js';

const VERSION = '0.1.0';
const $ = (id) => document.getElementById(id);
const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome?.runtime?.id ? globalThis.chrome : null;
const IS_EXTENSION = !!api;

const GROUPS = [
  ['location', 'Where it was taken'],
  ['identity', 'Who you are'],
  ['people', 'People'],
  ['device', 'Device and time'],
  ['manual', 'Areas you hid'],
];
const SEV_ORDER = { high: 0, medium: 1, low: 2 };

const state = {
  file: null,
  photo: null,
  tags: {},
  findings: [],
  regions: [],
  style: 'blur',
  showBoxes: true,
  drawing: false,
  previewScale: 1,
  savedUrl: null,
};

/* ---------- small helpers ---------- */
function setView(name) {
  document.body.dataset.state = name;
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}
let toastTimer;
function toast(msg, ms = 4200) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}
function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children) if (c != null) n.append(c);
  return n;
}
function storage(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch { /* storage can be unavailable; that's fine */ }
  return null;
}

/* ---------- theme ---------- */
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}
applyTheme(storage('postsafe-theme'));
$('themeBtn').addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';
  applyTheme(next);
  storage('postsafe-theme', next);
});

/* ---------- getting a photo ---------- */
$('pickBtn').addEventListener('click', (e) => { e.stopPropagation(); $('fileInput').click(); });
$('dropZone').addEventListener('click', () => $('fileInput').click());
$('dropZone').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('fileInput').click(); }
});
$('fileInput').addEventListener('change', (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (f) start(f);
});
$('sampleBtn').addEventListener('click', async (e) => {
  e.stopPropagation();
  const res = await fetch(new URL('../samples/street.jpg', import.meta.url));
  const blob = await res.blob();
  start(new File([blob], 'sample-street.jpg', { type: 'image/jpeg' }));
});

let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  if (![...(e.dataTransfer?.types || [])].includes('Files')) return;
  e.preventDefault();
  dragDepth++;
  $('dropVeil').hidden = false;
});
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) $('dropVeil').hidden = true;
});
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  $('dropVeil').hidden = true;
  const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif|gif)$/i.test(x.name));
  if (f) start(f);
});
window.addEventListener('paste', (e) => {
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
  if (f) start(f);
});

/* ---------- analysis ---------- */
function progressUI() {
  const list = $('progressList');
  list.replaceChildren(...detectors.map((d) => el('li', { 'data-id': d.id }, el('span', { class: 'st' }), el('span', { text: d.label }))));
  return (id, status, note) => {
    const li = list.querySelector(`[data-id="${id}"]`);
    if (!li) return;
    li.className = status;
    li.querySelector('.st').textContent = status === 'done' ? '✓' : '';
    if (note) li.lastChild.textContent = `${detectors.find((d) => d.id === id)?.label} — ${note}`;
  };
}

async function start(file) {
  state.file = file;
  if (state.savedUrl) URL.revokeObjectURL(state.savedUrl);
  state.savedUrl = null;
  let photo;
  try {
    photo = await loadPhoto(file);
  } catch (err) {
    toast(err instanceof UnsupportedImageError ? err.message : 'Sorry, this photo could not be opened.', 6000);
    return;
  }
  state.photo = photo;
  const wc = $('workCanvas');
  wc.width = photo.analysis.width;
  wc.height = photo.analysis.height;
  wc.getContext('2d').drawImage(photo.analysis, 0, 0);
  $('firstTimeNote').hidden = storage('postsafe-models') === 'ready';
  setView('working');

  state.tags = await readMetadata(file);
  const ctx = { file, tags: state.tags, bitmap: photo.bitmap, width: photo.width, height: photo.height, analysis: photo.analysis, scale: photo.scale };
  const started = performance.now();
  const findings = await analyze(ctx, progressUI());
  storage('postsafe-models', 'ready');
  // Keep the progress visible for a moment so people can see what was checked.
  const wait = Math.max(0, 700 - (performance.now() - started));
  await new Promise((r) => setTimeout(r, wait));
  setFindings(findings);
  showResults();
}

function setFindings(findings) {
  findings.sort((a, b) => GROUPS.findIndex((g) => g[0] === a.group) - GROUPS.findIndex((g) => g[0] === b.group)
    || SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
  state.regions = [];
  let n = 0;
  for (const f of findings) {
    if (!f.regions?.length) continue;
    f.number = ++n;
    for (const r of f.regions) {
      state.regions.push({ ...r, finding: f, hidden: !!f.hideByDefault });
    }
  }
  state.findings = findings;
}

/* ---------- results ---------- */
function showResults() {
  const { photo } = state;
  state.previewScale = Math.min(1, 1600 / Math.max(photo.width, photo.height));
  renderRisk();
  renderMap();
  renderFindings();
  renderPreview();
  renderBoxes();
  setView('results');
}

function renderRisk() {
  const risk = riskLevel(state.findings);
  const card = $('riskCard');
  card.className = `card risk level-${risk.level}`;
  $('riskLabel').textContent = risk.label;
  $('riskSummary').textContent = risk.summary;
  $('riskScore').textContent = state.findings.length;
  requestAnimationFrame(() => { $('riskArc').style.strokeDasharray = `${Math.max(risk.score, 2)} 100`; });
}

async function renderMap() {
  const gps = state.findings.find((f) => f.gps)?.gps;
  $('mapCard').hidden = !gps;
  if (!gps) return;
  $('coordText').textContent = formatCoord(gps.lat, gps.lon);
  const f = state.findings.find((x) => x.gps);
  const m = /taken (in|near) ([^.]+)\./.exec(f.detail);
  $('placeText').textContent = m ? `Taken ${m[1]} ${m[2]}` : 'Exact location found';
  try {
    $('mapBox').replaceChildren(await drawMap(gps.lat, gps.lon));
  } catch { /* the map is a nice extra; the text already says it all */ }
}

function findingRow(f) {
  const hasRegions = !!f.regions?.length;
  const lead = hasRegions
    ? el('span', { class: 'n', text: String(f.number) })
    : el('span', { class: 'n icon', text: f.group === 'location' ? '📍' : f.group === 'device' ? '📱' : '🪪', 'aria-hidden': 'true' });
  const body = el('div', {},
    el('span', { class: 'sev', text: f.severity === 'high' ? 'High risk' : f.severity === 'medium' ? 'Medium risk' : f.group === 'manual' ? 'Hidden by you' : 'Low risk' }),
    el('b', { text: f.title }),
    el('p', {}, f.quote ? el('q', { text: f.quote }) : null, f.quote ? ' — ' : null, f.detail),
    hasRegions ? null : el('span', { class: 'meta-tag', text: '✓ Removed when you save' }));
  let right;
  if (hasRegions) {
    const regs = state.regions.filter((r) => r.finding === f);
    const input = el('input', { type: 'checkbox', 'aria-label': `Hide ${f.title}` });
    input.checked = regs.every((r) => r.hidden);
    input.indeterminate = !input.checked && regs.some((r) => r.hidden);
    input.addEventListener('change', () => {
      for (const r of regs) r.hidden = input.checked;
      refresh();
    });
    right = el('div', {}, el('label', { class: 'switch' }, input, el('span')), el('span', { class: 'switch-label', text: 'Hide' }));
  }
  return el('div', { class: `finding sev-${f.severity}${f.group === 'manual' ? ' manual' : ''}`, 'data-id': f.id }, lead, body, right);
}

function renderFindings() {
  const list = $('findingList');
  list.replaceChildren();
  for (const [g, label] of GROUPS) {
    const items = state.findings.filter((f) => f.group === g);
    if (!items.length) continue;
    list.append(el('p', { class: 'group-title', text: label }), ...items.map(findingRow));
  }
  $('emptyNote').hidden = state.findings.length > 0;
}

function renderPreview() {
  const c = renderPhoto(state.photo.bitmap, state.regions, state.style, state.previewScale);
  const pc = $('previewCanvas');
  pc.width = c.width;
  pc.height = c.height;
  pc.getContext('2d').drawImage(c, 0, 0);
}

function renderBoxes() {
  const { width, height } = state.photo;
  const ov = $('overlay');
  ov.classList.toggle('hide-boxes', !state.showBoxes);
  ov.replaceChildren(...state.regions.map((r) => {
    const f = r.finding;
    const b = el('button', {
      type: 'button',
      class: `box sev-${f.severity}${r.shape === 'ellipse' ? ' ellipse' : ''}${r.hidden ? '' : ' off'}${f.group === 'manual' ? ' manual' : ''}`,
      'aria-label': `${r.hidden ? 'Show' : 'Hide'}: ${f.title}`,
      'aria-pressed': r.hidden ? 'true' : 'false',
      title: `${f.title} — tap to ${r.hidden ? 'show' : 'hide'}`,
    }, el('span', { class: 'badge', text: String(f.number) }));
    b.style.left = `${(r.x / width) * 100}%`;
    b.style.top = `${(r.y / height) * 100}%`;
    b.style.width = `${(r.w / width) * 100}%`;
    b.style.height = `${(r.h / height) * 100}%`;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.drawing) return;
      r.hidden = !r.hidden;
      refresh();
    });
    return b;
  }));
}

function refresh() {
  renderPreview();
  renderBoxes();
  renderFindings();
}

/* toolbar */
document.querySelectorAll('.seg button').forEach((btn) => btn.addEventListener('click', () => {
  state.style = btn.dataset.style;
  document.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-checked', String(b === btn)));
  renderPreview();
}));
$('boxesBtn').addEventListener('click', () => {
  state.showBoxes = !state.showBoxes;
  $('boxesBtn').setAttribute('aria-pressed', String(state.showBoxes));
  renderBoxes();
});
$('drawBtn').addEventListener('click', () => setDrawing(!state.drawing));
function setDrawing(on) {
  state.drawing = on;
  $('drawBtn').setAttribute('aria-pressed', String(on));
  $('stage').classList.toggle('drawing', on);
  if (on) toast('Drag over the part of the photo you want to hide.');
}

/* drawing a new area */
(() => {
  const stage = $('stage');
  let startPt = null;
  let draft = null;
  const toImage = (e) => {
    const r = stage.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * state.photo.width,
      y: ((e.clientY - r.top) / r.height) * state.photo.height,
      px: e.clientX - r.left,
      py: e.clientY - r.top,
    };
  };
  stage.addEventListener('pointerdown', (e) => {
    if (!state.drawing) return;
    e.preventDefault();
    stage.setPointerCapture(e.pointerId);
    startPt = toImage(e);
    draft = el('div', { class: 'draft' });
    stage.append(draft);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!startPt) return;
    const p = toImage(e);
    Object.assign(draft.style, {
      left: `${Math.min(p.px, startPt.px)}px`, top: `${Math.min(p.py, startPt.py)}px`,
      width: `${Math.abs(p.px - startPt.px)}px`, height: `${Math.abs(p.py - startPt.py)}px`,
    });
  });
  const finish = (e) => {
    if (!startPt) return;
    const p = toImage(e);
    draft?.remove();
    const box = { x: Math.min(p.x, startPt.x), y: Math.min(p.y, startPt.y), w: Math.abs(p.x - startPt.x), h: Math.abs(p.y - startPt.y) };
    startPt = null;
    // Ignore taps and tiny accidental drags.
    if (box.w * box.h < (state.photo.width * state.photo.height) / 4000) return;
    let manual = state.findings.find((f) => f.id === 'manual');
    if (!manual) {
      manual = { id: 'manual', group: 'manual', severity: 'low', title: 'Areas you chose to hide', detail: 'Tap a box on the photo to remove it.', regions: [] };
      manual.number = Math.max(0, ...state.findings.map((f) => f.number || 0)) + 1;
      state.findings.push(manual);
    }
    manual.regions.push(box);
    state.regions.push({ ...box, shape: 'rect', finding: manual, hidden: true });
    manual.title = manual.regions.length === 1 ? '1 area you chose to hide' : `${manual.regions.length} areas you chose to hide`;
    refresh();
  };
  stage.addEventListener('pointerup', finish);
  stage.addEventListener('pointercancel', () => { startPt = null; draft?.remove(); });
})();

/* ---------- saving ---------- */
$('saveBtn').addEventListener('click', save);
async function save() {
  const btn = $('saveBtn');
  btn.disabled = true;
  btn.textContent = 'Making it safe…';
  try {
    const { blob, width, height, scaled } = await exportSafe(state.photo.bitmap, state.regions, state.style, state.file.type);
    // Check our own work: read the saved file back and make sure nothing hidden is left.
    const left = await readMetadata(blob);
    const leftCount = countTags(left);
    if (state.savedUrl) URL.revokeObjectURL(state.savedUrl);
    state.savedUrl = URL.createObjectURL(blob);
    const base = (state.file.name || 'photo').replace(/\.[^.]+$/, '');
    const name = `${base}-postsafe.${blob.type === 'image/png' ? 'png' : 'jpg'}`;
    const dl = $('downloadBtn');
    dl.href = state.savedUrl;
    dl.download = name;
    state.savedFile = new File([blob], name, { type: blob.type });
    $('shareBtn').hidden = !(navigator.canShare && navigator.canShare({ files: [state.savedFile] }));

    const hiddenCount = state.regions.filter((r) => r.hidden).length;
    const kept = state.findings.filter((f) => f.regions?.length && f.group !== 'manual' && f.severity !== 'low'
      && state.regions.some((r) => r.finding === f && !r.hidden));
    const checks = [];
    const metaCount = countTags(state.tags);
    checks.push(leftCount === 0 && !Number.isFinite(left.latitude)
      ? ['ok', metaCount ? `Removed all hidden data (${metaCount} items, including ${state.tags.latitude != null ? 'GPS location, ' : ''}device and date). Checked: the new file has none.` : 'The new file has no hidden data. Checked.']
      : ['warn', 'Some hidden data could not be removed. Please do not share this file.']);
    if (hiddenCount) checks.push(['ok', `Hid ${hiddenCount === 1 ? '1 area' : `${hiddenCount} areas`} with ${state.style === 'box' ? 'black boxes' : state.style === 'pixelate' ? 'pixelation' : 'strong blur'}.`]);
    if (kept.length) checks.push(['warn', `You chose to keep visible: ${kept.map((f) => f.title.toLowerCase()).join(', ')}.`]);
    if (scaled) checks.push(['ok', `Saved at ${width} × ${height} pixels so it fits in your browser's memory.`]);
    $('savedChecks').replaceChildren(...checks.map(([k, t]) => el('li', { class: k === 'warn' ? 'warn' : '', text: t })));

    await drawCompare(blob);
    setView('saved');
  } catch (err) {
    toast(err.message || 'Saving failed. Please try again.', 6000);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Make it safe';
  }
}

async function drawCompare(blob) {
  const scale = Math.min(1, 1400 / Math.max(state.photo.width, state.photo.height));
  const before = renderPhoto(state.photo.bitmap, [], state.style, scale);
  const afterBmp = await createImageBitmap(blob);
  for (const [id, src] of [['beforeCanvas', before], ['afterCanvas', afterBmp]]) {
    const c = $(id);
    c.width = before.width;
    c.height = before.height;
    c.getContext('2d').drawImage(src, 0, 0, before.width, before.height);
  }
  afterBmp.close?.();
  setCompare(50);
}
function setCompare(v) {
  $('beforeWrap').style.clipPath = `inset(0 ${100 - v}% 0 0)`;
  $('divider').style.left = `${v}%`;
  $('compareRange').value = v;
}
$('compareRange').addEventListener('input', (e) => setCompare(+e.target.value));
$('shareBtn').addEventListener('click', async () => {
  try { await navigator.share({ files: [state.savedFile], title: 'Photo' }); } catch { /* cancelled */ }
});
$('backBtn').addEventListener('click', () => setView('results'));
$('newBtn').addEventListener('click', () => setView('start'));
$('againBtn').addEventListener('click', () => setView('start'));

/* ---------- offline support (website only) ---------- */
const canUseSW = 'serviceWorker' in navigator && !IS_EXTENSION
  && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname));
if (canUseSW) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'postsafe-offline-ready') $('offlineChip').hidden = false;
  });
  navigator.serviceWorker.register('sw.js').then(async () => {
    const reg = await navigator.serviceWorker.ready;
    reg.active?.postMessage({ type: 'postsafe-status' });
  }).catch(() => {});
}

/* ---------- browser extension: "Check this image" from the right-click menu ---------- */
async function fromExtension() {
  const src = new URLSearchParams(location.search).get('src');
  if (!src) return;
  history.replaceState(null, '', location.pathname);
  let url;
  try { url = new URL(src); } catch { return; }
  if (!/^(https?|data):$/.test(url.protocol)) {
    toast('This image cannot be opened directly. Save it to your device and drop it here.', 7000);
    return;
  }
  const load = async () => {
    const res = await fetch(url.href, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok) throw new Error(String(res.status));
    const blob = await res.blob();
    const name = decodeURIComponent(url.pathname.split('/').pop() || 'image') || 'image';
    start(new File([blob], name, { type: blob.type }));
  };
  if (url.protocol === 'data:') return load().catch(() => toast('Could not open this image.'));
  const origins = [`${url.origin}/*`];
  const has = await api.permissions.contains({ origins }).catch(() => false);
  if (has) return load().catch(() => toast('Could not load this image. Save it and drop it here instead.', 7000));
  // Ask for permission for this one website only, and only when you click.
  const banner = el('div', { class: 'card privacy' },
    el('h2', { text: 'Allow PostSafe to load this image?' }),
    el('p', { text: `PostSafe needs permission to download the image from ${url.hostname}. It is only used to load images you right-click. Nothing is sent anywhere.` }),
    el('div', { class: 'drop-actions' },
      el('button', { class: 'btn btn-primary', type: 'button', text: `Allow for ${url.hostname}`, onclick: async () => {
        const ok = await api.permissions.request({ origins }).catch(() => false);
        banner.remove();
        if (ok) load().catch(() => toast('Could not load this image. Save it and drop it here instead.', 7000));
        else toast('No problem. You can still save the image and drop it here.');
      } }),
      el('button', { class: 'btn btn-ghost', type: 'button', text: 'Not now', onclick: () => banner.remove() })));
  document.querySelector('.view-start').prepend(banner);
}
if (IS_EXTENSION) fromExtension();

/* ---------- for plugin authors ---------- */
globalThis.PostSafe = Object.freeze({ version: VERSION, addDetector, detectors });
