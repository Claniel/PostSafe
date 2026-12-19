# Changelog

## 0.1.0 – 2026-12-19

First release.

- Finds hidden file data: GPS location (with an offline map and town name), owner name, camera serial number, date, device and software
- Reads signs, labels and numbers with on-device OCR: street names, postcodes, phone numbers, emails, links, names on labels, house numbers, possible license plates
- Finds faces with an on-device AI model
- Finds QR codes and barcodes where the browser supports it
- Blur, pixelate or black-box any finding; draw your own areas
- Saves a fresh copy with all hidden data removed, and checks the saved file
- Works offline after the first visit; installable as an app
- Browser extension for Chrome, Edge and Firefox with “Check this image with PostSafe” on right-click
- Tested on realistic photos (see the README): street signs split by a bolt are read as one line, the name under a “SHIP TO:” heading is found, and big unsure “faces” in sweaters or flowers are ignored
- Extension zips are built by a small script in the repo, the same bytes every time, with no outside tools
