# Redraw UI: the whole API

Everything needed to write a program, in one page. It is meant to be read by people and pasted into the context of an AI assistant.

Redraw UI opens desktop windows from Blood. HTML gives the structure, CSS the look, and a Blood struct the state. There is no JavaScript: elements send named events to one Blood function.

## A complete program

`hello/package.blood`

```blood
Package {
    name: "hello"
    version: "0.1.0"
    entry: "hello.main"
    deps: [Dep { name: "redraw_ui", caps: [.Fs, .Net, .Env, .Clock, .Stdio], allow_ffi: true }]
    caps: [.Fs, .Net, .Env, .Clock, .Stdio]
}
```

`hello/main.blood`

```blood
namespace hello

@derive(std.Json)
struct Item { id: i64, text: str }

@derive(std.Json)
struct App { draft: str = "", items: Vec<Item> = [], next: i64 = 1 }

const PAGE: str = r#"
<style>
  form, .item { display: flex; gap: 8px; align-items: center; }
  form input, .item span { flex: 1; }
</style>
<h1>{items.length} items</h1>
<form onsubmit="add">
  <input bind="draft" placeholder="New item" autofocus>
  <button type="submit" disabled="{draft == ''}">Add</button>
</form>
<div class="item" each="i in items" key="i.id">
  <span>{i.text}</span>
  <button class="plain" onclick="remove({i.id})">Remove</button>
</div>
<p if="!items.length">Nothing yet.</p>
"#

fn on(mut a: App, move e: redraw_ui.Event, mut c: redraw_ui.Ctl) {
    match e.name {
        "add" => {
            a.items.push(Item { id: a.next, text: a.draft.clone() })
            a.next += 1
            a.draft = ""
        }
        "remove" => a.items = [i.clone() for i in a.items if i.id != e.int()],
        "quit" => c.quit(),
        _ => {}
    }
}

pub fn main() -> u8 {
    provide { std.sys.Host, redraw_ui.Desktop } {
        redraw_ui.run(redraw_ui.Window { title: "Hello", w: 420, h: 360 }, PAGE, App {}, on)
    }
}

test "adding and removing" {
    let t = redraw_ui.Tester.new(PAGE, App {})
    assert t.problems() == ""
    t.type_in("input", "Bread", on)
    t.press("enter", on)
    assert t.text("h1") == "1 items"
    t.click(".item button", on)
    assert t.count(".item") == 0
}
```

`workspace.blood` lists the packages: `Workspace { members: ["redraw", "ui", "hello"] }`. Run with `blood run hello.main` and test with `blood test hello`.

## How it works

1. The page shows the state. Never change the page: change the state in `on`, and the page follows.
2. The state is a struct with `@derive(std.Json)`, and so is every struct inside it.
3. `on` gets each event in order. When it returns, the page is updated and only what changed is drawn.
4. The page has no arithmetic or functions. Work out what it shows in Blood and keep it in fields, usually in one `refresh` function at the end of `on`.
5. `on` can use services, such as `needs { std.sys.Fs }`. While it runs the window doesn't answer, so keep it short.

## Blood API

| | |
|---|---|
| `run(window, html, state, on) -> u8` | Opens the window and runs until it closes. Returns the exit code for `main` |
| `Window { title, w, h, css, tick_ms }` | Sizes in CSS pixels. `css` is extra CSS. `tick_ms` sends "tick" every so often |
| `Event { name, arg, value }` | `name(arg)` from the attribute; `value` is what the control holds |
| `e.int()` | `arg` as an `i64`, or 0 |
| `c.quit()` | Closes the window |
| `c.title("…")` | Changes the title |
| `c.focus("id")` | Moves the focus |
| `c.copy_text("…")` | Fills the clipboard |
| `snapshot(html, state, window, scale)` | A PNG file of the page as `Vec<u8>` |

Events that come on their own: `"input"` after a `bind` changes the state (`arg` is its path), `"tick"`, and `"closing"` when the window closes. End `match e.name` with `_ => {}`.

## Template

| Write | To |
|---|---|
| `{path.to.field}` | Show a value, in texts and attributes. `{list.length}` counts. It is always plain text, never HTML |
| `{{` and `}}` | Show braces |
| `if="done"` | Keep the element only while the condition holds |
| `each="x in list"`, `each="x, i in list"` | Repeat the element. `i` starts at 0 |
| `key="x.id"` | Keep the focus and scroll of a row when the list changes. Use it in every `each` with controls |
| `bind="path"` | Tie a control to a field of the state, both ways |
| `class:name="condition"` | Add a class while the condition holds |

Conditions: `done`, `!done`, `n > 0`, `tab == 'home'`, `a == b`, joined with only `&&` or only `||`. No parentheses. Empty texts and lists, 0, `false` and null are false. Attributes that are on or off take a condition in braces: `disabled="{n == 0}"`. They are `checked selected disabled hidden open readonly autofocus`.

Inside `each`, `bind` works on the item: `<input bind="x.text">`.

## Events

| Attribute | When |
|---|---|
| `onclick` | Click, or Enter and Space with the focus |
| `oninput` | On every change of a control |
| `onchange` | When a change is finished: Enter, leaving the field, choosing an option |
| `onsubmit` | On a `<form>`: its button, or Enter in a field |
| `onclose` | On a `<dialog>`: Escape, or a click outside |

- `onclick="name"` or `onclick="name({x.id})"`. One argument at most.
- Only the innermost `onclick` runs. Events don't bubble.
- `<button type="button">` in a form doesn't submit it.
- `shortcut="ctrl+s"` activates the element with those keys. Also `alt`, `shift`, `f1` to `f12`, `delete`, `escape`.

