<div align="center">

<img src="docs/images/banner.png" alt="PostSafe – See what your photo gives away before you post it" width="100%">

# PostSafe

**See what your photo gives away — before you post it.**

PostSafe finds hidden GPS data, street names, addresses, phone numbers, faces and QR codes in your photos, and blurs them in one tap.<br>
**Everything runs on your device. Your photo is never uploaded.**

[![Try it now](https://img.shields.io/badge/Try_it_now-free,_no_sign--up-6c5cff?style=for-the-badge)](https://claniel.github.io/PostSafe/)
[![Browser extension](https://img.shields.io/badge/Browser_extension-Chrome_·_Edge_·_Firefox-1fc3a6?style=for-the-badge)](#-browser-extension)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![100% offline](https://img.shields.io/badge/runs-100%25%20on%20your%20device-22a06b)](#-is-it-really-private)
[![No tracking](https://img.shields.io/badge/tracking-none-22a06b)](PRIVACY.md)
[![Tests](https://github.com/Claniel/PostSafe/actions/workflows/test.yml/badge.svg)](https://github.com/Claniel/PostSafe/actions/workflows/test.yml)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-ff69b4)](CONTRIBUTING.md)
[![Sponsor](https://img.shields.io/badge/Sponsor-%E2%9D%A4-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/Claniel)

[**Try it**](https://claniel.github.io/PostSafe/) · [Real-photo tests](#-tested-on-realistic-photos) · [How it works](#-how-it-works) · [Privacy](#-is-it-really-private) · [Extension](#-browser-extension) · [Contribute](#-help-make-it-better)

<img src="docs/images/demo.gif" alt="Demo: PostSafe checks a photo, finds the GPS location, a street sign, an address label and a phone number, then saves a safe copy" width="90%">

</div>

---

## 🤔 Why?

AI can now work out **where a photo was taken** from a street sign, a house number or the label on a parcel, and many phones still save the **exact GPS location** inside every photo file. Stalkers, scammers and burglars know this. Most people don't.

PostSafe gives that power back to you: it looks at your photo the way a stranger would, shows you what it gives away in plain words, and lets you hide it before you share.

It is made for **everyone**, not just tech people: parents sharing kids' photos, people selling things online, people escaping abusers, journalists, activists, travellers and anyone who just wants to stay private.

## ✨ What it finds

| | What | Example |
|---|---|---|
| 📍 | **Hidden GPS location** | “This photo says it was taken *in Manhattan, New York*” — shown on an offline map |
| 🪧 | **Street names, postcodes and addresses** | `MAPLE AVE`, `1428 Maple Ave`, `SW1A 1AA` |
| ☎️ | **Phone numbers, emails, links, usernames** | `(555) 555-0142`, `@bluebeancafe` |
| 📦 | **Names on parcels and letters** | `TO: J. MORGAN` |
| 🏠 | **House numbers and license plates** | `1428`, `No. 12B`; plates when the text is clear |
| 🙂 | **Faces** | Blur people who didn't agree to be posted |
| 🔳 | **QR codes and barcodes** | Links, Wi‑Fi passwords, parcel tracking numbers |
| 🪪 | **Names and serial numbers in the file** | Owner name, camera serial number |
| 📱 | **Device, date and software** | Phone model, the exact time you were there |

Then:

- **One tap to hide** each thing, with **Blur**, **Pixelate** or **Black box**
- **Hide an area** yourself: draw over anything PostSafe missed
- **Save a safe copy**: a brand-new image with **all** hidden data removed, and PostSafe **re-reads the saved file to prove it**
- **Before/after slider** so you can see exactly what changed
- **Share** directly from your phone

## 🔒 Is it really private?

Yes, and you don't have to trust us. You can check it yourself:

1. **Airplane mode test.** Open PostSafe once, turn off Wi‑Fi and mobile data, and use it. It keeps working, because nothing is sent anywhere.
2. **The page is locked.** A [Content‑Security‑Policy](web/index.html) tells your browser to block every connection to any other server. Even if someone wanted to add tracking, the browser would refuse.
3. **The code is open.** There is no server code, because there is no server. All AI models and libraries are inside this repository.
4. **Tested on every change.** Automated tests check that the app makes zero outside requests and that saved photos contain zero hidden data.

No accounts. No cookies. No analytics. No ads. Read the [privacy policy](PRIVACY.md).

## 📸 Screenshots

<table>
<tr>
<td width="50%"><img src="docs/images/screenshot-results-light.png" alt="Results: risk level, map and findings"></td>
<td width="50%"><img src="docs/images/screenshot-results-dark.png" alt="Results in dark mode"></td>
</tr>
<tr>
<td width="50%"><img src="docs/images/screenshot-saved.png" alt="Before and after comparison of the safe copy"></td>
<td width="50%"><img src="docs/images/screenshot-mobile.png" alt="PostSafe on a phone"></td>
</tr>
</table>

## 🧪 Tested on realistic photos

Real-looking photos, real results. These four pictures were made with an AI image generator so that **no real person, home or address** is shown: every name, address and phone number in them is made up (555 numbers are reserved for fiction). The GPS tags point at public parks. They live in [`tests/fixtures/real-world`](tests/fixtures/real-world), and the [browser tests](tests/e2e/test_app.py) check these exact results on every change.

<table>
<tr><th width="34%">Before</th><th width="34%">After “Make it safe”</th><th>What PostSafe found</th></tr>
<tr>
<td><img src="docs/images/real/doorstep-before.jpg" alt="A parcel on a doorstep with a shipping label showing a name, street address and phone number"></td>
<td><img src="docs/images/real/doorstep-after.jpg" alt="The same parcel with the name, address and phone number blurred"></td>
<td>📍 Hidden <b>GPS location</b> (California)<br>🪧 <code>27 JUNIPER LANE</code>, <code>OAKRIDGE FALLS 00427</code><br>☎️ <code>TEL (555) 555-0123</code><br>📦 Name under “SHIP TO:”: <code>ALEX RIVERA</code><br>📱 Phone model and time</td>
</tr>
<tr>
<td><img src="docs/images/real/street-before.jpg" alt="A street corner with green street name signs and a mailbox with a house number"></td>
<td><img src="docs/images/real/street-after.jpg" alt="The same street corner with both street signs and the house number blurred"></td>
<td>📍 Hidden <b>GPS location</b> (Boston)<br>🪧 <code>JUNIPER LN</code>, <code>HAWTHORNE ST</code><br>🏠 House number <code>1428</code><br>📱 Phone model and time</td>
</tr>
<tr>
<td><img src="docs/images/real/cafe-before.jpg" alt="A woman smiling in a cafe, with the cafe name and phone number on the window"></td>
<td><img src="docs/images/real/cafe-after.jpg" alt="The same photo with her face and the phone number blurred"></td>
<td>🙂 <b>1 face</b><br>☎️ <code>(555) 555-0199</code><br>🪧 The cafe sign (you choose: hide it or keep it)<br>📱 Phone model and time</td>
</tr>
<tr>
<td><img src="docs/images/real/park-before.jpg" alt="Two friends on a picnic blanket in a park, three people walking far behind them"></td>
<td><img src="docs/images/real/park-after.jpg" alt="The same photo with all five faces blurred"></td>
<td>🙂 <b>5 faces</b>, including the three small ones far in the background</td>
</tr>
</table>

Each photo takes about 5–7 seconds, with **zero network requests**. It is not perfect: the cafe’s `@bluebeancafe` on the glass and the brass `27` next to the door were not read. That is why **Hide an area** exists, and why the limitations below are worth a read.

## 🚀 Use it

### On your phone or computer

Open **<https://claniel.github.io/PostSafe/>** and drop in a photo. That's all.

**Install it like an app:** on Android or desktop Chrome, open the menu and choose **Install app**. On iPhone, tap **Share › Add to Home Screen**. It then works offline, like any app.

### 🧩 Browser extension

Right-click any image on the web and choose **“Check this image with PostSafe”**.

1. Download `postsafe-chrome-….zip` or `postsafe-firefox-….zip` from the [latest release](https://github.com/Claniel/PostSafe/releases/latest)
2. **Chrome / Edge / Brave:** unzip it, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the unzipped folder
3. **Firefox:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and pick `manifest.json` from the unzipped folder

Store listings (Chrome Web Store, Firefox Add-ons, Edge Add-ons) are coming. The extension asks for access to a website **only when you right-click an image there**, and only for that website.

### Run it yourself

```bash
git clone https://github.com/Claniel/PostSafe.git
cd PostSafe
npm run serve        # open http://localhost:8080
```

No build step and no dependencies needed to run it. You can also copy the `web/` folder to any static web host.

## ⚙️ How it works

```mermaid
flowchart LR
    A[📷 Your photo] --> B{PostSafe<br/>in your browser}
    B --> C[Hidden data reader<br/>exifr]
    B --> D[Text reader - OCR<br/>Tesseract in WebAssembly]
    B --> E[Face finder<br/>BlazeFace + TensorFlow.js]
    B --> F[QR code reader<br/>built into the browser]
    C & D & E & F --> G[Plain-language findings<br/>+ risk level + offline map]
    G --> H[You choose what to hide]
    H --> I[✅ Safe copy<br/>new image, zero hidden data]
```

- **Hidden data:** `exifr` reads EXIF, GPS, XMP and IPTC. GPS points are turned into a town name **offline** using a bundled list of 49,000 places.
- **Text:** Tesseract OCR runs as WebAssembly. It reads the photo several ways (original, inverted, high contrast) so white-on-green street signs and dark parcel labels are both found. Each line is sorted into address, phone, name, plate, house number or sign.
- **Faces:** Google's BlazeFace model runs on your graphics chip through TensorFlow.js. The photo is also checked in tiles so small faces in the background are found.
- **Safe copy:** the photo is redrawn on a fresh canvas. A canvas can't carry hidden file data, so nothing old survives. Hidden areas are shrunk to a few pixels and stretched back, so the detail is gone, not just blurred.

Total download: about 12 MB, once. After that, it's all on your device.

## ⚠️ Limitations (please read)

PostSafe helps a lot, but **no tool can catch everything**:

- It can miss text in unusual fonts, at steep angles or in low light, and license plates are often hard to read.
- It does not yet understand **landmarks, skylines, reflections, screens, uniforms or school logos**. Look for those yourself.
- Text reading currently works best for **Latin letters** (English and most European languages).
- HEIC photos open only in Safari (iPhones usually convert them to JPG when you pick a photo). Other browsers need JPG, PNG or WebP.

Always take one last look before you post.

## 🗺️ Roadmap

- [ ] Chrome Web Store, Firefox Add-ons and Edge Add-ons listings
- [ ] More languages for the app and for text reading (Cyrillic, Greek, Arabic, Chinese, Japanese, Korean…)
- [ ] License-plate detector with a permissive license
- [ ] Reflections, screens and documents
- [ ] Many photos at once
- [ ] “Share to PostSafe” from the phone gallery (Android)
- [ ] Warn before uploading a photo to a website (extension)

Ideas? [Open an issue](https://github.com/Claniel/PostSafe/issues/new/choose).

## 💜 Help make it better

- ⭐ **Star this repo**: it really helps other people find PostSafe
- 💖 **Sponsor it** on [GitHub Sponsors](https://github.com/sponsors/Claniel) to keep it free and growing
- 🗣️ **Share it** with someone who posts photos online
- 🔍 **Report a missed clue** with the [issue form](https://github.com/Claniel/PostSafe/issues/new/choose) (use your own, non-private photos)
- 🧩 **Write a detector** in about 30 lines: see [docs/DETECTORS.md](docs/DETECTORS.md)
- 🛠️ **Contribute code**: see [CONTRIBUTING.md](CONTRIBUTING.md)

Everything PostSafe does is built from small, separate **detectors**. Build your own, use PostSafe's building blocks in your own project, or fork it for your community. That's what the MIT license is for.

## 🔗 Related projects

- [StealthPixAI](https://github.com/Claniel/StealthPixAI): encrypt a message and hide it inside a PNG image. Runs in your browser, nothing is uploaded.

## 🙏 Built with

[Tesseract.js](https://github.com/naptha/tesseract.js) · [Human](https://github.com/vladmandic/human) · [TensorFlow.js](https://github.com/tensorflow/tfjs) · [MediaPipe BlazeFace](https://github.com/google-ai-edge/mediapipe) · [exifr](https://github.com/MikeKovarik/exifr) · [world-atlas](https://github.com/topojson/world-atlas) / [Natural Earth](https://www.naturalearthdata.com) · [all-the-cities](https://github.com/zeke/all-the-cities) / [GeoNames](https://www.geonames.org) (CC BY 4.0)

Full credits and licenses: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## 📄 License and legal

- Code: [MIT License](LICENSE)
- [Privacy policy](PRIVACY.md) · [Terms of use](TERMS.md) · [Security](SECURITY.md) · [Code of conduct](CODE_OF_CONDUCT.md)

The sample photo is drawn by code and shows no real person, home or car. PostSafe is not affiliated with any social network or camera maker.

<div align="center">

**If PostSafe helped you stay safe, please give it a ⭐**

</div>
