# Redraw

A small 2D software renderer written from scratch in [Blood](https://blood-lang.org), and a brick-breaking game that uses it. Both compile to a WebAssembly module of about 8.5 KB that runs in the browser.

![Blood Bricks](docs/screenshot.png)

## How it works

| Part | Role |
|---|---|
| `redraw/` | The graphics library: clipped rectangles, circles, Bresenham lines and bitmap digits. It has no dependencies and knows nothing about the game. |
| `bricks/` | The game. `bricks.blood` holds the logic and drawing; `web.blood` exports the functions the page calls. |
| `web/` | The page: reads input, calls the game and copies its pixels to a canvas. |

- **The page owns the memory.** It allocates the game state and a 320x240 pixel buffer inside WebAssembly memory and passes both to Blood, so the Blood code needs no global state.
- **Fixed time step.** The game advances in steps of 1/60 s, so its speed doesn't depend on the screen's refresh rate.
- **Logic is separate from drawing.** One test plays a full game without a screen and clears every brick.

## Build

You need Blood, Clang 16 or newer, `wasm-ld` and Python 3. Tested with Blood 0.0.26 on Linux x86-64.

```sh
sh build.sh
```

Then open `web/index.html`. To run only the tests, use `blood test`.

## Limitations

- Drawing runs on the CPU, which suits small pixel-art canvases.
- There are no sprites, text or sound yet.
- Blood is in early pre-alpha, so newer versions may need code changes.
