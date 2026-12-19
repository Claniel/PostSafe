// Builds the browser extension from the web app:
//   node scripts/build-extension.mjs
// Output: dist/chrome/ and dist/firefox/ (load these folders in your browser),
// plus dist/postsafe-chrome-<version>.zip and dist/postsafe-firefox-<version>.zip for the stores.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const base = JSON.parse(readFileSync(join(root, 'extension', 'manifest.base.json'), 'utf8'));
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
base.version = version;

// Files only the website needs (offline caching); the extension is already offline.
const SKIP = new Set(['sw.js', 'precache.json', 'manifest.webmanifest']);

const targets = {
  chrome: { ...base, background: { service_worker: 'background.js' } },
  firefox: {
    ...base,
    background: { scripts: ['background.js'] },
    browser_specific_settings: {
      gecko: {
        id: 'postsafe@claniel.github.io',
        strict_min_version: '128.0',
        data_collection_permissions: { required: ['none'] },
      },
    },
  },
};

rmSync(dist, { recursive: true, force: true });
for (const [name, manifest] of Object.entries(targets)) {
  const out = join(dist, name);
  mkdirSync(out, { recursive: true });
  cpSync(join(root, 'web'), out, { recursive: true, filter: (src) => !SKIP.has(src.split(/[\\/]/).pop()) });
  cpSync(join(root, 'extension', 'background.js'), join(out, 'background.js'));
  cpSync(join(root, 'LICENSE'), join(out, 'LICENSE.txt'));
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  const zip = join(dist, `postsafe-${name}-${version}.zip`);
  execFileSync('zip', ['-qr', '-X', zip, '.'], { cwd: out });
  console.log(`built dist/${name}/ and ${zip.replace(`${root}/`, '')}`);
}
