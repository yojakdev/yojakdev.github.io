# FormReady

Free English/Hindi photo, signature and PDF tools for online forms.

[Open FormReady](https://yojakdev.github.io/formready/)

- Photo: crop, resize, rotate and compress JPG/PNG.
- Signature: crop, clean and compress signature images.
- PDF: merge, reorder, delete pages, convert images and compress.

Files are processed in the browser. GitHub Pages receives ordinary site-asset requests. This directory contains the production build.

Created by Yojak Choubisa | [LinkedIn](https://www.linkedin.com/in/yojak-choubisa-a40665391/) | [GitHub](https://github.com/yojakdev)

## Size controls, PDF tools and themes

- Photo, signature and PDF size controls include synchronized numeric fields and a two-handle logarithmic slider (1–5120 KB; 5 MB = 5120 KB). Clear both fields for no limit. When typed bounds cross, the other bound moves to match.
- PDF cards: merge, split, reorder, delete, rotate, images to PDF, PDF to images, page numbers, text watermark and compression. Split and image exports are generated locally on demand.
- English/Hindi labels and Light, Dark or System theme. Only the theme preference is saved in localStorage; files are not stored there.
- The large PDF engine is loaded on demand, not for photo/signature editing. The local Noto Sans Devanagari font is distributed under the license in `assets/noto-license.txt`.

## Run automated checks

With Node.js 24, from this directory:

```sh
npm ci --prefix tests
npm test --prefix tests
```

Tests cover logarithmic bounds, keyboard controls, split validation, rotation coordinates, DOM interactions and generated PDF/image outputs. The integration tests use jsdom and a canvas implementation; they are not a substitute for testing on physical phones or in real browsers. The production site is static and requires no npm install.
