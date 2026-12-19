// Copies third-party libraries, AI models and data from node_modules into web/.
// Everything PostSafe needs is served from its own folder, so the app never
// talks to another server. Run after `npm install`:  npm run vendor
import { cpSync, mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { feature } from 'topojson-client';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = (p) => join(root, 'node_modules', p);
const web = (p) => join(root, 'web', p);

function copy(from, to) {
  mkdirSync(dirname(web(to)), { recursive: true });
  cpSync(nm(from), web(to));
  // Remove links to source maps that are not shipped (avoids 404s in the browser console).
  if (/\.(m?js)$/.test(to)) writeFileSync(web(to), readFileSync(web(to), 'utf8').replace(/^\/\/# sourceMappingURL=.*$/gm, ''));
  console.log(`  ${to}  (${(statSync(web(to)).size / 1024).toFixed(0)} KB)`);
}

console.log('Libraries');
copy('exifr/dist/full.esm.mjs', 'vendor/exifr.mjs');
copy('tesseract.js/dist/tesseract.esm.min.js', 'vendor/tesseract/tesseract.esm.min.js');
copy('tesseract.js/dist/worker.min.js', 'vendor/tesseract/worker.min.js');
copy('tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'vendor/tesseract/tesseract-core-simd-lstm.wasm.js');
copy('@vladmandic/human/dist/human.esm.js', 'vendor/human/human.esm.js');

console.log('AI models');
copy('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'models/tesseract/eng.traineddata.gz');
copy('@vladmandic/human/models/blazeface.json', 'models/human/blazeface.json');
copy('@vladmandic/human/models/blazeface.bin', 'models/human/blazeface.bin');

console.log('Licenses');
copy('tesseract.js/LICENSE.md', 'licenses/tesseract.js-LICENSE.txt');
copy('tesseract.js-core/LICENSE', 'licenses/tesseract.js-core-LICENSE.txt');
copy('@vladmandic/human/LICENSE', 'licenses/human-LICENSE.txt');
copy('exifr/LICENSE', 'licenses/exifr-LICENSE.txt');
copy('world-atlas/LICENSE', 'licenses/world-atlas-LICENSE.txt');
copy('all-the-cities/LICENSE', 'licenses/all-the-cities-LICENSE.txt');
copy('cities.json/LICENSE', 'licenses/geonames-CC-BY-4.0.txt');

console.log('Data');
// Cities with at least 5,000 people (GeoNames, CC BY 4.0), as a compact TSV:
// name, country code, region code, lat, lon
const cities = require('all-the-cities')
  .filter((c) => c.population >= 5000)
  .map((c) => [c.name, c.country, c.adminCode, c.loc.coordinates[1].toFixed(3), c.loc.coordinates[0].toFixed(3)].join('\t'));
writeFileSync(web('data/cities.tsv'), cities.join('\n'));
console.log(`  data/cities.tsv  (${cities.length} places)`);

const admin1 = {};
for (const a of JSON.parse(readFileSync(nm('cities.json/admin1.json'), 'utf8'))) admin1[a.code] = a.name;
writeFileSync(web('data/regions.json'), JSON.stringify(admin1));
console.log(`  data/regions.json  (${Object.keys(admin1).length} regions)`);

// World outline (Natural Earth, public domain) as rounded [lon, lat] rings.
const topo = JSON.parse(readFileSync(nm('world-atlas/countries-50m.json'), 'utf8'));
const geo = feature(topo, topo.objects.countries);
const rings = [];
for (const f of geo.features) {
  const polys = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.coordinates || [];
  for (const poly of polys) {
    for (const ring of poly) {
      const out = [];
      let last = '';
      for (const [x, y] of ring) {
        const p = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
        const key = p.join();
        if (key !== last) out.push(p);
        last = key;
      }
      if (out.length > 3) rings.push(out.flat());
    }
  }
}
writeFileSync(web('data/world.json'), JSON.stringify(rings));
console.log(`  data/world.json  (${rings.length} shapes, ${(statSync(web('data/world.json')).size / 1024).toFixed(0)} KB)`);
console.log('Done.');
