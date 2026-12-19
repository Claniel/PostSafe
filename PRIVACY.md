# Privacy Policy

_Last updated: 19 December 2026_

This policy covers the PostSafe website (`claniel.github.io/postsafe`) and the PostSafe browser extension.

## The short version

**PostSafe does not collect, upload, store or share your photos or any personal data.**
Every check runs inside your own browser, on your own device. There is no PostSafe server, no account, no analytics, no ads and no cookies.

## What happens to your photo

- When you open a photo, your browser reads it into memory on your device.
- The checks (hidden data, text, faces, QR codes) run locally, using AI models that are part of PostSafe itself.
- The safe copy is created on your device and saved only where you choose.
- When you close or reload the page, the photo is gone from memory. PostSafe never writes your photo to browser storage.

The website is locked by a Content‑Security‑Policy that tells your browser to block connections to any other server. You can check this yourself: load the page once, turn on airplane mode, and PostSafe keeps working.

## What is stored on your device

PostSafe stores only these things, and only in your own browser:

| What | Why | How to remove |
| --- | --- | --- |
| Copies of PostSafe's own files (code, AI models, map data), via a service worker | So the website works offline | Clear site data for the website in your browser settings |
| Your light/dark choice and a note that the models are ready (`localStorage`) | So the page remembers your choice | Clear site data |

None of this contains your photos, and none of it is sent anywhere.

## Hosting

The website is hosted on GitHub Pages. When your browser downloads the page, GitHub's servers receive the usual technical information any website receives (such as your IP address and browser type) and may keep it in logs for security reasons. PostSafe has no access to these logs. See the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

## Browser extension

The extension contains the same app and works the same way, fully offline.

- **`contextMenus` permission:** adds “Check this image with PostSafe” when you right-click an image.
- **Optional access to a website (only when you ask):** if you right-click an image on a website, PostSafe asks your permission to download that one image from that one website. It is used only to load images you choose. You can remove this permission at any time in your browser's extension settings.
- The extension does not read the pages you visit, does not track your browsing and has no remote code.

**Chrome Web Store / Firefox Add-ons disclosure:** PostSafe does not collect or transmit user data of any kind. It does not sell data, does not use data for purposes unrelated to its single purpose, and does not use data to determine creditworthiness or for lending.

## Children

PostSafe collects no personal data from anyone, including children.

## Your rights (GDPR and similar laws)

Because PostSafe does not collect or process personal data on any server, there is no data we could show, correct, export or delete. All processing happens on your device under your control.

## Changes

If this policy changes, the new version will be published in this file with a new date. The history of every change is visible in the repository.

## Contact

Questions? Open an issue at <https://github.com/Claniel/postsafe/issues>.
