# Redraw

**English** · [Español](README.es.md)

A small, fast 2D drawing library that runs on the CPU, written from scratch in [Blood](https://blood-lang.org) and compiled to WebAssembly. It comes with two games that draw everything with it.

![Redraw Storm: a ship surrounded by hundreds of enemies and thousands of glowing sparks](docs/storm.png)

**Redraw Storm** moves about 7,000 enemies, shots and glowing sparks at 640x360. The whole frame (game logic, drawing and copy to the canvas) took about 1 ms of the 16.7 ms available at 60 fps on a 2.3 GHz Xeon server. No GPU is used to draw.

## Try it

Play online, on a computer or a phone:

- [**Redraw Storm**](https://denilsonlab.github.io/redraw/web/storm.html). You can switch to plain per-pixel drawing and choose the number of threads, to compare the time on your own machine.
- [**Blood Bricks**](https://denilsonlab.github.io/redraw/web/index.html), a small brick-breaking game.

You can also download the repository and open `web/storm.html` or `web/index.html`. They need no server or installation.

![Blood Bricks: five rows of colored bricks, a ball and a paddle](docs/screenshot.png)

## Use it from JavaScript

You don't need Blood: [`js/`](js/README.md) has a package for browsers and Node, with sprite sheets, transparency and TypeScript types. Two more games show it: [Crystal Cave](https://denilsonlab.github.io/redraw/js/examples/cave.html) and [Fireflies](https://denilsonlab.github.io/redraw/js/examples/fireflies.html).

## Desktop windows

[**Redraw UI**](ui/README.md) makes desktop programs in Blood with HTML and CSS: windows, buttons, forms, tables and dialogs, drawn with this library and with no others. For Linux and Windows.

![A stock manager made with Redraw UI](docs/ui-inventory.png)

## Use it from Blood

A canvas is a `[u32]` slice with one number per pixel, plus a `Size`. You own the memory; Redraw only writes to it and allocates nothing.

1. Copy the `redraw/` folder into your project and list it in `workspace.blood`:

   ```blood
   Workspace { members: ["redraw", "hello"] }
   ```

2. Declare it in your package, `hello/package.blood`:

   ```blood
   Package {
       name: "hello"
       deps: [Dep { name: "redraw", caps: [] }]
   }
   ```

3. Draw, in `hello/hello.blood`:

   ```blood
   namespace hello

   pub fn draw(mut px: [u32]) {
       let size = redraw.Size { w: 320, h: 240 }
       redraw.clear(mut px, redraw.rgb(16, 19, 30))
       redraw.rect(mut px, size, 20, 20, 80, 40, redraw.rgb(232, 72, 85))
       redraw.circle(mut px, size, 160, 120, 30, redraw.rgb(249, 200, 70))
       redraw.line(mut px, size, 0, 0, 319, 239, redraw.rgb(70, 140, 230))
       redraw.number(mut px, size, 310, 10, 3, 1234, redraw.rgb(238, 240, 245))
   }

   test "the circle is drawn" {
       let px: Vec<u32> = Vec.filled(320 * 240, 0u32)
       draw(mut px)
       assert px[140 * 320 + 160] == redraw.rgb(249, 200, 70)
   }
   ```

To show the result in a web page, export a function that calls `draw` and copy the pixels to a canvas with `putImageData`. `bricks/web.blood` and `web/template.html` are a short, complete example.

### Functions

All of them take `mut px` first. Everything except `clear` also takes the `Size` and is clipped at the edges, so you can draw partly or fully off the canvas.

| Function | Draws |
|---|---|
| `rgb(r, g, b)` | Nothing: returns an opaque color |
| `clear(px, color)` | The whole canvas |
| `pixel(px, size, x, y, color)` | One pixel |
| `rect(px, size, x, y, w, h, color)` | A filled rectangle |
| `circle(px, size, cx, cy, r, color)` | A filled circle |
| `line(px, size, ax, ay, bx, by, color)` | A line, both ends included |
| `sprite(px, size, x, y, w, h, img)` | An image. Pixels with alpha 0 are skipped |
| `sprite_flip(px, size, x, y, w, h, img)` | The same image mirrored left to right |
| `image(px, size, x, y, img, part, look)` | A `Part` of an image, such as a frame of a sprite sheet. `Look` sets the blend (`Cut`, `Mix` or `Add`), the flips and the opacity. Call `premultiply(img)` once before using `Mix` |
| `rgba(r, g, b, a)` | A translucent color, for any shape or text |
| `sprite_add(px, size, x, y, w, h, img)` | An image added to what is there, for light and glow |
| `text(px, size, x, y, scale, words, color)` | Text, with `\n` for a new line. `text_width(words, scale)` tells its width |
| `number(px, size, right, y, scale, value, color)` | A number, aligned to the right |

An image is a `[u32]` slice of `w * h` colors, row by row.

The font has capital letters, digits, punctuation and the Spanish accents (`Ñ`, `Á`, `¿`...). Lowercase letters are drawn as capitals. Accents rise above the letter, so leave `2 * scale` pixels free above the first line.

### Threads

Redraw can split a frame into horizontal bands, one per thread. Each thread draws the whole scene into its own band, and clipping discards the rest.

- `band(h, count, i)` gives the `top` and height `h` of band `i`. Draw with `Size { w: w, h: band.h }` and subtract `band.top` from every y.
- `Tuner` decides how many threads to use. Call `next()` to know how many the next frame gets, and `record(ms)` with the time it took.

The tuner starts with one thread. If a frame takes over 4 ms, it tries twice as many, alternating both options frame by frame, and keeps the change only if it saves at least 15%. It also checks from time to time whether fewer would do. Light scenes stay on one thread, because waking others costs more than it saves.

You provide the threads. Storm uses web workers, each with its own copy of the module and its own memory, so it needs no special server headers: see `web/storm.template.html`.

## What makes it fast

1. **Clip once, not per pixel.** Each shape is cut to the canvas before drawing, so the inner loops have no edge tests.
2. **Four pixels per instruction.** Rows are filled with 128-bit SIMD. The last store overlaps the previous one instead of looping over leftovers.
3. **Circles are rows.** Instead of testing every pixel of the square around it, a circle works out the width of each row and fills it. It needs no square roots.
4. **Sprites without branches.** Transparent pixels are chosen with a SIMD mask, not an `if` per pixel.
5. **Glow in one instruction.** `sprite_add` adds the 16 channels of four pixels at once, stopping at 255.
6. **No allocations.** Nothing is created or freed while drawing.
7. **Threads only when they pay.** See [Threads](#threads).

The game helps too: living things are packed together in memory, and a 16-pixel grid means each shot checks only the enemies next to it.

### Measurements

Time per call against `naive/`, the obvious version that visits and checks every pixel. Its `rect`, `circle` and `line` are the code of Redraw 0.1.

| Operation | Per pixel | Redraw | Speedup |
|---|---:|---:|---:|
| `clear` 640x360 | 15.3 µs | 15.6 µs | 1.0x |
| `rect` 4x4 | 31 ns | 17 ns | 1.8x |
| `rect` 16x16 | 239 ns | 63 ns | 3.8x |
| `rect` 64x64 | 2,900 ns | 436 ns | 6.7x |
| `circle` 8 px wide | 486 ns | 109 ns | 4.5x |
| `circle` 32 px wide | 5,999 ns | 408 ns | 14.7x |
| `line` up to 64 px | 309 ns | 188 ns | 1.6x |
| `sprite` 16x16 | 611 ns | 99 ns | 6.2x |
| `sprite_flip` 16x16 | 684 ns | 107 ns | 6.4x |
| `text`, 12 characters, scale 1 | 2,275 ns | 346 ns | 6.6x |
| `text`, 12 characters, scale 3 | 3,774 ns | 2,477 ns | 1.5x |
| `image` with alpha, 16x16 | 1,504 ns | 182 ns | 8.2x |
| `image` with alpha and opacity, 16x16 | 1,506 ns | 250 ns | 6.0x |
| translucent `rect` 16x16 | 617 ns | 183 ns | 3.4x |
| `sprite_add` 8x8 | 280 ns | 43 ns | 6.5x |
| `sprite_add` 16x16 | 1,025 ns | 99 ns | 10.4x |

WebAssembly in Node 22, Intel Xeon at 2.30 GHz, Blood 0.0.26, median of 21 runs. Shapes are at random positions, some cut by the edges. `clear` doesn't improve because the compiler already turned the original loop into SIMD. Repeat it with `node bench/run.mjs` after building.

### Threads in practice

Storm is light enough for one thread. With its drawing repeated 24 times per frame to make it heavy, frames took about 9 ms with one thread and 6 ms with two on the same server. Four threads were no faster than two: copying the scene and waiting for the slowest band cancel the gain.

The tests draw thousands of random shapes with both versions and require identical pixels.

## Build

You need Blood, Clang 16 or newer, `wasm-ld` and Python 3. Tested with Blood 0.0.26 on Linux x86-64.

```sh
sh build.sh
```

This runs the tests and rebuilds both pages in `web/` and the WebAssembly in `js/`. To test the JavaScript package, run `npm test` inside `js/`. To run only the tests, use `blood test`.

| Folder | Contents |
|---|---|
| `redraw/` | The library. It has no dependencies and knows nothing about the games |
| `naive/` | The per-pixel version, used to compare |
| `bench/` | The benchmark and the tests that compare both versions |
| `bricks/`, `storm/` | The games. In each, `web.blood` holds the functions the page calls |
| `bridge/` | The functions that the JavaScript package calls |
| `js/` | The JavaScript package, with its examples and tests |
| `web/` | Page templates and the built pages |
| `ui/`, `demos/` | Redraw UI and its example programs |

New to Blood? Start with [LEARNING.md](LEARNING.md).

## Limitations

- Drawing runs on the CPU. It suits pixel-art canvases; the cost grows with the number of pixels.
- There is a single font, and no rotation or scaling of images.
- Coordinates and sizes must stay in a sensible range (millions are fine). Extreme values overflow, which stops the program.
- A long line that is only partly on the canvas still walks its hidden part.
- The browser must support WebAssembly SIMD.
- Blood is in early pre-alpha, so newer versions may need code changes.

## License

[MIT](LICENSE)
