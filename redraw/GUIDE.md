# Your first game in Blood

**English** · [Español](GUIDE.es.md)

From an empty folder to a ball that you steer in a web page, with the [Redraw engine](README.md). The engine only writes pixels into memory, so the game is made of three parts:

| File | What it does |
|---|---|
| `hello.blood` | The game: its state, `step` to advance it and `draw` to paint it. Knows nothing about the web |
| `web.blood` | Gives those functions to JavaScript |
| `index.html` | Keeps the memory and the clock, reads the keys and shows the pixels |

You need Blood 0.0.29, and Clang with `wasm-ld` to build for the web. Every function for drawing is in [the README](README.md#functions).

## The game

`hello/package.blood`

```blood
Package {
    name: "hello"
    version: "0.1.0"
    entry: "hello.web"
    deps: [Dep { name: "redraw", source: .Git { url: "https://github.com/DenilsonLab/redraw.git", tag: "v0.6.0", path: "redraw" }, caps: [] }]
    caps: []
    ffi: Ffi { symbols: ["hello_*"] }
}
```

`ffi` names the functions that the page can call. `*` stands for any ending.

`hello/hello.blood`

```blood
namespace hello

pub const W: i64 = 320
pub const H: i64 = 240

@repr(C) @derive(Copy)
pub struct State { x: f32, speed: f32, bounces: u32 }

pub fn fresh() -> State { State { x: 160.0, speed: 2.0, bounces: 0 } }

/// Advances 1/60 of a second. `dir` is -1, 0 or 1.
pub fn step(mut s: State, dir: i32) {
    if dir != 0 { s.speed = dir.to_f32() * 2.0 }
    s.x += s.speed
    if s.x < 20.0 { s.x = 20.0; s.speed = 2.0; s.bounces += 1 }
    if s.x > 300.0 { s.x = 300.0; s.speed = -2.0; s.bounces += 1 }
}

pub fn draw(s: State, mut px: [u32]) {
    let size = redraw.Size { w: W, h: H }
    redraw.clear(mut px, redraw.rgb(16, 19, 30))
    redraw.circle(mut px, size, s.x.to_i64(), 120, 20, redraw.rgb(249, 200, 70))
    redraw.text(mut px, size, 10, 12, 2, "Bounces: ${s.bounces}", redraw.rgb(238, 240, 245))
}

test "the ball moves, turns and is drawn" {
    let s = fresh()
    for _ in 0..30 { step(mut s, 0) }
    let px: Vec<u32> = Vec.filled((W * H).to_u64(), 0u32)
    draw(s, mut px)
    assert px[120 * 320 + 220] == redraw.rgb(249, 200, 70)
    assert px[120 * 320 + 160] == redraw.rgb(16, 19, 30)
    step(mut s, -1)
    assert s.x == 218.0
}
```

The state is one flat struct: numbers, `bool` and arrays of a fixed size. That way the page can keep it in memory, and a test can make any state it wants. Things that come in numbers, such as enemies, go in slices that the page also keeps: see [`storm`](../examples/games/storm/web.blood).

In the folder `hello`, run `blood pkg lock` once to download the engine, and then `blood test`.

## The page

`hello/web.blood`

```blood
/// Functions called by the page.
namespace hello.web

@export("hello_reset")
pub fn reset(mut s: hello.State) { s = hello.fresh() }

@export("hello_step")
pub fn step(mut s: hello.State, dir: i32) { hello.step(mut s, dir) }

@export("hello_draw")
pub fn draw(s: hello.State, mut px: [u32]) { hello.draw(s, mut px) }
```

JavaScript passes a struct as its address, and a slice as its address and its length.

`hello/index.html`

```html
<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<title>Hello</title>
<canvas width="320" height="240" style="width: 640px; image-rendering: pixelated"></canvas>
<script type="module">
  const W = 320, H = 240, STATE = 12, STEP = 1000 / 60;
  const bytes = await (await fetch("hello.wasm")).arrayBuffer();
  const { instance: { exports: e } } = await WebAssembly.instantiate(bytes, {});
  e.__wasm_call_ctors?.();

  // Ask for the memory once: the state, which takes 4 bytes for each of its 3 fields, and the pixels.
  const state = e.blood_alloc(STATE, 16) >>> 0;
  const px = e.blood_alloc(W * H * 4, 16) >>> 0;
  e.hello_reset(state);

  const keys = {};
  addEventListener("keydown", (k) => { keys[k.key] = 1; });
  addEventListener("keyup", (k) => { keys[k.key] = 0; });

  const screen = document.querySelector("canvas").getContext("2d");
  let last = performance.now();
  let behind = 0;
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    // The game advances 60 times per second on any screen. After a long pause it doesn't catch up.
    behind = Math.min(behind + now - last, 100);
    last = now;
    for (; behind >= STEP; behind -= STEP) e.hello_step(state, (keys.ArrowRight ?? 0) - (keys.ArrowLeft ?? 0));
    e.hello_draw(state, px, W * H);
    // Make this view again in each frame: when the memory grows, the old one stops working.
    screen.putImageData(new ImageData(new Uint8ClampedArray(e.memory.buffer, px, W * H * 4), W, H), 0, 0);
  });
</script>
</html>
```

Build it, and open <http://localhost:8000>. It needs a web server because a page opened as a file can't load `hello.wasm`:

```sh
blood build hello.web --target wasm32-unknown-unknown --emit cdylib -o hello.wasm
python3 -m http.server
```

The left and right arrows steer the ball.

## See it without a screen

A test can write a frame as a picture. Redraw UI knows how to make PNG files, and as a dependency of the tests it adds nothing to the game. In `package.blood`:

```blood
    test_deps: [Dep { name: "redraw_ui", source: .Git { url: "https://github.com/DenilsonLab/redraw.git", tag: "v0.6.0", path: "ui" }, caps: [.Fs, .Net, .Env, .Clock, .Stdio], allow_ffi: true }]
    test_caps: [.Fs, .Net, .Env, .Clock, .Stdio]
```

And in `hello.blood`:

```blood
test "a picture to look at" {
    provide { std.sys.Host } {
        let px: Vec<u32> = Vec.filled((W * H).to_u64(), 0u32)
        draw(fresh(), mut px)
        std.sys.Fs.write("frame.png", redraw_ui.write_png(redraw_ui.Picture { w: 320, h: 240, pixels: move px }))?
    }
}
```

Run `blood pkg lock` again, then `blood test`, and open `frame.png`. Both addresses must be written the same, also in capitals, or Blood answers `conflicting dependency sources`.

## Mistakes and their messages

| Message | Cause |
|---|---|
| `external dependency 'redraw' … needs blood pkg lock` | The package changed. Run `blood pkg lock` |
| `takes argument 1 by 'mut', but this argument is 'view'` | Write `mut` also in the call: `redraw.clear(mut px, …)` |
| ``expected `i64`, found `f32` `` | Blood doesn't convert numbers on its own. Coordinates are `i64`: write `s.x.to_i64()` |
| `bounds_check in redraw:redraw.span` | `px` has fewer than `w * h` pixels |
| `parameter 1 does not cross to C` | The state needs `@repr(C) @derive(Copy)`, and no `str`, `Vec` or `Option` inside. Only `blood build` tells: `blood test` passes |
| ``must declare the `ffi` it writes`` | The exported name isn't in `ffi` of `package.blood` |
| `Cannot convert 1 to a BigInt`, in the browser | An exported function takes an `i64`. Take `i32`, `u32` or `f32` from the page |

## What next

- [`bricks`](../examples/games/bricks/bricks.blood) is a small, complete game with this same structure, and [`storm`](../examples/games/storm/storm.blood) a larger one, with sprites, light and threads.
- [Learn Blood with this code](../docs/LEARNING.md) has an order to read it in, and exercises.
