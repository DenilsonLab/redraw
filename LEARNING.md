# Learning Blood with this project

Read the code in this order: `redraw/redraw.blood`, `redraw/redraw_tests.blood`, `bricks/bricks.blood`, `bricks/web.blood`.

## What to notice

- **`mut` appears twice.** `fn clear(mut px: [u32], ...)` may change its argument, and the caller must also write `redraw.clear(mut px, ...)`. Parameters without `mut` or `move` are read-only borrows.
- **`let` variables can change.** There is no `let mut` as in Rust.
- **There are no imports.** Other packages are used by full name, such as `redraw.rect`.
- **There are no automatic number conversions.** Write `.to_i64()`, `.to_f32()` and so on.
- **Overflow stops the program.** Integer `+`, `-` and `*` are checked while the program runs.
- **`@export` and `@repr(C)`** make functions and structs usable from JavaScript.

## Exercises

1. **Warm-up:** change the paddle width, ball speed and row colors.
2. **`redraw.outline`:** draw a rectangle's border using `line`. Write its test first.
3. **`redraw.triangle`:** fill a triangle. This is the basis of 3D rendering.
4. **`redraw.sprite`:** copy an image from a `[u32]` slice, skipping transparent pixels and clipping at the edges.
5. **Tougher bricks:** make some take two hits. The `u64` that stores the bricks holds one bit each, so you will need another way to store them.
6. **A second game:** build Snake or Pong with `redraw`, without changing the library for that game alone.

Run `blood test` after each change. `blood guide` opens the language guide in the terminal.
