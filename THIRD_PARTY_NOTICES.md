# Third-Party Notices

PostSafe bundles the following open-source software, AI models and open data. Each keeps its own license. Copies of the license texts are in [`web/licenses/`](web/licenses/) and ship with the website and the browser extension.

| Component | Version | Used for | License | Source |
| --- | --- | --- | --- | --- |
| Tesseract.js | 7.0.0 | Running OCR in the browser | Apache-2.0 | <https://github.com/naptha/tesseract.js> |
| Tesseract.js Core | 6.1.2 | Tesseract OCR engine compiled to WebAssembly | Apache-2.0 | <https://github.com/naptha/tesseract.js-core> |
| Tesseract OCR | (in Tesseract.js Core) | OCR engine | Apache-2.0 | <https://github.com/tesseract-ocr/tesseract> |
| Leptonica and image libraries | (in Tesseract.js Core) | Image handling inside the OCR engine | Permissive (BSD-style, zlib, libpng, IJG); see the `third_party` folder of Tesseract.js Core | <https://github.com/naptha/tesseract.js-core> |
| Tesseract English model (`eng`, tessdata_best, integer) | 4.0.0 via `@tesseract.js-data/eng` 1.0.0 | Recognizing English text | Apache-2.0 | <https://github.com/tesseract-ocr/tessdata_best> |
| Human by Vladimir Mandic | 3.3.6 | Running the face model | MIT | <https://github.com/vladmandic/human> |
| TensorFlow.js | (bundled in Human) | Running AI models on the GPU | Apache-2.0 | <https://github.com/tensorflow/tfjs> |
| MediaPipe BlazeFace model (Google), as packaged in Human | – | Finding faces | Apache-2.0 | <https://github.com/google-ai-edge/mediapipe> |
| exifr by Mike Kovařík | 7.1.3 | Reading EXIF, GPS, XMP and IPTC data | MIT | <https://github.com/MikeKovarik/exifr> |
| world-atlas by Mike Bostock | 2.0.2 | Offline map outlines | ISC | <https://github.com/topojson/world-atlas> |
| Natural Earth | (in world-atlas) | Map data | Public domain | <https://www.naturalearthdata.com> |
| topojson-client | 3.1.0 | Converting map data (build step only) | ISC | <https://github.com/topojson/topojson-client> |
| all-the-cities by Zeke Sikelianos | 3.1.0 | Town names and positions | MIT (code); data from GeoNames | <https://github.com/zeke/all-the-cities> |
| GeoNames gazetteer, via `cities.json` | 1.1.67 | Town and region names | CC BY 4.0 | <https://www.geonames.org> |

## Attribution required by CC BY 4.0

Place and region names are from the **GeoNames** geographical database (<https://www.geonames.org>), licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). **Changes made:** reduced to places with at least 5,000 inhabitants, coordinates rounded to 3 decimals, and converted to a compact text format by `scripts/vendor.mjs`.

## Apache License 2.0 notice

Tesseract.js, Tesseract.js Core, Tesseract OCR, the Tesseract `eng` model, TensorFlow.js and the MediaPipe BlazeFace model are licensed under the Apache License, Version 2.0. You may obtain a copy of the license at <http://www.apache.org/licenses/LICENSE-2.0> or in [`web/licenses/tesseract.js-LICENSE.txt`](web/licenses/tesseract.js-LICENSE.txt). These components are redistributed unmodified, except that source-map comments were removed from the JavaScript files.

## Sample photo

`web/samples/street.jpg` is drawn by code (`scripts/make_sample.py`) and released under the MIT License with the rest of PostSafe. It shows no real person, home or vehicle; its hidden data (name, camera, serial number, GPS point in a public park) is made up for the demo.
