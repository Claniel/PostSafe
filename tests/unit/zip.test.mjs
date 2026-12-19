import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { zipDirectory } from '../../scripts/zip.mjs';

function readEntries(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  const entries = {};
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const offset = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = offset + 30 + buf.readUInt16LE(offset + 26) + buf.readUInt16LE(offset + 28);
    const body = buf.subarray(start, start + csize);
    entries[name] = method === 8 ? inflateRawSync(body) : body;
    p += 46 + nameLen;
  }
  return entries;
}

test('zipDirectory writes a valid, reproducible archive', () => {
  const dir = mkdtempSync(join(tmpdir(), 'postsafe-zip-'));
  mkdirSync(join(dir, 'js'));
  writeFileSync(join(dir, 'manifest.json'), '{"name":"PostSafe"}');
  writeFileSync(join(dir, 'js', 'app.js'), 'console.log("hi");\n'.repeat(200));
  const a = join(dir, '..', 'a.zip');
  const b = join(dir, '..', 'b.zip');
  assert.equal(zipDirectory(dir, a), 2);
  zipDirectory(dir, b);
  const bytes = readFileSync(a);
  assert.deepEqual(bytes, readFileSync(b), 'same input must give the same zip');
  const entries = readEntries(bytes);
  assert.deepEqual(Object.keys(entries), ['js/app.js', 'manifest.json']);
  assert.equal(entries['manifest.json'].toString(), '{"name":"PostSafe"}');
  assert.equal(entries['js/app.js'].toString(), 'console.log("hi");\n'.repeat(200));
});
