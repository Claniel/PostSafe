// Decides what a line of text found in a photo could reveal.
// Pure functions with no browser APIs, so they are easy to test and extend.

const STREET_WORDS = [
  // English
  'street', 'st', 'avenue', 'ave', 'road', 'rd', 'boulevard', 'blvd', 'lane', 'ln', 'drive', 'dr',
  'court', 'ct', 'place', 'pl', 'square', 'sq', 'highway', 'hwy', 'terrace', 'crescent', 'parkway',
  'pkwy', 'alley', 'plaza', 'circle', 'cir', 'apt', 'apartment', 'suite', 'ste', 'floor', 'flat', 'po box',
  // Other languages written in Latin letters
  'strasse', 'straße', 'str', 'platz', 'weg', 'gasse', 'allee', 'rue', 'chemin', 'impasse', 'via',
  'viale', 'piazza', 'corso', 'calle', 'avenida', 'paseo', 'carrera', 'rua', 'praça', 'praca', 'ulica',
  'ul', 'ulitsa', 'utca', 'ulice', 'gatan', 'gata', 'vej', 'gade', 'straat', 'laan', 'plein', 'gracht',
  'sokak', 'sokağı', 'cadde', 'caddesi', 'mahallesi', 'bulevar', 'bulevard', 'trg', 'aleja', 'katu', 'tie',
];
const STREET_RE = new RegExp(`(^|[^\\p{L}])(${STREET_WORDS.map((w) => w.replace('.', '\\.')).join('|')})\\.?($|[^\\p{L}])`, 'iu');

// Languages that glue the street word onto the name: "Hauptstraße", "Storgatan", "Kerkstraat".
const STREET_SUFFIX_RE = /\p{L}{3,}(straße|strasse|str\.|gasse|weg|platz|allee|gatan|vägen|vagen|vej|gade|straat|laan|plein|gracht|katu|utca)($|[^\p{L}])/iu;

