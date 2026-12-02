# Hero film: "Keep what you see"

The 20-second loop at the top of the website (`site/assets/hero.mp4`). It is rendered entirely in code with three.js: no video model, no stock footage. The prints inside the glass are the CC0 photos in `design/photos/`.

It follows the Glass Product Render style of [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar). `studio.js` and the material functions in `product.js` are adapted from that style's demo, under the MIT License (`LICENSE-lemo-opuscar-MIT.txt`). The object, story, timing and camera are ours.

## Rebuild

1. Clone Lemo-Opuscar and install its two npm packages (`three`, `playwright-core`): `npm install` in the clone.
2. Copy this folder to `films/media-saver-glass/` inside the clone, and copy `lake-dawn.jpg`, `desert-road.jpg`, `forest-falls.jpg` and `balloons.jpg` from `design/photos/` into `films/media-saver-glass/photos/`.
3. From the clone's root:

```sh
node core/render/still.mjs films/media-saver-glass 3 5.2 10.8 14.6 --size 1280x720   # review stills
node core/render/video.mjs films/media-saver-glass --fps 24 --workers 4 --size 1600x900 --out films/media-saver-glass/out/hero.mp4
ffmpeg -i films/media-saver-glass/out/hero.mp4 -an -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p \
  -movflags +faststart -vf scale=1280:720 hero.mp4
```

The film is silent on purpose: it autoplays muted on the page.
