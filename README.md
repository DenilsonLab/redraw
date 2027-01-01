# Redraw

**English** · [Español](README.es.md)

Draw on the processor, with no GPU and no other libraries. Redraw is one small, fast 2D engine written from scratch in [Blood](https://blood-lang.org), and two ways to build with it: **desktop programs** in Blood, and **games and drawings on the web** in JavaScript.

| Desktop | Web |
|---|---|
| ![A stock manager with a side bar, a search box and a table](docs/ui-inventory.png) | ![Redraw Storm: a ship surrounded by hundreds of enemies and thousands of glowing sparks](docs/storm.png) |

## Choose where to start

| You want to make | Language | Use |
|---|---|---|
| A desktop program with windows, buttons, forms and tables, for Linux and Windows | Blood, HTML and CSS | [**Redraw UI**](ui/README.md) |
| A 2D game or drawing for a web page or Node | JavaScript or TypeScript | [**redraw2d**](js/README.md) |
| A game or your own drawing, down to the pixel | Blood | [**The engine**](redraw/README.md) |

[**Play the games in your browser**](https://denilsonlab.github.io/redraw/web/), on a computer or a phone.

Or paste this into your coding assistant:

```text
Set up Redraw UI from https://github.com/DenilsonLab/redraw and read its skill.
```

### Guides

| | |
|---|---|
| [Redraw UI: the whole API](ui/GUIDE.md) | Write a desktop program, from the first window to its tests |
| [Components to copy](ui/COMPONENTS.md) | Tabs, menus, notices, switches, a chart and a calendar |
| [redraw2d](js/README.md) | Everything it can do in JavaScript |
| [Your first game in Blood](redraw/GUIDE.md) | From an empty folder to a game in a web page |
| [The skill](skills/redraw/SKILL.md) | For a coding assistant: how to start each of the three, check it without a screen and fix what fails |

## How it fits together

```text
  Desktop programs              Web pages
  examples/desktop              js/examples
         |                          |
    ui/  Redraw UI             js/  redraw2d          examples/games
    HTML, CSS, windows         JavaScript                   |
         |                          |                       |
         +--------------------------+-----------------------+
                                    |
                          redraw/  the engine
                   shapes, images, text, light, threads
```

The engine only writes pixels into memory. What is above it decides where they go: a window, or a canvas of the browser through WebAssembly. A faster circle in the engine is a faster circle in all of them.

The three keep the same promises: no external dependencies, no C code, and speed that you can measure yourself.

## Examples

| Program | Made with | What it shows |
|---|---|---|
| [`counter`](examples/desktop/counter/main.blood) | Redraw UI | The smallest window |
| [`todo`](examples/desktop/todo/main.blood) | Redraw UI | A list saved in a file |
| [`notes`](examples/desktop/notes/main.blood) | Redraw UI | A text editor that opens and saves files |
| [`inventory`](examples/desktop/inventory/main.blood) | Redraw UI | A table with search, forms, settings and a dark theme |
| [`gallery`](examples/desktop/gallery/main.blood) | Redraw UI | Every control and component |
| [Crystal Cave](https://denilsonlab.github.io/redraw/js/examples/cave.html) | redraw2d | Sprite sheets, maps of tiles and see-through water |
| [Fireflies](https://denilsonlab.github.io/redraw/js/examples/fireflies.html) | redraw2d | Darkness and light |
| [Blood Bricks](https://denilsonlab.github.io/redraw/web/bricks.html) | The engine | A small, complete game |
| [Redraw Storm](https://denilsonlab.github.io/redraw/web/storm.html) | The engine | 7,000 moving things, and threads |

Run a desktop one with `blood run inventory.main --release`. The games also open from a download of this repository, in `web/`.

## How fast it is

On a 2.3 GHz Xeon server, with one thread:

| | Time |
|---|---:|
| A frame of Redraw Storm, 640x360 with 7,000 moving things | about 1 ms |
| A change in a window with 1,000 rows of controls | 2.6 ms |
| A 16x16 sprite, called from JavaScript | 150 ns |

At 60 frames per second there are 16.7 ms for each. The engine is [up to 14 times faster](redraw/README.md#measurements) than the obvious code, and draws identical pixels.

## The repository

| Folder | Contents |
|---|---|
| [`redraw/`](redraw/README.md) | The engine. Depends on nothing |
| [`ui/`](ui/README.md) | Redraw UI. Depends only on the engine |
| [`js/`](js/README.md) | redraw2d, with its games in `js/examples`. `js/bridge` is the Blood code it calls |
| `examples/` | `desktop` has programs made with Redraw UI, and `games`, games made with the engine |
| [`skills/`](skills/redraw/SKILL.md) | What a coding assistant reads to use Redraw in your project, also [in Spanish](skills/redraw/SKILL.es.md) |
| `bench/` | `drawing` and `ui` measure the speed. `naive` is the obvious renderer that the engine is compared with |
| `web/` | The page with the games. `build.sh` makes `bricks.html` and `storm.html` |
| `docs/` | Pictures, and [a guide to learn Blood with this code](docs/LEARNING.md) |

To test everything in Blood, run `blood test`. To also build the games and the WebAssembly of the JavaScript package, you need Clang 16 or newer, `wasm-ld`, Python 3 and Node 18:

```sh
sh build.sh
```

Tested with Blood 0.0.29 on Linux x86-64. Blood is in early pre-alpha, so newer versions may need code changes. Each part lists its own limits in its page.

If you work with an AI assistant, [`AGENTS.md`](AGENTS.md) tells it where to look.

## License

[MIT](LICENSE)
