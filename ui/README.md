# Redraw UI

**English** · [Español](README.es.md)

Redraw UI is the desktop part of [Redraw](../README.md). Desktop windows for [Blood](https://blood-lang.org), described with HTML and CSS. No browser, no JavaScript and no other libraries: the HTML and CSS readers, the layout, the fonts, the drawing and the connection to the screen are all Blood code in this folder and in [`redraw`](../redraw/README.md).

![A stock manager with a side bar, figures, a search box and a table](../docs/ui-demo.gif)

It works on Linux, on X11 and on Wayland desktops through XWayland, and on Windows 10 (1703) or later. The same program runs on both without changes. The Windows version has been tested in detail with Wine, and its demos also open and work on a real Windows.

## A window with a button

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
    provide { std.sys.Host, redraw_ui.Desktop } { redraw_ui.run(redraw_ui.Window { title: "Counter" }, PAGE, App {}, on) }
}
```

The struct is the state, the page shows it, and `on` changes it. There is nothing else to learn: no widgets to create, connect or refresh.

## Install

In the folder of your package:

```sh
blood pkg add github:denilsonlab/redraw@v0.6.0 --path ui --name redraw_ui --allow-ffi --caps Fs,Net,Env,Clock,Stdio
```

There is nothing to copy: Blood downloads it, with the engine, and `package.lock` keeps the exact version. [GUIDE.md](GUIDE.md) starts with a complete program.

## Documentation

**[GUIDE.md](GUIDE.md)** is the whole API in one page: template, events, elements, CSS, tests and common mistakes.

**[COMPONENTS.md](COMPONENTS.md)** has pieces ready to copy: tabs, menu, notice, switch, chart, folds, calendar and more.

![Menu, switches, a field with a mistake, a chart, folds and a calendar](../docs/ui-components.png)

### With an AI assistant

Paste this into your assistant, and then say what program you want:

```text
Set up Redraw UI from https://github.com/DenilsonLab/redraw and read its skill.
```

The [skill](../skills/redraw/SKILL.md) has the steps, the guide and the components. To keep it installed, use `npx skills add DenilsonLab/redraw`, or in Claude Code `/plugin install redraw --marketplace DenilsonLab/redraw`. With any other, give it `GUIDE.md` and `COMPONENTS.md`. These help it work without a screen:

- Mistakes come with line, column and what to write instead: `12:6: Unknown attribute "onclik" in <button>. Did you mean "onclick"?`
- `Tester` clicks and types in tests, with no window.
- `REDRAW_UI_SHOT=page.png` writes a picture of the page and exits.

## What it has

- HTML with conditions, lists and two-way fields. Text from the state is always text, never HTML.
- CSS with flex, grid, tables, variables, `:hover`, `@media`, shadows, round corners and scrolling.
- Text fields with selection, undo, clipboard and accents. Check boxes, radios, lists, sliders, number fields and text areas.
- Screen readers: Orca on Linux, Narrator and NVDA on Windows, with nothing to write in most pages.
- Dialogs, tooltips, keyboard shortcuts, and Tab to reach everything.
- A default look, light and dark, that needs no CSS.
- The fonts of the system, with smooth edges, and sharp drawing on high-density screens.

## Demos

| | |
|---|---|
| [`counter`](../examples/desktop/counter/main.blood) | The smallest program |
| [`todo`](../examples/desktop/todo/main.blood) | A to-do list saved in a file |
| [`notes`](../examples/desktop/notes/main.blood) | A text editor that opens and saves files, and asks before losing changes |
| [`inventory`](../examples/desktop/inventory/main.blood) | A table with search, a form with checks, settings and a dark theme |
| [`gallery`](../examples/desktop/gallery/main.blood) | Every control and component, in light and dark |
| [`speed`](../bench/ui/main.blood) | The measurements below |

```bash
blood run inventory.main --release
```

![The same program with the dark theme and a list open](../docs/ui-dark.png)

## Speed

A list of 1000 rows, each with a check box, a text and a button, in a window of 1280 x 800:

| | Time |
|---|---:|
| First picture | 4.9 ms |
| Change of the state | 2.6 ms |
| Pointer over another row | 1.9 ms |
| Scroll | 2.4 ms |

Intel(R) Xeon(R) Processor, one thread, Blood 0.0.26, with the pixel font. Repeat it with `blood run speed.main --release`. These times don't include sending the picture to the screen.

At 60 frames per second there are 16.7 ms for each. Only the areas that change are drawn and sent. With nothing to do, the program sleeps and uses no processor. The `todo` demo is a single file of 1.5 MB on Linux and 1.3 MB on Windows, and used 8 MB of memory when open.

## How it is made

Each file does one thing, and only the last ones know about windows:

| File | What it does |
|---|---|
| `data.blood` | Reads the state, as JSON |
| `html.blood`, `css.blood` | Read the page and its styles, and find mistakes |
| `dom.blood`, `style.blood` | Join page and state into nodes, and give each its look |
| `font.blood` | Reads TrueType fonts and draws letters |
| `layout.blood` | Decides where everything goes |
| `paint.blood`, `canvas.blood` | Make a list of what to draw, compare it with the last one and draw the difference |
| `page.blood`, `edit.blood` | Pointer, keyboard, focus and text fields |
| `access.blood` | Tells the page to people who don't see it: elements, names and states |
| `picker.blood` | The page to choose a file on Linux. Windows has its own window for that |
| `testing.blood` | `Tester` and pictures of a page |
| `app.blood` | The loop of the program |
| `window.blood` | What a window tells the page, the same for every system |
| `x11.blood`, `keys.blood` | The window on Linux |
| `speak.blood`, `bus.blood` | Screen readers on Linux, through a socket |
| `win.blood` | The window on Windows |
| `win_speak.blood` | Screen readers on Windows |

A new system only needs a file like `win.blood`.

On Linux the program speaks with the display through a socket and calls no foreign function. On Windows the only way to a window is to call the system, so `win.blood` calls `user32`, `gdi32`, `comdlg32`, `kernel32`, `oleaut32` and `uiautomationcore`, which every Windows has. That is why programs write `allow_ffi: true` and provide `redraw_ui.Desktop`. There is no C code.

### Or Blood's own `ui`?

Blood has an official `ui` package, and they suit different programs:

| | Redraw UI | Blood's `ui` |
|---|---|---|
| You write | HTML and CSS | Blood code that describes each frame |
| Draws with | The processor | The GPU |
| Linux | Nothing to install | Needs a Vulkan driver, `wgpu-native` and other packages |
| Windows | Yes | Experimental |
| macOS, phones, browsers | No | Yes |
| Animation, and typing Chinese, Japanese or Korean | No | Yes, depending on the system |
| Screen readers | Linux and Windows | Not on Linux |

As of Blood 0.0.29. Use the official one for macOS, phones or animation, and this one for tools with forms and tables that open on any Linux desktop or Windows.

## Limitations

- No macOS window yet.
- On Windows, the page and its `tick` events stop while someone drags the window by its title. They go on when changing its size. When Windows itself shuts down, the program may end without its `closing` event.
- One window for each program. Dialogs are inside it. There is no system menu. Choosing a file picks one at a time, and there is no way to choose a folder.
- No JavaScript. This isn't a browser and it can't open web sites.
- No animations, gradients, `transform` or `calc()`. The guide has the list of what CSS works.
- Fonts must be TrueType (`.ttf`). Emoji have no color.
- On Windows, screen readers read titles and tables as plain text, without their level or their rows. On Linux they get all of it. Tested with Orca on Linux and, on Windows, only with Wine and no reader.
- No right-to-left text, and no input methods for Chinese, Japanese or Korean.
- Pictures are PNG only.
- `overflow: hidden` cuts what is inside with square corners, and `opacity` applies to each element inside separately.
- All rows of a list are laid out, visible or not. Beyond some thousands, show them in pages.
- Remote displays (`ssh -X`) are not supported.
