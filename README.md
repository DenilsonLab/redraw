# Redraw

**English** · [Español](README.es.md)

A small, fast 2D drawing library that runs on the CPU, written from scratch in [Blood](https://blood-lang.org) and compiled to WebAssembly. It comes with two games that draw everything with it.

![Redraw Storm: a ship surrounded by hundreds of enemies and thousands of glowing sparks](docs/storm.png)

**Redraw Storm** moves about 7,000 enemies, shots and glowing sparks at 640x360. The whole frame (game logic, drawing and copy to the canvas) took about 1 ms of the 16.7 ms available at 60 fps on a 2.3 GHz Xeon server. No GPU is used to draw.

## Try it

Play online, on a computer or a phone:

- [**Redraw Storm**](https://denilsonlab.github.io/redraw/web/storm.html). A button switches to plain per-pixel drawing, so you can compare the time on your own machine.
- [**Blood Bricks**](https://denilsonlab.github.io/redraw/web/index.html), a small brick-breaking game.

You can also download the repository and open `web/storm.html` or `web/index.html`. They need no server or installation.

![Blood Bricks: five rows of colored bricks, a ball and a paddle](docs/screenshot.png)

## Use the library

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
| `sprite_add(px, size, x, y, w, h, img)` | An image added to what is there, for light and glow |
| `number(px, size, right, y, scale, value, color)` | A number, aligned to the right |

An image is a `[u32]` slice of `w * h` colors, row by row.

## What makes it fast

1. **Clip once, not per pixel.** Each shape is cut to the canvas before drawing, so the inner loops have no edge tests.
2. **Four pixels per instruction.** Rows are filled with 128-bit SIMD. The last store overlaps the previous one instead of looping over leftovers.
3. **Circles are rows.** Instead of testing every pixel of the square around it, a circle works out the width of each row and fills it. It needs no square roots.
4. **Sprites without branches.** Transparent pixels are chosen with a SIMD mask, not an `if` per pixel.
5. **Glow with whole numbers.** `sprite_add` adds red and blue in a single operation and stops at 255 with a bit mask.
6. **No allocations.** Nothing is created or freed while drawing.

The game helps too: living things are packed together in memory, and a 16-pixel grid means each shot checks only the enemies next to it.

### Measurements

Time per call against `naive/`, the obvious version that visits and checks every pixel. Its `rect`, `circle` and `line` are the code of Redraw 0.1.

| Operation | Per pixel | Redraw | Speedup |
|---|---:|---:|---:|
| `clear` 640x360 | 15.5 µs | 15.8 µs | 1.0x |
| `rect` 4x4 | 34 ns | 17 ns | 2.0x |
| `rect` 16x16 | 271 ns | 66 ns | 4.1x |
| `rect` 64x64 | 2,815 ns | 434 ns | 6.5x |
| `circle` 8 px wide | 485 ns | 110 ns | 4.4x |
| `circle` 32 px wide | 5,814 ns | 417 ns | 14.0x |
| `line` up to 64 px | 313 ns | 188 ns | 1.7x |
| `sprite` 16x16 | 501 ns | 115 ns | 4.4x |
| `sprite_add` 8x8 | 288 ns | 88 ns | 3.3x |
| `sprite_add` 16x16 | 1,001 ns | 262 ns | 3.8x |

WebAssembly in Node 22, Intel Xeon at 2.30 GHz, Blood 0.0.26, median of 21 runs. Shapes are at random positions, some cut by the edges. `clear` doesn't improve because the compiler already turned the original loop into SIMD. Repeat it with `node bench/run.mjs` after building.

The tests draw thousands of random shapes with both versions and require identical pixels.

## Build

You need Blood, Clang 16 or newer, `wasm-ld` and Python 3. Tested with Blood 0.0.26 on Linux x86-64.

```sh
sh build.sh
```

This runs the tests and rebuilds both pages in `web/`. To run only the tests, use `blood test`.

| Folder | Contents |
|---|---|
| `redraw/` | The library. It has no dependencies and knows nothing about the games |
| `naive/` | The per-pixel version, used to compare |
| `bench/` | The benchmark and the tests that compare both versions |
| `bricks/`, `storm/` | The games. In each, `web.blood` holds the functions the page calls |
| `web/` | Page templates and the built pages |

New to Blood? Start with [LEARNING.md](LEARNING.md).

## Limitations

- Drawing runs on one CPU thread. It suits pixel-art canvases; the cost grows with the number of pixels.
- There is no text beyond digits, no rotation or scaling, and no partial transparency other than `sprite_add`.
- Coordinates and sizes must stay in a sensible range (millions are fine). Extreme values overflow, which stops the program.
- A long line that is only partly on the canvas still walks its hidden part.
- The browser must support WebAssembly SIMD.
- Blood is in early pre-alpha, so newer versions may need code changes.

## License

[MIT](LICENSE)