const EMAIL_RE = /[\p{L}0-9._%+-]+@[\p{L}0-9.-]+\.[a-z]{2,}/iu;
const URL_RE = /\b((https?:\/\/)?(www\.)?[a-z0-9-]{2,}\.(com|net|org|io|co|uk|de|fr|bg|es|it|nl|eu|info|app|dev|me|tv|us|ca|au|ru|pl|ro|gr|tr|ch|at|be|se|no|dk|fi|pt|cz|hu|sk|ie|jp|cn|in|br|mx)\b(\/\S*)?)/i;
const HANDLE_RE = /(^|\s)@[a-z0-9_.]{3,30}\b/i;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
const UK_POSTCODE_RE = /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/;
const US_ZIP_RE = /\b[A-Z]{2}\s+\d{5}(-\d{4})?\b/;
const LOCAL_PHONE_RE = /(^|[^\d])\(?\d{3}\)?[\s.-]\d{3,4}([\s.-]\d{2,4})?($|[^\d])/;
const POSTAL_CITY_RE = /(\b\d{4,6}\s+\p{Lu}[\p{L}'-]{2,})|(\p{Lu}[\p{L}'-]{2,},?\s+\d{4,6}\b)/u;
const NAME_LABEL_RE = /^\s*(to|from|attn|attention|name|ship to|deliver to|recipient|sender)\s*[:.]\s*\S+/i;
// A label heading on its own line, with the name on the next line: "SHIP TO:" / "ALEX RIVERA".
const LABEL_HEADING_RE = /^\s*(ship to|deliver to|to|from|attn|attention|recipient|sender)\s*[:.]?\s*$/i;
const NAME = { kind: 'name', severity: 'medium', title: 'Name on a label or letter', why: 'Names on parcels and letters tell people who lives there.' };
const HOUSE_NUMBER_RE = /^\s*(no\.?\s*|#\s*|nr\.?\s*)?\d{1,5}\s?[a-z]?\s*$/i;

function digitCount(s) {
  return (s.match(/\d/g) || []).length;
}

function looksLikePlate(text) {
  const t = text.toUpperCase().replace(/[\s·•-]/g, '');
  if (t.length < 5 || t.length > 9) return false;
  if (!/^[A-Z0-9]+$/.test(t)) return false;
  const letters = (t.match(/[A-Z]/g) || []).length;
  const digits = digitCount(t);
  return letters >= 2 && digits >= 2;
}

/**
 * Classifies one line of OCR text.
 * @param {string} text
 * @returns {{kind: string, severity: 'high'|'medium'|'low', title: string, why: string} | null}
 */
export function classifyText(text) {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  if (t.length < 2) return null;

  if (EMAIL_RE.test(t)) {
    return { kind: 'contact', severity: 'high', title: 'Email address', why: 'Anyone who sees this can contact or look up this person.' };
  }
  if ((PHONE_RE.test(t) && digitCount(t) >= 8) || (LOCAL_PHONE_RE.test(t) && digitCount(t) >= 7 && digitCount(t) <= 15)) {
    return { kind: 'contact', severity: 'high', title: 'Phone number', why: 'A phone number can be searched and often leads to a name and address.' };
  }
  if (STREET_RE.test(t) || STREET_SUFFIX_RE.test(t) || UK_POSTCODE_RE.test(t) || US_ZIP_RE.test(t) || POSTAL_CITY_RE.test(t)) {
    return { kind: 'address', severity: 'high', title: 'Street name or address', why: 'A street name or postal code narrows the location down to a few houses.' };
  }
  if (NAME_LABEL_RE.test(t)) return NAME;
  if (URL_RE.test(t) || HANDLE_RE.test(t)) {
    return { kind: 'contact', severity: 'medium', title: 'Website or username', why: 'Links and usernames can lead straight to a person or a business nearby.' };
  }
  if (looksLikePlate(t)) {
    return { kind: 'plate', severity: 'medium', title: 'Possible license plate', why: 'License plates identify a car and often its owner and home region.' };
  }
  if (HOUSE_NUMBER_RE.test(t)) {
    return { kind: 'number', severity: 'medium', title: 'House or door number', why: 'Together with any other clue, a house number can pinpoint a home.' };
  }
  const letters = (t.match(/\p{L}/gu) || []).length;
  if (letters >= 3) {
    return { kind: 'text', severity: 'low', title: 'Readable sign or text', why: 'Shop names and signs can be searched online to find the place.' };
  }
  return null;
}

/**
 * Keeps only OCR words that are likely real text rather than noise.
 * @param {{text: string, confidence: number}} word
 */
export function isUsefulWord(word) {
  const t = (word.text || '').trim();
  if (t.length < 1) return false;
  if (!/[\p{L}0-9]/u.test(t)) return false;
  if (t.length === 1 && !/\d/.test(t)) return false;
  return word.confidence >= 60;
}

/**
 * Classifies every line found in one photo, using the layout as well as the words:
 * the line right under a heading such as "SHIP TO:" is treated as a name.
 * @param {{text: string, box: {x: number, y: number, w: number, h: number}}[]} lines
 * @returns {(ReturnType<typeof classifyText>)[]} one result (or null) per line
 */
export function classifyLines(lines) {
  const results = lines.map((line) => classifyText(line.text));
  lines.forEach((heading, i) => {
    if (!LABEL_HEADING_RE.test(heading.text || '')) return;
    const h = heading.box.h;
    let below = -1;
    let bestGap = Infinity;
    lines.forEach((line, j) => {
      if (j === i) return;
      const gap = line.box.y - (heading.box.y + h);
      const shared = Math.min(line.box.x + line.box.w, heading.box.x + heading.box.w) - Math.max(line.box.x, heading.box.x);
      if (shared > 0 && gap >= -0.3 * h && gap <= 1.5 * h && gap < bestGap) {
        below = j;
        bestGap = gap;
      }
    });
    if (below >= 0 && (!results[below] || results[below].kind === 'text')) {
      results[below] = NAME;
      results[i] = null; // the heading itself ("SHIP TO:") gives nothing away
    }
  });
  return results;
}
