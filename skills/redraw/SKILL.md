---
name: redraw
description: Write desktop programs with windows, buttons, forms and tables in the Blood language, described with HTML and CSS, using Redraw UI. Also 2D games and pixel-art drawings in JavaScript, TypeScript or Blood with the Redraw engine. Use when a task mentions Redraw, redraw_ui or redraw2d, or asks for a window, a GUI or a desktop app in Blood, or for a 2D game or drawing in Blood.
---

# Redraw

One 2D engine that draws on the processor, and two libraries on top. This page is for version 0.6.0. [En español](https://github.com/DenilsonLab/redraw/blob/main/skills/redraw/SKILL.es.md).

| The task | Use | The whole API |
|---|---|---|
| A program with windows, for Linux and Windows | [Redraw UI](#a-desktop-program), in Blood | [references/GUIDE.md](references/GUIDE.md), or [online](https://raw.githubusercontent.com/DenilsonLab/redraw/main/ui/GUIDE.md) |
| A game or drawing in a web page or Node | [redraw2d](#a-game-in-javascript), in JavaScript | [js/README.md](https://raw.githubusercontent.com/DenilsonLab/redraw/main/js/README.md) |
| A game or drawing in Blood | [The engine](#a-drawing-in-blood) | [redraw/README.md](https://raw.githubusercontent.com/DenilsonLab/redraw/main/redraw/README.md) |

Read the API page of your part whole before you write: if something isn't there, the library doesn't have it.

Blood changes often and is newer than what you learned. Redraw 0.6.0 is tested with Blood 0.0.29. Install it with `curl -fsSL https://blood-lang.org/install.sh | sh`, and read `blood guide` and `blood guide language` before you write. `blood guide std` has the standard library, and `blood pkg add csv` adds one of its packages.

## A desktop program

```sh
blood new counter && cd counter
blood pkg add github:denilsonlab/redraw@v0.6.0 --path ui --name redraw_ui --allow-ffi --caps Fs,Net,Env,Clock,Stdio
```

`main.blood`, whole:

```blood
namespace counter

@derive(std.Json)
struct App { count: i64 = 0 }

const PAGE: str = r#"
<h1>{count}</h1>
<button class="primary" onclick="more">More</button>
"#

fn on(mut a: App, move e: redraw_ui.Event, mut _c: redraw_ui.Ctl) {
    match e.name { "more" => a.count += 1, _ => {} }
}

pub fn main() -> u8 {
    provide { std.sys.Host, redraw_ui.Desktop } { redraw_ui.run(redraw_ui.Window { title: "Counter", w: 320, h: 200 }, PAGE, App {}, on) }
}

test "the button adds one" {
    let t = redraw_ui.Tester.new(PAGE, App {})
    assert t.problems() == ""
    t.click("button", on)
    assert t.text("h1") == "1"
}
```

1. Keep the state in one struct, the page in one constant and the changes in one function `on`. Keep `on` free of files when you can, so that tests call it.
2. Copy instead of inventing: [references/COMPONENTS.md](references/COMPONENTS.md) ([online](https://raw.githubusercontent.com/DenilsonLab/redraw/main/ui/COMPONENTS.md)) has tabs, menus, notices, switches, charts, folds and a calendar. [references/inventory.blood](references/inventory.blood) ([online](https://raw.githubusercontent.com/DenilsonLab/redraw/main/examples/desktop/inventory/main.blood)) is a whole program with a table, search, forms and settings.
3. Write a test for each thing that the person can do, and run `blood test`. Start the first with `assert t.problems() == ""`: it finds every mistake of the page, with its line and what to write instead.
4. Look at it. `REDRAW_UI_SHOT=page.png blood run counter.main` writes a picture with no window, and `t.picture()` one of any state in a test, such as an open dialog. Open the pictures and fix what looks wrong.
5. Read `t.spoken()` once: it is what a person with a screen reader gets. Every control needs a name.

| What fails | Cause |
|---|---|
| ``no impl of `std.Json` `` | Every struct in the state needs `@derive(std.Json)` |
| `a comment starts with //`, at the end of the page | `"#` ends the page: write `onclick` and not `href="#"` |
| ``this call needs `redraw_ui.Desktop` `` | `main` provides `std.sys.Host` and `redraw_ui.Desktop` |
| `There is no display` | No screen here. Use tests and `REDRAW_UI_SHOT` |
| A total or a filter doesn't change | The page has no arithmetic and no functions. Work it out in Blood, in a `refresh` function called at the end of `on` |
| A condition is never true | It compares fields of the state: `if="false"` looks for a field called `false` |
| A list doesn't scroll | It needs `overflow: auto` and a limited height |

Limits: it isn't a browser. No JavaScript, `calc()`, `float`, `transform`, gradients or animations. One window, PNG pictures only, and no macOS.

## A game in JavaScript

It isn't on npm. Put `redraw.js` and `wasm.js` in the project, and `redraw.d.ts` for TypeScript:

```sh
for f in redraw.js wasm.js redraw.d.ts; do curl -fsSO https://raw.githubusercontent.com/DenilsonLab/redraw/v0.6.0/js/$f; done
```

To try it with no files, import `https://denilsonlab.github.io/redraw/js/redraw.js`, always the latest version. `index.html`, whole:

```html
<!DOCTYPE html>
<canvas style="width: 640px; image-rendering: pixelated"></canvas>
<script type="module">
  import { createCanvas, rgb } from "./redraw.js";

  const canvas = await createCanvas(320, 180, { target: document.querySelector("canvas") });
  canvas.clear(rgb(16, 19, 30));
  canvas.circle(160, 90, 20, rgb(249, 200, 70));
  canvas.text("HELLO", 10, 10, rgb(238, 240, 245), 2);
  canvas.show();
</script>
```

- It only draws: no loop, keys or sound. Copy the loop and the keys from [play.js](https://raw.githubusercontent.com/DenilsonLab/redraw/main/js/examples/play.js), and a whole game from [cave.js](https://raw.githubusercontent.com/DenilsonLab/redraw/main/js/examples/cave.js).
- To check it without a screen, keep `step(game)` and `draw(canvas, game)` in their own module. In Node 18 or newer, `createCanvas(320, 180)` works without `target`: draw and compare `canvas.pixels[y * 320 + x]` with `rgb(…)`. Then take a screenshot of the page, from a web server.

| What fails | Cause |
|---|---|
| Nothing is drawn, with no error | A color is a number: `rgb()`, `rgba()` or `hex("#ff0000")`, not `"#ff0000"`. Or `show()` is missing |
| `canvas.pixels` is empty | Creating an image moved the memory. Read `canvas.pixels` again each time |
| `This sprite belongs to another canvas` | Create the image on the canvas that draws it |
| `loadImage` fails in Node | It is for browsers. Pass `{ width, height, data }` to `canvas.image` |
| The page stays blank when opened as a file | Modules need a web server: `python3 -m http.server` |

Limits: no rotation or scaling of images. The text has only capitals, digits and Spanish accents: small letters become capitals, and others `?`. It suits small pixel-art canvases.

## A drawing in Blood

```sh
blood new hello && cd hello
blood pkg add github:denilsonlab/redraw@v0.6.0 --path redraw --name redraw
blood pkg add github:denilsonlab/redraw@v0.6.0 --path ui --name redraw_ui --test --allow-ffi --caps Fs,Net,Env,Clock,Stdio
```

The second one is only for tests: it writes PNG files. `main.blood`, whole:

```blood
namespace hello

pub fn draw(mut px: [u32]) {
    let size = redraw.Size { w: 320, h: 240 }
    redraw.clear(mut px, redraw.rgb(16, 19, 30))
    redraw.circle(mut px, size, 160, 120, 30, redraw.rgb(249, 200, 70))
}

test "the circle is drawn, and a picture to look at" {
    provide { std.sys.Host } {
        let px: Vec<u32> = Vec.filled(320 * 240, 0u32)
        draw(mut px)
        assert px[120 * 320 + 160] == redraw.rgb(249, 200, 70)
        std.sys.Fs.write("frame.png", redraw_ui.write_png(redraw_ui.Picture { w: 320, h: 240, pixels: move px }))?
    }
}
```

Run `blood test` and open `frame.png`. To play it in a web page, follow [the guide](https://raw.githubusercontent.com/DenilsonLab/redraw/main/redraw/GUIDE.md): state, page, keys and the messages of each mistake.

| What fails | Cause |
|---|---|
| `this argument is 'view'` | Write `mut` also in the call: `redraw.clear(mut px, …)` |
| `bounds_check in redraw:redraw.span` | `px` has fewer than `w * h` pixels |
| `does not cross to C`, only in `blood build` | A struct that the page keeps needs `@repr(C) @derive(Copy)` and only numbers inside |
| `conflicting dependency sources` | The addresses of both dependencies must be the same, also in capitals |

Limits: those of JavaScript, and the engine has no window, sound or keys.
