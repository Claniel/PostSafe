// Finds QR codes and barcodes with the browser's own BarcodeDetector,
// where the browser has one (Chrome on Android, macOS and ChromeOS, for example).

export function canReadCodes() {
  return 'BarcodeDetector' in globalThis;
}

export async function findCodes(canvas, scale) {
  if (!canReadCodes()) return null;
  const formats = await globalThis.BarcodeDetector.getSupportedFormats();
  if (!formats.length) return null;
  const detector = new globalThis.BarcodeDetector({ formats });
  const codes = await detector.detect(canvas);
  return codes.map((c) => ({
    text: c.rawValue,
    format: c.format,
    box: { x: c.boundingBox.x / scale, y: c.boundingBox.y / scale, w: c.boundingBox.width / scale, h: c.boundingBox.height / scale },
  }));
}
