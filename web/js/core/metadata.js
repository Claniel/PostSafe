// Reads the hidden data stored inside a photo file (EXIF, XMP, IPTC)
// and explains in plain words what it reveals.
import * as exifr from '../../vendor/exifr.mjs';

const OPTIONS = {
  tiff: true,
  exif: true,
  gps: true,
  xmp: true,
  iptc: true,
  icc: false,
  jfif: false,
  ihdr: true,
  interop: false,
  ifd1: false,
  makerNote: false,
  userComment: true,
  mergeOutput: true,
  translateValues: true,
  reviveValues: true,
};

/** Returns all metadata tags as one flat object (empty object if none). */
export async function readMetadata(input) {
  try {
    const tags = await exifr.parse(input, OPTIONS);
    return tags || {};
  } catch {
    return {};
  }
}

const NAME_KEYS = ['OwnerName', 'CameraOwnerName', 'Artist', 'Creator', 'creator', 'Copyright', 'By-line', 'Byline', 'Credit', 'AuthorsPosition'];
const SERIAL_KEYS = ['BodySerialNumber', 'SerialNumber', 'CameraSerialNumber', 'LensSerialNumber', 'InternalSerialNumber', 'ImageUniqueID'];
const PLACE_KEYS = ['City', 'Country', 'State', 'Province-State', 'Country-PrimaryLocationName', 'Sub-location', 'Sublocation', 'Location', 'LocationShown', 'LocationCreated'];
const TEXT_KEYS = ['ImageDescription', 'UserComment', 'Caption-Abstract', 'description', 'Headline', 'title', 'XPComment', 'XPTitle', 'Keywords', 'subject'];
const SKIP_COUNT = new Set(['ImageWidth', 'ImageHeight', 'BitDepth', 'ColorType', 'Compression', 'Filter', 'Interlace', 'Orientation']);

function firstValue(tags, keys) {
  for (const k of keys) {
    const v = tags[k];
    if (v == null) continue;
    const s = Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? (v.value ?? v.lang ?? JSON.stringify(v)) : String(v);
    if (String(s).trim()) return { key: k, value: String(s).trim() };
  }
  return null;
}

function shorten(s, n = 60) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** Number of meaningful hidden tags in the file. */
export function countTags(tags) {
  return Object.keys(tags).filter((k) => !SKIP_COUNT.has(k)).length;
}

/**
 * Turns metadata tags into findings. `place` is an optional description such
 * as "near Springfield, Oregon, United States" for the GPS point.
 */
export function metadataFindings(tags, place = null) {
  const out = [];
  const lat = tags.latitude;
  const lon = tags.longitude;
  if (Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0)) {
    out.push({
      id: 'meta-gps',
      group: 'location',
      severity: 'high',
      title: 'Exact GPS location',
      detail: place
        ? `This photo says it was taken ${place}. Anyone who gets the file can open this spot on a map.`
        : 'This photo contains the exact spot where it was taken. Anyone who gets the file can open it on a map.',
      gps: { lat, lon, altitude: tags.GPSAltitude },
    });
  }

  const placeTag = firstValue(tags, PLACE_KEYS);
  if (placeTag) {
    out.push({
      id: 'meta-place',
      group: 'location',
      severity: 'high',
      title: 'Place name saved in the file',
      detail: `The file says “${shorten(placeTag.value)}”.`,
    });
  }

  const name = firstValue(tags, NAME_KEYS);
  if (name) {
    out.push({
      id: 'meta-name',
      group: 'identity',
      severity: 'medium',
      title: 'A name is saved in the file',
      detail: `“${shorten(name.value)}” is stored as the owner or author.`,
    });
  }

  const serial = firstValue(tags, SERIAL_KEYS);
  if (serial) {
    out.push({
      id: 'meta-serial',
      group: 'identity',
      severity: 'medium',
      title: 'Camera serial number',
      detail: 'A unique number that links this photo to every other photo taken with the same camera.',
    });
  }

  const text = firstValue(tags, TEXT_KEYS);
  if (text) {
    out.push({
      id: 'meta-text',
      group: 'identity',
      severity: 'medium',
      title: 'Hidden description or comment',
      detail: `The file carries the text “${shorten(text.value)}”.`,
    });
  }

  // Date, device and software: less risky on their own, so they share one line.
  const when = tags.DateTimeOriginal || tags.CreateDate || tags.DateCreated || tags.ModifyDate;
  const device = [tags.Make, tags.Model].filter(Boolean).join(' ').trim();
  const software = tags.Software || tags.HostComputer || tags.CreatorTool;
  const parts = [];
  const titles = [];
  if (when) {
    const d = when instanceof Date ? when : new Date(when);
    parts.push(Number.isNaN(d.getTime()) ? String(when) : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }));
    titles.push('date and time');
  }
  if (device) {
    parts.push(shorten(device, 40));
    titles.push('phone model');
  }
  if (software) {
    parts.push(shorten(String(software), 40));
    titles.push('software');
  }
  if (parts.length) {
    const title = titles.join(', ').replace(/, ([^,]*)$/, ' and $1');
    out.push({
      id: 'meta-device',
      group: 'device',
      severity: 'low',
      title: title.charAt(0).toUpperCase() + title.slice(1),
      detail: `${parts.join(' · ')}.${when ? ' Times on many photos can reveal your daily routine.' : ''}`,
    });
  }

  return out;
}
