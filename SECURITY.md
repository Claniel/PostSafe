# Security Policy

PostSafe exists to protect people, so security and privacy bugs are taken seriously.

## Reporting a problem

**Please do not open a public issue for security problems.**
Use GitHub's private reporting instead: go to the **Security** tab of this repository and click **Report a vulnerability**.

Please include what you found, how to reproduce it and what an attacker could do with it. You will get an answer as soon as possible.

## What counts

- Any way a photo, or data from a photo, could leave the user's device
- Any way the saved “safe copy” could still contain hidden data (EXIF, GPS, XMP, IPTC, thumbnails)
- Hidden areas that can be recovered from the saved copy
- Problems in the browser extension's permissions or in how it loads images
- Supply-chain issues in the bundled libraries or models

## What does not count

- An object, text or face that PostSafe did not detect. That is a normal limitation; please open a regular issue with an example so detection can improve. Use only photos you have the right to share, and never share a photo of someone else's private information.

## Supported versions

Only the latest version on the `main` branch and the latest browser extension release are supported.
