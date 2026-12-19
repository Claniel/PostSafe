import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyText, isUsefulWord } from '../../web/js/core/textClassify.js';

const kind = (s) => classifyText(s)?.kind ?? null;

test('finds street names in many languages', () => {
  for (const s of ['1428 Maple Ave', 'MAPLE AVE', 'Baker Street', 'Hauptstraße 5', 'Rue de Rivoli', 'Calle Mayor 3', 'ul. Vitosha 12', 'Via Roma', 'Apt 4B']) {
    assert.equal(kind(s), 'address', s);
  }
});

test('finds postcodes', () => {
  for (const s of ['SW1A 1AA', 'Springfield, OR 97477', 'SPRINGFIELD 12345', '1000 Sofia', '75001 Paris']) {
    assert.equal(kind(s), 'address', s);
  }
});

test('finds contact details', () => {
  assert.equal(classifyText('jane.doe@example.com').title, 'Email address');
  assert.equal(classifyText('+359 88 123 4567').title, 'Phone number');
  assert.equal(classifyText('(555) 555-0142').title, 'Phone number');
  assert.equal(classifyText('555-0142').title, 'Phone number');
  assert.equal(classifyText('www.bluebean.com').title, 'Website or username');
  assert.equal(classifyText('follow @bluebeancafe').title, 'Website or username');
});

test('finds names on labels', () => {
  assert.equal(kind('TO: J. MORGAN'), 'name');
  assert.equal(kind('Attn: Maria'), 'name');
});

test('finds plates and house numbers', () => {
  assert.equal(kind('8PSF 216'), 'plate');
  assert.equal(kind('CA 1234 AB'), 'plate');
  assert.equal(kind('1428'), 'number');
  assert.equal(kind('No. 12'), 'number');
  assert.equal(kind('12B'), 'number');
});

test('plain words are low-risk signs; noise is ignored', () => {
  assert.equal(classifyText('BLUE BEAN CAFE').severity, 'low');
  assert.equal(classifyText('—'), null);
  assert.equal(classifyText(''), null);
  assert.equal(classifyText('a'), null);
});

test('severity ranking', () => {
  assert.equal(classifyText('1428 Maple Ave').severity, 'high');
  assert.equal(classifyText('1428').severity, 'medium');
});

test('word filter drops noise', () => {
  assert.equal(isUsefulWord({ text: 'MAPLE', confidence: 95 }), true);
  assert.equal(isUsefulWord({ text: 'x', confidence: 95 }), false);
  assert.equal(isUsefulWord({ text: '7', confidence: 95 }), true);
  assert.equal(isUsefulWord({ text: '|=', confidence: 95 }), false);
  assert.equal(isUsefulWord({ text: 'MAPLE', confidence: 30 }), false);
});

test('the line under a "SHIP TO:" heading is a name', async () => {
  const { classifyLines } = await import('../../web/js/core/textClassify.js');
  const box = (y) => ({ x: 380, y, w: 300, h: 40 });
  const lines = [
    { text: 'SHIP TO:', box: box(600) },
    { text: 'ALEX RIVERA', box: box(665) },
    { text: '27 JUNIPER LANE', box: box(727) },
  ];
  const [heading, name, street] = classifyLines(lines);
  assert.equal(heading, null);
  assert.equal(name.kind, 'name');
  assert.equal(street.kind, 'address');
  // Without a heading above it, the same text is just a sign.
  assert.equal(classifyLines([{ text: 'ALEX RIVERA', box: box(665) }])[0].kind, 'text');
});
