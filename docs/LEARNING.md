# Learning Blood with this project

**English** · [Español](LEARNING.es.md)

Read the code in this order:

1. `bench/naive/naive.blood`: the simplest way to draw each shape. Start here.
2. `redraw/redraw.blood`: the same shapes, optimized. Compare the two versions of `circle`.
3. `redraw/redraw_tests.blood` and `bench/drawing/bench_tests.blood`: how to test them.
4. `examples/games/bricks/bricks.blood` and `examples/games/bricks/web.blood`: a small game and its link with the page.
5. `examples/games/storm/storm.blood` and `examples/games/storm/art.blood`: a larger game.
6. `redraw/text.blood` and `redraw/threads.blood`: the font, and how the number of threads is chosen.

## How a frame reaches the screen

1. The page asks WebAssembly for memory once, for the game state and the pixels.
2. About 60 times per second it calls `step`, which moves the game by 1/60 s, and then `draw`.
3. `draw` writes colors into the pixel slice. Pixel (x, y) is at position `y * width + x`.
4. The page copies those pixels to the canvas with `putImageData`.

The speed of the game doesn't depend on the screen: a slow screen gets several steps per drawing. Storm also draws positions in between two steps, so the movement looks smooth on any screen.

## What to notice in the language

- **`mut` appears twice.** `fn clear(mut px: [u32], ...)` may change its argument, and the caller must also write `redraw.clear(mut px, ...)`. Parameters without `mut` or `move` are read-only borrows.
- **`let` variables can change.** There is no `let mut` as in Rust.
- **There are no imports.** Other packages are used by full name, such as `redraw.rect`.
- **There are no automatic number conversions.** Write `.to_i64()`, `.to_f32()` and so on.
- **Overflow stops the program.** Integer `+`, `-` and `*` are checked while the program runs.
- **`if` and `match` return values**, and the last expression of a function is its result.
- **`Option` replaces null.** See `clip` in `redraw.blood`: `let .Some(c) = clip(...) else { return }`.
- **`std.simd`** works on several numbers at once. `span` in `redraw.blood` is the shortest example.
- **`@export` and `@repr(C)`** make functions and structs usable from JavaScript.

## Exercises

1. **Warm-up:** change the paddle width, ball speed and row colors in `bricks`.
2. **`redraw.outline`:** draw a rectangle's border using `line`. Write its test first.
3. **`redraw.triangle`:** fill a triangle row by row with `span`. This is the basis of 3D rendering.
4. **`redraw.sprite_flip_y`:** draw a sprite upside down. Write the simple version in `naive` first, then compare both in `bench`.
5. **Tougher bricks:** make some take two hits. The `u64` that stores the bricks holds one bit each, so you will need another way to store them.
6. **Load test:** raise the limits in `storm.blood` (and in `examples/games/storm/page.html`) until a frame takes 16 ms on your machine.
7. **A third game:** build Snake or Pong with `redraw`, without changing the library for that game alone.

Run `blood test` after each change. `blood guide` opens the language guide in the terminal.
