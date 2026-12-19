// Writes web/precache.json: the list of files the app saves for offline use.
// Run after changing any file in web/:  node scripts/precache.mjs
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const webDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'web');
const SKIP = new Set(['sw.js', 'precache.json']);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

export function buildPrecache() {
  const files = walk(webDir)
    .map((p) => relative(webDir, p).split('\\').join('/'))
    .filter((f) => !SKIP.has(f) && !f.endsWith('.map') && !f.startsWith('.'))
    .sort();
  const hash = createHash('sha256');
  let bytes = 0;
  for (const f of files) {
    const buf = readFileSync(join(webDir, f));
    bytes += buf.length;
    hash.update(f).update(buf);
  }
  return { version: hash.digest('hex').slice(0, 12), bytes, files };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = buildPrecache();
  writeFileSync(join(webDir, 'precache.json'), `${JSON.stringify(out, null, 1)}\n`);
  console.log(`precache.json: ${out.files.length} files, ${(out.bytes / 1048576).toFixed(1)} MB, version ${out.version}`);
}
