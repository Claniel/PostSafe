import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { distanceKm, parsePlaces, nearestPlace, describePlace, formatCoord } from '../../web/js/core/geo.js';
import { riskLevel, riskScore } from '../../web/js/core/risk.js';
import { mergeLines } from '../../web/js/core/ocr.js';
import { mergeBoxes } from '../../web/js/core/faces.js';
import { readMetadata, metadataFindings, countTags } from '../../web/js/core/metadata.js';
import { buildPrecache } from '../../scripts/precache.mjs';

const web = (p) => fileURLToPath(new URL(`../../web/${p}`, import.meta.url));

test('distance between two cities', () => {
  const d = distanceKm(42.6977, 23.3219, 41.9028, 12.4964); // Sofia -> Rome
  assert.ok(d > 880 && d < 900, String(d));
});

test('offline place names from bundled data', () => {
  const places = parsePlaces(readFileSync(web('data/cities.tsv'), 'utf8'));
  const regions = JSON.parse(readFileSync(web('data/regions.json'), 'utf8'));
  assert.ok(places.length > 40000);
  const sofia = describePlace(nearestPlace(places, 42.6977, 23.3219), regions);
  assert.match(sofia, /Sofia/);
  assert.match(sofia, /Bulgaria/);
  const park = describePlace(nearestPlace(places, 40.7794, -73.9632), regions);
  assert.match(park, /New York/);
  assert.equal(formatCoord(40.7794, -73.9632), '40.77940° N, 73.96320° W');
});

test('risk levels', () => {
  assert.equal(riskLevel([]).level, 'safe');
  assert.equal(riskLevel([{ severity: 'low' }]).level, 'low');
  assert.equal(riskLevel([{ severity: 'medium' }, { severity: 'low' }]).level, 'medium');
  assert.equal(riskLevel([{ severity: 'high' }]).level, 'high');
  assert.equal(riskScore(Array(10).fill({ severity: 'high' })), 100);
});

test('OCR passes are merged into one list', () => {
  const merged = mergeLines([
    { text: '555-0142', confidence: 95, box: { x: 100, y: 10, w: 80, h: 20 } },
    { text: '(555) 555-0142', confidence: 96, box: { x: 60, y: 10, w: 120, h: 20 } },
    { text: 'MAPLE AVE', confidence: 96, box: { x: 500, y: 10, w: 200, h: 40 } },
  ]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].text, '(555) 555-0142');
  assert.equal(merged[0].box.x, 60);
});

test('overlapping face boxes are merged', () => {
  const kept = mergeBoxes([
    { x: 0, y: 0, w: 100, h: 100, score: 0.9 },
    { x: 5, y: 5, w: 95, h: 95, score: 0.8 },
    { x: 300, y: 0, w: 50, h: 50, score: 0.7 },
  ]);
  assert.equal(kept.length, 2);
});

test('reads hidden data from the sample photo', async () => {
  const tags = await readMetadata(readFileSync(web('samples/street.jpg')));
  assert.ok(Math.abs(tags.latitude - 40.7794) < 0.001);
  assert.ok(Math.abs(tags.longitude + 73.9632) < 0.001);
  assert.ok(countTags(tags) > 5);
  const ids = metadataFindings(tags, 'in Manhattan, New York, United States').map((f) => f.id);
  assert.deepEqual(ids, ['meta-gps', 'meta-name', 'meta-serial', 'meta-device']);
  const gps = metadataFindings(tags, 'in Manhattan')[0];
  assert.match(gps.detail, /in Manhattan/);
});

test('a photo with no hidden data gives no findings', async () => {
  assert.deepEqual(metadataFindings({}), []);
  assert.deepEqual(await readMetadata(Buffer.from('not an image')), {});
});

test('offline file list is up to date (run: node scripts/precache.mjs)', () => {
  const saved = JSON.parse(readFileSync(web('precache.json'), 'utf8'));
  assert.equal(saved.version, buildPrecache().version);
});

test('OCR pieces of one sign are joined, other rows are not', async () => {
  const { joinSplitLines } = await import('../../web/js/core/ocr.js');
  const line = (text, x, y, w, h = 95) => ({ text, confidence: 90, box: { x, y, w, h } });
  const joined = joinSplitLines([
    line('PER LN', 928, 152, 220),
    line('JUNI', 740, 130, 177),
    line('HAWT', 708, 322, 160, 90),
    line('HORNE', 874, 301, 211, 98),
    line('ST', 1121, 289, 77, 89),
    line('1428', 389, 777, 105, 52),
  ]).map((l) => l.text).sort();
  assert.deepEqual(joined, ['1428', 'HAWT HORNE ST', 'JUNI PER LN']);
});

test('merging passes keeps different-sized text that overlaps', () => {
  const sign = { text: 'BLUE BEAN', confidence: 93, box: { x: 976, y: 98, w: 282, h: 100 } };
  const phone = { text: '(555) 555-0199', confidence: 83, box: { x: 953, y: 122, w: 546, h: 193 } };
  const again = { text: 'HAWTHORNE ST', confidence: 92, box: { x: 708, y: 288, w: 490, h: 124 } };
  const pieces = [
    { text: 'HAWT', confidence: 89, box: { x: 708, y: 322, w: 160, h: 90 } },
    { text: 'HORNE', confidence: 96, box: { x: 874, y: 301, w: 211, h: 98 } },
  ];
  const texts = mergeLines([phone, sign, ...pieces, again]).map((l) => l.text).sort();
  assert.deepEqual(texts, ['(555) 555-0199', 'BLUE BEAN', 'HAWTHORNE ST']);
});