## Elements

- Structure: `div span p h1`–`h6 section article header footer main nav aside ul ol li table thead tbody tfoot tr th td pre hr br`
- Text: `a b strong i em u s small code kbd`
- Controls: `button input textarea select option label form fieldset legend progress dialog img`
- `input` types: `text password number email search tel url checkbox radio range button`

Notes:

- `bind` on a check box needs a `bool`. On a number or range, a number. On radios and `<select>`, the field takes the `value` chosen.
- A number field keeps what is being typed, such as `1.`; the state changes only when it is a number of the right type.
- `<label for="id">`, or a label around the control.
- `<dialog if="asking" onclose="cancel">` is a modal window inside the page: it exists while the condition holds.
- `<progress value="{done}" max="100">`.
- `<img src="logo.png" alt="Logo">` reads PNG files, relative to where the program runs.
- `title="…"` is a tooltip. `tabindex="0"` lets any element take the focus.
- Every tag must be closed, except `br hr img input`.

## CSS

Selectors: `tag .class #id [attr] [attr="x"] *`, descendants, `>`, lists with commas, and `:hover :active :focus :disabled :checked :root :first-child :last-child :nth-child()`. Also `@media (min-width: 600px)` and `max-width`, `--variables` with `var()`, and `!important`.

Units: `px % em rem vw vh`. Every box is `border-box`.

Properties:

- Boxes: `display` (`block inline inline-block flex grid table none`), `width height min-* max-* margin padding border border-radius box-shadow outline overflow opacity visibility`
- Flex: `flex flex-direction flex-wrap justify-content align-items align-self gap`
- Grid: `grid-template-columns` (`200px 1fr auto`, `repeat(3, 1fr)`), `grid-column: span 2`, `gap`
- Position: `position` (`relative absolute fixed`), `top right bottom left inset z-index`
- Text: `color font-family font-size font-weight font-style line-height letter-spacing text-align text-decoration text-transform text-overflow white-space`
- Other: `background` (a color), `accent-color cursor list-style`

Not supported: `calc()`, gradients, background images, `float`, `transform`, transitions and animations.

### The default look

Pages look good with no CSS. These classes exist: `button.primary`, `button.danger`, `button.plain`, and `.dark` on any element for the dark theme.

Change the colors for the whole page with variables, on `:root`:

```css
:root { --accent: #7c3aed; --radius: 4px; }
```

The variables are `--bg --surface --text --muted --line --hover --press --accent --accent-hover --on-accent --danger --radius --field --shade`. Use them in your own CSS, and the dark theme works on its own.

### Layouts to copy

Fill the window, with a list that scrolls:

```html
<style>
  body { height: 100vh; margin: 0; display: flex; flex-direction: column; }
  .list { flex: 1; overflow: auto; }
</style>
<header>Title</header>
<div class="list">Rows</div>
<footer>Buttons</footer>
```

Side bar and contents:

```html
<style>
  body { height: 100vh; margin: 0; display: flex; }
  aside { width: 200px; border-right: 1px solid var(--line); }
  main { flex: 1; min-width: 0; overflow: auto; }
</style>
<aside>Menu</aside>
<main>Contents</main>
```

A form in two columns:

```html
<style>.fields { display: grid; grid-template-columns: 120px 1fr; gap: 10px; align-items: center; }</style>
<div class="fields">
  <label for="name">Name</label><input id="name">
  <label for="mail">Mail</label><input id="mail" type="email">
</div>
```

## Tests

`Tester` runs the page in memory, with no window. Selectors are those of CSS, and the first match counts.

| | |
|---|---|
| `Tester.new(PAGE, state)`, `Tester.sized(PAGE, state, window)` | Opens the page |
| `t.problems()` | The mistakes of the page, or `""`. Start every test with it |
| `t.click("#save", on)` | Clicks. Fails if the element is hidden or covered |
| `t.type_in("#name", "Ana", on)` | Replaces the text of a field |
| `t.press("ctrl+s", on)` | Presses keys: `enter tab escape space up f5`… |
| `t.send("tick", on)` | Sends an event by name |
| `t.text("h1")`, `t.value("#name")` | What an element shows, or what a control holds |
| `t.count(".row")`, `t.is_visible("dialog")` | How many match, and whether it can be seen |
| `t.state`, `t.ctl` | The state, and what was asked of the window |

The same program runs on Linux and on Windows. `allow_ffi: true` in the package and `redraw_ui.Desktop` in `main` are always needed: on Windows they let the library call the system, on Linux they do nothing. On Windows, page mistakes go to the console, or to a message box if there is none. For a program with its own icon there, add `windows: Windows { icon: "app.ico" }` to its package.

To see a page without a screen, run the program with `REDRAW_UI_SHOT=page.png`: it writes a picture and exits. `REDRAW_UI_SCALE=2` doubles the size.

## Mistakes and their messages

If the page has mistakes, `run` writes them with line and column and returns 2:

```text
12:6: Unknown attribute "onclik" in <button>. Did you mean "onclick"?
20:3: Unknown property "colr". Did you mean "color"?
```

Common ones:

- The state doesn't compile: a struct inside it lacks `@derive(std.Json)`.
- A field changes, but what depends on it doesn't: call `refresh` for `"input"` events too.
- A flex child is too wide for its column: give it `min-width: 0`.
- A list doesn't scroll: it needs `overflow: auto` and a limited height, as in the layouts above.
