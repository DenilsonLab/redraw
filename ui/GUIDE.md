# Redraw UI: the whole API

**English** · [Español](https://github.com/DenilsonLab/redraw/blob/main/ui/GUIDE.es.md)

Everything needed to write a program, in one page. Tabs, menus, notices, switches, charts and a calendar are in [COMPONENTS.md](COMPONENTS.md), ready to copy. It is meant to be read by people and pasted into the context of an AI assistant.

Redraw UI opens desktop windows from Blood. HTML gives the structure, CSS the look, and a Blood struct the state. There is no JavaScript: elements send named events to one Blood function.

## A complete program

`hello/package.blood`

```blood
Package {
    name: "hello"
    version: "0.1.0"
    entry: "hello.main"
    deps: [Dep {
        name: "redraw_ui"
        source: .Git { url: "https://github.com/DenilsonLab/redraw.git", tag: "v0.6.0", path: "ui" }
        caps: [.Fs, .Net, .Env, .Clock, .Stdio]
        allow_ffi: true
    }]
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
  <button class="plain" aria-label="Remove {i.text}" onclick="remove({i.id})">Remove</button>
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

In the folder `hello`, run `blood pkg lock` once to download Redraw UI. Then `blood run hello.main` opens the program and `blood test` tests it. More programs are in [`examples/desktop`](https://github.com/DenilsonLab/redraw/tree/main/examples/desktop). One inside that repository leaves `source` out and is listed in `workspace.blood`.

## How it works

1. The page shows the state. Never change the page: change the state in `on`, and the page follows.
2. The state is a struct with `@derive(std.Json)`, and so is every struct inside it.
3. `on` gets each event in order. When it returns, the page is updated and only what changed is drawn.
4. The page has no arithmetic or functions. Work out what it shows in Blood and keep it in fields, usually in one `refresh` function at the end of `on`.
5. `on` can use services, such as `needs { std.sys.Fs }`. While it runs the window doesn't answer, so keep it short.

### Saving to a file

Keep `on` free of files, and wrap it for the window. Save only what has to last, not the open dialogs or notices. This works with the program above:

```blood
/// What is kept between runs.
@derive(std.Json)
struct Saved { items: Vec<Item>, next: i64 }

/// In the folder of the person, since a program can start in any folder.
fn data_file() -> str needs { std.sys.Env } { "${std.sys.Env.var("APPDATA") ?? std.sys.Env.var("HOME") ?? "."}/hello.json" }

fn load() -> App needs { std.sys.Fs, std.sys.Env } {
    let a = App {}
    let text: Option<str> = try std.sys.Fs.read_text(data_file())
    let .Some(found) = text else { return a }
    let saved: Option<Saved> = try std.json.decode<Saved>(found)
    match saved {
        .Some(s) => { a.items = s.items.clone(); a.next = s.next }
        // Keep apart a file that can't be read, or the next save would replace it.
        .None => { let _ = try std.sys.Fs.write("${data_file()}.damaged", std.bytes.of_str(found)) }
    }
    a
}

fn on_and_save(mut a: App, move e: redraw_ui.Event, mut c: redraw_ui.Ctl) needs { std.sys.Fs, std.sys.Env } {
    let tick = e.name == "tick"
    on(mut a, move e, mut c)
    if tick { return }
    let wrote = try { std.sys.Fs.write(data_file(), std.bytes.of_str(std.json.encode(Saved { items: a.items.clone(), next: a.next })))?; true } catch { _ => false }
    if !wrote { c.title("Hello (can't save)") }
}
```

In `main`: `redraw_ui.run(window, PAGE, load(), on_and_save)`. Test it with files in memory:

```blood
test "the items are there the next time" {
    provide { std.sys.MemFs, std.sys.Env.Test } {
        let t = redraw_ui.Tester.new(PAGE, load())
        t.type_in("input", "Bread", on_and_save)
        t.press("enter", on_and_save)
        assert load().items[0].text == "Bread"
    }
}
```

### Letting the person choose a file

`c.open_file` and `c.save_file` show the window to choose a file. They only ask: when the person chooses, the event you named arrives, and there the program reads or writes. If they cancel, nothing arrives.

```blood
"open" => c.open_file("opened", "txt md"),                // which endings to show; "" is every file
"save" => c.save_file("save_to", "notes.txt", "txt md"),  // it asks before replacing a file
"opened" => {                                             // e.value is the path; e.arg, the name of the file
    let text: Option<str> = try std.sys.Fs.read_text(e.value)
    match text { .Some(t) => a.text = move t, .None => a.error = "Can't read ${e.arg}." }
}
"save_to" => { let _ = try std.sys.Fs.write(e.value, std.bytes.of_str(a.text)) }
"closing" => if a.changed { c.stay(); a.asking = true },  // keep the window open to ask about unsaved changes
```

These lines go in the `match` of `on`, which then `needs { std.sys.Fs }`. `examples/desktop/notes` is a whole editor made this way.

## Blood API

| | |
|---|---|
| `run(window, html, state, on) -> u8` | Opens the window and runs until it closes. Returns the exit code for `main` |
| `Window { title, w, h, css, tick_ms }` | Sizes in CSS pixels. `css` is extra CSS. `tick_ms: 500` sends "tick" twice a second; 0, never |
| `Event { name, arg, value }` | `name(arg)` from the attribute; `value` is what the control holds |
| `e.int()` | `arg` as an `i64`, or 0 |
| `c.quit()` | Closes the window |
| `c.title("…")` | Changes the title |
| `c.focus("id")` | Moves the focus to the element with that `id`, after the page is updated: it can be one that has just appeared |
| `c.copy_text("…")` | Fills the clipboard |
| `c.open_file("event", "png jpg")` | Lets the person choose a file. Then `event` arrives with its path in `value` and its name in `arg` |
| `c.save_file("event", "name.png", "png")` | The same, to choose where to save. The program writes the file |
| `c.stay()` | In the event "closing", keeps the window open |
| `snapshot(html, state, window, scale)` | A PNG file of the page as `Vec<u8>`. `scale` is an `f32`, such as `1.0`. The way to see a dialog, or any other state |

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

Conditions: `done`, `!done`, `n > 0`, `tab == 'home'`, `a == b`, joined with only `&&` or only `||`. No parentheses. Empty texts and lists, 0, `false` and null are false. Attributes that are on or off take a condition in braces: `disabled="{n == 0}"`. They are `checked selected disabled hidden open readonly autofocus aria-pressed`.

A condition compares fields of the state: `if="false"` looks for a field called `false`.

The page is a raw string, `r#"…"#`, so `"#` inside it ends it: leave `href="#"` out of links. `$` is a plain character there.

A size that depends on the state goes in `style`: `<div style="width: {part.percent}%"></div>`. A list of plain texts works too: `<option each="c in categories">{c}</option>`, with `categories: Vec<str>`.

Inside `each`, `bind` works on the item: `<input bind="x.text">`.

## Events

| Attribute | When |
|---|---|
| `onclick` | Click, or Enter and Space with the focus |
| `oninput` | On every change of a control |
| `onchange` | When a change is finished: Enter, leaving the field, choosing an option |
| `onsubmit` | On a `<form>`: its button, or Enter in a field |
| `onclose` | On a `<dialog>`: Escape, or a click outside |

- `onclick="name"` or `onclick="name({x.id})"`. One argument at most. A plain word is text: `onclick="tab(home)"` arrives with `e.arg == "home"`.
- Only the innermost `onclick` runs. Events don't bubble.
- `<button type="button">` in a form doesn't submit it.
- `shortcut="ctrl+s"` clicks the element with those keys, or focuses it if it is a text field. It works while the element is in the page, and a dialog blocks those outside it. Also `alt`, `shift`, `f1` to `f12`, `delete`, `escape`.

## Elements

- Structure: `div span p h1`–`h6 section article header footer main nav aside ul ol li table thead tbody tfoot tr th td pre hr br`
- Text: `a b strong i em u s small code kbd`
- Controls: `button input textarea select option label form fieldset legend progress dialog img`
- `input` types: `text password number email search tel url checkbox radio range button`

Notes:

- `bind` on a check box needs a `bool`. On a number or range, a number. On radios and `<select>`, the field takes the `value` chosen.
- A number field keeps what is being typed, such as `1.`; the state changes only when it is a number of the right type. So an empty one keeps the last number: to know that it is empty, bind a text and turn it into a number in Blood.
- `<label for="id">`, or a label around the control.
- `<dialog if="asking" onclose="cancel">` is a modal window inside the page: it exists while the condition holds. The focus stays inside, and starts in its first control or in the one with `autofocus`. On closing, it returns to what had it before.
- `<progress value="{done}" max="100">`.
- `<img src="logo.png" alt="Logo">` reads PNG files, relative to where the program runs.
- `title="…"` is a tooltip. `tabindex="0"` lets any element take the focus.
- Every tag must be closed, except `br hr img input`.

### Screen readers

Programs work with the screen readers of Linux (Orca) and Windows (Narrator, NVDA) with nothing to do, because HTML says what each thing is: use `<button>` and not a `<div>` with `onclick`, `<h1>` to `<h6>` for titles, `<table>` for tables and `<label>` for each field. Three attributes say what HTML can't:

| Write | To |
|---|---|
| `aria-label="Close"` | Name an element with no text, or with a sign such as × or an icon. In a list, say of what: `aria-label="Delete {i.text}"`. Without it, `placeholder` names a field and `title` a button |
| `aria-pressed="{tab == 'home'}"` | Say whether a button is on, for tabs and switches |
| `role="alert"` | Read a text aloud when it appears or changes: a notice, or a mistake in a field |

`t.spoken()` gives in a test what is read, one element in each line, such as `button "Save"`.

## CSS

Selectors: `tag .class #id [attr] [attr="x"] *`, descendants, `>`, lists with commas, and `:hover :active :focus :disabled :checked :root :first-child :last-child :nth-child()`. Also `@media (min-width: 600px)` and `max-width`, `--variables` with `var()`, and `!important`.

Units: `px % em rem vw vh`. 1 `rem` is 14 px, the normal size of the text. Every box is `border-box`.

Properties and their values. *Length* is a number with a unit; *color* is `#3b82f6`, `#3b82f680`, `rgb(59 130 246 / 50%)`, `rgba(59, 130, 246, 0.5)`, `transparent`, `currentcolor`, or a common name such as `white`, `gray` or `tomato`. No `hsl()`.

| Property | Values |
|---|---|
| `display` | `block inline inline-block flex grid table none` |
| `width height min-width max-width min-height max-height` | Length, `auto` |
| `margin padding inset`, each also with `-top -right -bottom -left` except `inset` | 1 to 4 lengths. Also an automatic margin: `margin: 0 auto` centers. |
| `border`, `border-top`… | `1px solid #ccc`, `none`. Only `solid`. Also `border-width border-style border-color` |
| `border-radius` | 1 to 4 lengths |
| `outline`, `outline-offset` | `2px solid red`, `none`; `2px` |
| `box-shadow` | `0 2px 8px rgba(0,0,0,0.2)`, `none`. Only one, and outside |
| `overflow overflow-x overflow-y` | `visible hidden auto scroll` |
| `opacity` | 0 to 1 |
| `visibility` | `visible hidden` |
| `flex` | `1`, `none`, `1 0 200px`. Also `flex-grow flex-shrink flex-basis` |
| `flex-direction`, `flex-wrap` | `row column`; `nowrap wrap` |
| `justify-content` | `flex-start center flex-end space-between space-around space-evenly` |
| `align-items align-self` | `stretch flex-start center flex-end baseline` |
| `gap row-gap column-gap` | Length |
| `grid-template-columns` | `200px 1fr auto`, `repeat(3, 1fr)` |
| `grid-column` | `span 2`, `1 / -1` for the whole row |
| `position` | `static relative absolute fixed sticky` |
| `top right bottom left`, `z-index` | Length; a whole number |
| `color background accent-color` | Color |
| `font-family` | A list of names, `sans-serif serif monospace` |
| `font-size letter-spacing` | Length |
| `font-weight`, `font-style` | `normal bold`, or 100 to 900, bold from 600; `normal italic` |
| `line-height` | A number, or a length |
| `text-align` | `left center right` |
| `text-decoration`, `text-transform` | `none underline line-through`; `none uppercase` |
| `white-space`, `text-overflow` | `normal nowrap pre pre-wrap`; `clip ellipsis` |
| `cursor` | `default pointer text move ew-resize ns-resize wait not-allowed` |
| `list-style` | `disc none`. Also numbers, which come with `ol` |

A sticky element stays in view while what contains it scrolls. To keep the header of a long table, put the table in a box with `overflow: auto` and a height, and write `th { position: sticky; top: 0; background: var(--surface) }`. It needs a background, or the rows show through.

Not supported: `calc()`, gradients, background images, `float`, `transform`, transitions and animations.

Attributes: `id class style title hidden tabindex`, `for name value type placeholder maxlength readonly disabled checked selected autofocus min max step rows cols`, `src alt width height`, `colspan`, `open`, `aria-label aria-pressed role`, and those of Template and Events. `title` shows a tip.

### The default look

Pages look good with no CSS. These classes exist: `button.primary`, `button.danger`, `button.plain`, and `.dark` on any element for the dark theme. For the whole window, with a `dark: bool` in the state, write the page inside `<body class:dark="dark">…</body>`. Without that, the `body` tag isn't needed.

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
| `t.click("#save", on)` | Clicks. Scrolls to the element if needed. Fails if it is hidden, covered or disabled |
| `t.type_in("#name", "Ana", on)` | Replaces the text of a field |
| `t.choose("#size", "Large", on)` | Chooses an option of a `<select>`, by its text or its value |
| `t.press("ctrl+s", on)` | Presses keys: `enter tab escape space up f5`… |
| `t.send("tick", on)`, `t.send("edit(3)", on)` | Sends an event by name |
| `t.scroll(x, y, dy)` | Turns the wheel over a place of the page |
| `t.picture()` | A PNG file of the page as it is now, also with an open dialog or a scrolled list, as `Vec<u8>` |
| `t.pick_file("/a/b.txt", on)` | Answers `c.open_file` or `c.save_file` as if a person chose that path. Inside `provide { std.sys.MemFs }` the program reads and writes in memory. `t.asks_file()` tells if the program is asking |
| `t.text("h1")`, `t.value("#name")` | What an element shows, or what a control holds |
| `t.spoken()` | What a screen reader tells of the page |
| `t.count(".row")`, `t.is_visible("dialog")` | How many match, and whether it can be seen |
| `t.state`, `t.ctl` | The state, and what was asked of the window |

The same program runs on Linux and on Windows. `allow_ffi: true` in the package and `redraw_ui.Desktop` in `main` are always needed: on Windows they let the library call the system, on Linux they do nothing. On Windows, page mistakes go to the console, or to a message box if there is none. For a program with its own icon there, add `windows: Windows { icon: "app.ico" }` to its package.

To see a dialog or any other state, write a picture from a test, inside `provide { std.sys.Host }`: `std.sys.Fs.write("dialog.png", t.picture())?`. To see only the first page, run the program with `REDRAW_UI_SHOT=page.png`: it writes a picture and exits. `REDRAW_UI_SCALE=2` doubles the size. `REDRAW_UI_SPEAK=0` turns screen readers off, and `1` is as if one was always running, on Windows.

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
