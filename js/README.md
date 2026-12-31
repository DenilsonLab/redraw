# redraw2d

**English** · [Español](README.es.md)

Fast 2D pixel drawing for JavaScript: shapes, text, sprite sheets and transparency. It runs on the CPU, in WebAssembly built from [Redraw](https://github.com/DenilsonLab/redraw). It has no dependencies and weighs 15 KB with gzip.

It only draws. Your engine or game keeps its own loop, input, sound and physics.

| [Crystal Cave](https://denilsonlab.github.io/redraw/js/examples/cave.html) | [Fireflies](https://denilsonlab.github.io/redraw/js/examples/fireflies.html) |
|---|---|
| ![A miner next to glowing crystals and see-through water](https://denilsonlab.github.io/redraw/docs/cave.png) | ![A lantern lighting a dark forest](https://denilsonlab.github.io/redraw/docs/fireflies.png) |

## Start

It isn't on npm yet. Import it from its address, or copy `redraw.js` and `wasm.js` into your project (and `redraw.d.ts` for TypeScript). It works in browsers, in Node 18 or newer, and with bundlers.

```html
<canvas id="screen" style="width: 640px; image-rendering: pixelated"></canvas>
<script type="module">
  import { createCanvas, loadImage, rgb, rgba } from "https://denilsonlab.github.io/redraw/js/redraw.js";

  const canvas = await createCanvas(320, 180, { target: document.querySelector("#screen") });
  const sheet = canvas.image(await loadImage("https://denilsonlab.github.io/redraw/js/examples/sheet.png"));
  const tiles = sheet.grid(16, 16);

  canvas.clear(rgb(35, 29, 56));
  canvas.circle(160, 90, 40, rgba(255, 209, 102, 0.5));
  canvas.draw(tiles[1], 152, 82, { flipX: true });
  canvas.text("HELLO", 145, 110, rgb(255, 255, 255));
  canvas.show();
</script>
```

That address always has the latest version. For something you publish, copy the files.

## Reference

`await createCanvas(width, height, { target })` creates a canvas. `target` is a `<canvas>` or an `OffscreenCanvas`; without it you can still draw and read `pixels`, for example on a server.

| On a canvas | What it does |
|---|---|
| `clear(color)` | Fills everything |
| `pixel(x, y, color)` | One pixel |
| `rect(x, y, width, height, color)` | Filled rectangle |
| `circle(x, y, radius, color)` | Filled circle around (x, y) |
| `line(x1, y1, x2, y2, color)` | Line, with both ends |
| `text(words, x, y, color, scale)` | Text in capitals, with accents and `\n` |
| `image(source)` | Copies an `ImageData`, or any `{ width, height, data }`, and returns a sprite |
| `draw(sprite, x, y, options)` | Draws a sprite. Options: `flipX`, `flipY`, `opacity` (0 to 1) and `add`, which adds light |
| `show()` | Puts the pixels on `target` |
| `pixels` | The pixels, as a `Uint32Array`. Read it again after creating an image |

| On a sprite | What it does |
|---|---|
| `grid(width, height)` | Splits a sheet into an array of sprites, row by row |
| `part(x, y, width, height)` | One piece of any size |
| `free()` | Gives back the memory of the image and all its parts |

| Function | What it does |
|---|---|
| `rgb(r, g, b)`, `rgba(r, g, b, a)`, `hex("#ffcc00")` | Colors. Channels go from 0 to 255, and `a` from 0 to 1 |
| `loadImage(url)` | Downloads and decodes an image, in browsers |
| `textSize(words, scale)` | `width` and `height` of a text |

Coordinates are rounded down, and anything outside the canvas is clipped. A sprite can only be drawn on the canvas that created it.

## Speed

Measured in Node on a 2.3 GHz Xeon server, on a 640x360 canvas, including the call from JavaScript:

| Drawing | Time |
|---|---:|
| 16x16 sprite | 150 ns |
| 16x16 sprite, half transparent | 230 to 280 ns |
| 16x16 sprite, added light | 190 ns |
| 16x16 rectangle, opaque / translucent | 77 / 200 ns |
| Text, 12 characters | 390 ns |

A call costs about 15 ns, so there is no need to group your drawings. An image with no half transparent pixels takes a faster path by itself, unless you pass `opacity`.

This suits small, pixel-art canvases. At high resolutions, or with rotation and filters, use the GPU.

### Against plain JavaScript

The same drawings in [well-optimized plain JavaScript](bench/pure.js), which a test checks pixel by pixel, on Node 22 and the same server:

| Drawing | Plain JavaScript | redraw2d | Speedup |
|---|---:|---:|---:|
| Clear 640x360 | 15,215 ns | 15,448 ns | 1.0x |
| Rectangle 16x16 | 224 ns | 80 ns | 2.8x |
| Rectangle 64x64 | 1,128 ns | 519 ns | 2.2x |
| Translucent rectangle 64x64 | 5,915 ns | 2,427 ns | 2.4x |
| Circle 32 px wide | 665 ns | 368 ns | 1.8x |
| Sprite 16x16 | 390 ns | 150 ns | 2.6x |
| Sprite 64x64 | 5,444 ns | 1,245 ns | 4.4x |
| Half transparent sprite 16x16 | 604 ns | 228 ns | 2.6x |
| Half transparent sprite 64x64 | 8,450 ns | 2,486 ns | 3.4x |
| Sprite 16x16, with opacity | 751 ns | 268 ns | 2.8x |
| Sprite 16x16, added light | 839 ns | 197 ns | 4.2x |
| Rectangle 1x1 | 16 ns | 35 ns | 0.5x |

The gain comes from working on four pixels per instruction, which JavaScript can't do. It disappears when there is nothing to group: filling the whole canvas is a tie, because `fill` is already native, and for loose pixels plain JavaScript is faster, because the call costs more than the drawing. For those, write to `pixels`. Measure on your machine with `npm run bench`.

## How it runs in a browser

Browsers don't know Blood, and don't need to. `build.sh` compiles the Blood code to WebAssembly, a format that every modern browser runs, and saves the result as text inside `wasm.js`. Nobody who uses the library has to install Blood; only whoever changes the Blood code does.

## Limits

- No rotation or scaling of images, and a single font.
- One thread. The Blood library can [split a frame between several](https://github.com/DenilsonLab/redraw/tree/main/redraw#threads).
- The canvas is always opaque. Browsers need WebAssembly SIMD.

## Examples and tests

`examples/` has two games. `cave.js` shows sheets, tile maps and see-through water; `fireflies.js`, darkness, light and ghosts. Their sprites are drawn as text in `make-sheet.js`.

From this folder, `npm test` checks the library, that both levels of Crystal Cave can be finished with every crystal, and that Fireflies can be won. The WebAssembly comes from `js/bridge/`: rebuild it with `sh build.sh` in the main folder.

[MIT](https://github.com/DenilsonLab/redraw/blob/main/LICENSE)
