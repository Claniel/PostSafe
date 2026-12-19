# Contributing to PostSafe

Thank you for helping people share photos safely! 💜
You don't need to be a programmer to help. Here are ways to contribute, from easiest to hardest:

| You can… | How |
| --- | --- |
| ⭐ Star the repo | It helps more people find PostSafe |
| 🗣️ Tell a friend | Share the link with someone who posts photos online |
| 🐛 Report a problem | [Open an issue](https://github.com/Claniel/postsafe/issues/new/choose) |
| 🔍 Report a missed clue | Use the **“PostSafe missed something”** issue form (use only your own, non-private photos) |
| 🌍 Translate | Help make PostSafe available in your language (see the roadmap issue) |
| 🧩 Write a detector | Add a new check in ~30 lines, see [docs/DETECTORS.md](docs/DETECTORS.md) |
| 🛠️ Fix or build | Pick an issue labeled `good first issue` |

## Rules that keep PostSafe trustworthy

These are not negotiable, because they are the reason people can trust PostSafe:

1. **Nothing leaves the device.** No network requests to any other server, no analytics, no telemetry, no CDNs. Every library and model is bundled in `web/`.
2. **Permissive licenses only.** New code, models and data must have a license that allows free redistribution (MIT, Apache-2.0, BSD, ISC, CC0, CC BY…). Add every new component to `THIRD_PARTY_NOTICES.md` and its license text to `web/licenses/`. Models trained on data with unclear or non-commercial terms cannot be accepted.
3. **Plain language.** Every message in the app should be understandable by someone who has never heard of EXIF.
4. **Honest about limits.** Never claim PostSafe makes a photo “100% safe”.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/Claniel/postsafe.git
cd postsafe
npm run serve            # open http://localhost:8080
```

That's it: there is no build step. Edit files in `web/` and reload the page.

### After changing files in `web/`

```bash
node scripts/precache.mjs   # updates the list of files used for offline mode
npm test                    # unit tests (Node only)
```

### Browser tests

```bash
pip install playwright pillow numpy scikit-image
python -m playwright install chromium
npm run serve &             # in another terminal
npm run test:e2e            # the app in a real browser
npm run build:ext && python3 tests/e2e/test_extension.py   # the browser extension
```

### Updating bundled libraries and models

```bash
npm install
npm run vendor              # copies libraries, models and data into web/
node scripts/precache.mjs
```

## Project layout

```
web/                 the app (this folder is the website and the extension)
  index.html, css/   page and design
  js/app.js          user interface
  js/core/           building blocks: image loading, OCR, faces, metadata, blur, map
  js/detectors/      the checks; add yours here
  vendor/, models/   bundled libraries and AI models
  data/              offline map and place names
extension/           browser extension manifest and background script
scripts/             vendor, precache, sample photo, extension build, local server
tests/unit/          fast tests (node --test)
tests/e2e/           browser tests (Playwright)
```

## Pull requests

- Keep each pull request focused on one change.
- Add or update tests for what you change.
- Run `npm test` and the browser tests before you open the pull request.
- By contributing, you agree that your contribution is licensed under the MIT License.

## Code of conduct

Please read and follow the [Code of Conduct](CODE_OF_CONDUCT.md).
