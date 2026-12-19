// QR codes and barcodes (links, Wi-Fi passwords, parcel tracking numbers).
import { findCodes } from '../core/codes.js';

export default {
  id: 'codes',
  label: 'Checking for QR codes and barcodes',
  skipNote: 'This browser has no built-in code reader',
  async run(ctx) {
    const codes = await findCodes(ctx.analysis, ctx.scale);
    if (codes === null) return null;
    return codes.map((c, i) => ({
      id: `code-${i}`,
      group: 'identity',
      severity: /^WIFI:/i.test(c.text) ? 'high' : 'medium',
      title: /^WIFI:/i.test(c.text) ? 'Wi‑Fi password in a QR code' : c.format === 'qr_code' ? 'QR code' : 'Barcode',
      detail: 'Codes can hold links, Wi‑Fi passwords or parcel tracking numbers. Anyone can scan them from your photo.',
      quote: c.text.length > 48 ? `${c.text.slice(0, 47)}…` : c.text,
      regions: [{ ...c.box, shape: 'rect' }],
      hideByDefault: true,
    }));
  },
};
