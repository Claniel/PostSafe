// The list of checks PostSafe runs on every photo.
//
// Want to add your own check? Create a file in this folder that exports a
// detector (see docs/DETECTORS.md), import it below and add it to the list.
// Detectors can also be added at runtime with window.PostSafe.addDetector().
import metadata from './metadata.js';
import faces from './faces.js';
import text from './text.js';
import codes from './codes.js';

export const detectors = [metadata, faces, text, codes];

export function addDetector(detector) {
  for (const key of ['id', 'label', 'run']) {
    if (!detector?.[key]) throw new Error(`A detector needs "${key}". See docs/DETECTORS.md`);
  }
  if (detectors.some((d) => d.id === detector.id)) throw new Error(`A detector with id "${detector.id}" already exists.`);
  detectors.push(detector);
}

/**
 * Runs every detector and collects findings.
 * @param {object} ctx  photo context (see docs/DETECTORS.md)
 * @param {(id: string, status: 'run'|'done'|'skip', note?: string) => void} onStep
 */
export async function analyze(ctx, onStep = () => {}) {
  const findings = [];
  for (const d of detectors) {
    onStep(d.id, 'run');
    try {
      const result = await d.run(ctx);
      if (result === null) {
        onStep(d.id, 'skip', d.skipNote || 'Not available in this browser');
        continue;
      }
      for (const f of result || []) findings.push({ detector: d.id, ...f });
      onStep(d.id, 'done');
    } catch (err) {
      console.warn(`[PostSafe] ${d.id} failed:`, err);
      onStep(d.id, 'skip', 'Could not run on this device');
    }
  }
  return findings;
}
