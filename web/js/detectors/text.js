// Readable text: street names, addresses, phone numbers, names on labels,
// plates, house numbers and signs. Similar things are grouped together.
import { readText } from '../core/ocr.js';
import { classifyLines } from '../core/textClassify.js';

const PLURAL = {
  address: (n) => `${n} street names or addresses`,
  name: (n) => `${n} names on labels or letters`,
  plate: (n) => `${n} possible license plates`,
  number: (n) => `${n} house or door numbers`,
  text: (n) => `${n} readable signs or texts`,
};
const GROUP = { address: 'location', number: 'location', plate: 'location', text: 'location', contact: 'identity', name: 'identity' };

function quote(s, n = 40) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export default {
  id: 'text',
  label: 'Reading signs, labels and numbers',
  async run(ctx) {
    const lines = await readText(ctx.analysis, ctx.scale);
    const groups = new Map();
    const classes = classifyLines(lines);
    lines.forEach((line, i) => {
      const c = classes[i];
      if (!c) return;
      // Skip shaky guesses for plain text: short words need a sure reading (leaves and bricks look like "fil").
      const letters = (line.text.match(/\p{L}/gu) || []).length;
      if (c.kind === 'text' && (line.confidence < 72 || (letters < 4 && line.confidence < 85))) return;
      // Phone numbers, emails and links keep their own title; everything else is grouped by kind.
      const key = c.kind === 'contact' ? `contact:${c.title}` : c.kind;
      if (!groups.has(key)) groups.set(key, { c, items: [] });
      groups.get(key).items.push(line);
    });
    const findings = [];
    for (const [key, { c, items }] of groups) {
      const n = items.length;
      findings.push({
        id: `text-${key.replace(/\W+/g, '-')}`,
        group: GROUP[c.kind],
        severity: c.severity,
        title: n === 1 ? c.title : c.kind === 'contact' ? `${c.title} (${n})` : PLURAL[c.kind](n),
        detail: c.why,
        quote: items.slice(0, 3).map((l) => quote(l.text, n > 1 ? 26 : 40)).join(' · ') + (n > 3 ? ' …' : ''),
        regions: items.map((l) => ({ ...l.box, shape: 'rect' })),
        hideByDefault: c.severity !== 'low',
      });
    }
    return findings;
  },
};
