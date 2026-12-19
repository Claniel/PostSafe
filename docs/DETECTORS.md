# Writing a detector

A **detector** is one check that PostSafe runs on a photo. The built-in ones find hidden file data, faces, text and QR codes. You can add your own in a few lines, for example to find window reflections, screens, uniforms, school logos or anything else that can give someone away.

## The shape of a detector

```js
// web/js/detectors/my-check.js
export default {
  id: 'my-check',                       // unique, lowercase
  label: 'Looking for something',       // shown while it runs
  skipNote: 'Not available here',       // optional: shown if run() returns null
  async run(ctx) {
    // Return an array of findings, [] if nothing was found,
    // or null if this check cannot run on this device.
    return [];
  },
};
```

Then add it to the list in [`web/js/detectors/index.js`](../web/js/detectors/index.js):

```js
import myCheck from './my-check.js';
export const detectors = [metadata, faces, text, codes, myCheck];
```

## What `ctx` contains

| Field | What it is |
| --- | --- |
| `ctx.file` | The original `File` the user picked |
| `ctx.tags` | All hidden data read from the file (EXIF, GPS, XMP, IPTC), as one object |
| `ctx.bitmap` | The full-size photo as an `ImageBitmap`, upright |
| `ctx.width`, `ctx.height` | Full size in pixels |
| `ctx.analysis` | A `<canvas>` with the photo scaled to at most 2000 px, for fast checks |
| `ctx.scale` | `analysis size ÷ full size`. Divide analysis coordinates by this to get full-size coordinates |

## What a finding looks like

```js
{
  id: 'my-check-1',           // unique within your detector
  group: 'location',          // 'location' | 'identity' | 'people' | 'device'
  severity: 'medium',         // 'high' | 'medium' | 'low'
  title: 'Something revealing',
  detail: 'One plain sentence on why this matters.',
  quote: 'text found',        // optional: shown in quotes
  regions: [                  // optional: areas on the photo, in FULL-SIZE pixels
    { x: 120, y: 80, w: 200, h: 60, shape: 'rect' },   // or shape: 'ellipse'
  ],
  hideByDefault: true,        // optional: hide these areas without asking
}
```

Findings without `regions` are shown as information (like hidden file data, which is always removed when saving).

## Example: very bright screens

A tiny but complete detector that flags large, very bright rectangles, which are often screens showing messages or names:

```js
// web/js/detectors/screens.js
export default {
  id: 'screens',
  label: 'Looking for bright screens',
  async run(ctx) {
    const c = ctx.analysis;
    const { data, width, height } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    const cell = 32;
    const regions = [];
    for (let y = 0; y + cell <= height; y += cell) {
      for (let x = 0; x + cell <= width; x += cell) {
        let sum = 0;
        for (let yy = y; yy < y + cell; yy += 4) {
          for (let xx = x; xx < x + cell; xx += 4) {
            const i = (yy * width + xx) * 4;
            sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
          }
        }
        if (sum / 64 > 245) regions.push({ x: x / ctx.scale, y: y / ctx.scale, w: cell / ctx.scale, h: cell / ctx.scale, shape: 'rect' });
      }
    }
    if (regions.length < 6) return [];
    return [{
      id: 'screens',
      group: 'identity',
      severity: 'low',
      title: 'Bright areas that may be screens',
      detail: 'Screens can show names, messages or maps. Check them before you post.',
      regions,
      hideByDefault: false,
    }];
  },
};
```

## Adding a detector without changing PostSafe

From the browser console, or from your own script on a page that includes PostSafe:

```js
PostSafe.addDetector({ id: 'hello', label: 'Saying hello', run: async () => [] });
```

## Rules

- **Run locally.** No network requests. If you need an AI model, bundle it in `web/models/` and check that its license allows redistribution (see [CONTRIBUTING.md](../CONTRIBUTING.md)).
- **Be quick.** Aim for under 2 seconds on a mid-range phone.
- **Explain clearly.** Titles and details should make sense to someone who has never used a computer for more than messaging.
- **Add a test.** Put pure logic in `web/js/core/` and test it in `tests/unit/`.

## Ideas wanted

- 🚗 A permissively licensed license-plate detector
- 🪟 Reflections in windows, mirrors and sunglasses
- 🖥️ Screens and documents
- 🏫 School and company logos, uniforms, badges
- 🗺️ Landmarks and skylines
- 🌍 OCR for more languages and alphabets (Cyrillic, Greek, Arabic, CJK…)

Open an issue to discuss your idea before you start a big one.
