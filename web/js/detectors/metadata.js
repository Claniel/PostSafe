// Hidden data inside the file: GPS, names, serial numbers, date, device.
import { metadataFindings } from '../core/metadata.js';
import { placeName } from '../core/worldmap.js';

export default {
  id: 'metadata',
  label: 'Reading hidden data in the file',
  async run(ctx) {
    const tags = ctx.tags || {};
    const lat = tags.latitude;
    const lon = tags.longitude;
    const place = Number.isFinite(lat) && Number.isFinite(lon) ? await placeName(lat, lon) : null;
    return metadataFindings(tags, place).map((f) => ({ ...f, kind: 'meta' }));
  },
};
