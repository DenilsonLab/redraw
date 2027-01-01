# Components to copy

**English** · [Español](https://github.com/DenilsonLab/redraw/blob/main/ui/COMPONENTS.es.md)

The controls of HTML come ready: see "Elements" in [GUIDE.md](GUIDE.md). For a table with search and a form to add and edit, copy from [`inventory`](https://github.com/DenilsonLab/redraw/blob/main/examples/desktop/inventory/main.blood), a whole program. These are the pieces that people build. Each has three parts:

1. The HTML and its CSS, for the page.
2. Fields for the state, which go in the struct.
3. Lines for the `match e.name` of `on`, and any function they need.

They use the variables of the theme, so they work in light and dark. They also say their part to screen readers: keep their `aria-label`, `aria-pressed` and `role` when you copy them. All of them run in [`examples/desktop/gallery`](https://github.com/DenilsonLab/redraw/blob/main/examples/desktop/gallery/main.blood), and a test checks that this page and that program say the same.

| Controls | Components |
|---|---|
| ![Buttons, fields, choices, sliders and a table](https://raw.githubusercontent.com/DenilsonLab/redraw/main/docs/ui-controls.png) | ![Menu, switches, chart, folds and a calendar](https://raw.githubusercontent.com/DenilsonLab/redraw/main/docs/ui-components.png) |

- [Tabs](#tabs)
- [Menu](#menu)
- [Question before deleting](#question-before-deleting)
- [Notice that goes away](#notice-that-goes-away)
- [Switch](#switch)
- [One of a few](#one-of-a-few)
- [Field with a mistake](#field-with-a-mistake)
- [Card and badges](#card-and-badges)
- [Bar chart](#bar-chart)
- [Folds](#folds)
- [Amount with buttons](#amount-with-buttons)
- [Pages of a list](#pages-of-a-list)
- [Date](#date)

## Tabs

The tab is a field of the state, and each part of the page exists only on its tab.

```html
<style>
  .tabs { display: flex; gap: 4px; padding: 0 16px; border-bottom: 1px solid var(--line); }
  .tab { border-radius: 0; padding: 12px; color: var(--muted); border-bottom: 2px solid transparent; }
  .tab.on { color: var(--text); border-bottom: 2px solid var(--accent); }
</style>
<div class="tabs">
  <button class="plain tab" class:on="tab == 'controls'" aria-pressed="{tab == 'controls'}" onclick="tab(controls)">Controls</button>
  <button class="plain tab" class:on="tab == 'components'" aria-pressed="{tab == 'components'}" onclick="tab(components)">Components</button>
</div>
```

```blood
tab: str = "controls"

"tab" => a.tab = e.arg.clone(),
```

## Menu

A clear layer behind the list closes it with a click anywhere else, or with Escape.

```html
<style>
  .menu { position: relative; }
  .away { position: fixed; inset: 0; z-index: 10; }
  .menu .list { position: absolute; top: 100%; left: 0; z-index: 11; width: 160px; margin-top: 4px; padding: 4px; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 6px 20px var(--shade); }
  .menu .list button { text-align: left; }
</style>
<div class="menu">
  <button onclick="menu">Actions</button>
  <div class="away" if="menu" onclick="menu" shortcut="escape"></div>
  <div class="list" if="menu">
    <button class="plain" onclick="menu_item(copy)">Copy</button>
    <button class="plain" onclick="menu_item(rename)">Rename</button>
    <button class="plain danger" onclick="menu_item(delete)">Delete</button>
  </div>
</div>
```

```blood
menu: bool = false

"menu" => a.menu = !a.menu,
"menu_item" => {
    a.menu = false
    a.say("Chose ${e.arg}")
}
```

## Question before deleting

Escape and a click outside send `onclose`.

```html
<div><button class="danger" onclick="ask">Delete all</button></div>
<dialog if="asking" onclose="cancel">
  <h3>Delete everything?</h3>
  <p>This can't be undone.</p>
  <div class="line">
    <button onclick="cancel" autofocus>Cancel</button>
    <button class="danger" onclick="delete">Delete</button>
  </div>
</dialog>
```

```blood
asking: bool = false

"ask" => a.asking = true,
"cancel" => a.asking = false,
"delete" => {
    a.asking = false
    a.say("Deleted")
}
```

## Notice that goes away

Needs `tick_ms: 500` in `Window`. Call `a.say("Saved")` from any event.

```html
<style>
  .notice { position: fixed; left: 20px; bottom: 20px; z-index: 20; padding: 10px 16px; border-radius: 8px; background: var(--text); color: var(--bg); }
</style>
<div class="notice" role="alert" if="notice">{notice}</div>
```

```blood
notice: str = ""
notice_left: i64 = 0

fn App.say(mut a: App, text: str) {
    a.notice = text.clone()
    // Ticks of 500 ms: three seconds.
    a.notice_left = 6
}

"tick" => if a.notice_left > 0 {
    a.notice_left -= 1
    if a.notice_left == 0 { a.notice = "" }
},
```

## Switch

For a plain check box, `<input type="checkbox" bind="wifi">` is enough and needs no event.

```html
<style>
  .switch { display: flex; align-items: center; gap: 10px; }
  .track { width: 36px; height: 20px; padding: 2px; border: none; border-radius: 10px; background: var(--muted); display: flex; justify-content: flex-start; cursor: pointer; }
  .track.on { background: var(--accent); justify-content: flex-end; }
  .track span { width: 16px; height: 16px; border-radius: 8px; background: #ffffff; }
</style>
<div class="switch">
  <button class="track" class:on="wifi" aria-pressed="{wifi}" aria-label="Wi-Fi" onclick="wifi"><span></span></button>
  <span>Wi-Fi</span>
</div>
```

```blood
wifi: bool = true

"wifi" => a.wifi = !a.wifi,
```

## One of a few

```html
<style>
  .choice { display: flex; padding: 3px; gap: 2px; border-radius: 8px; background: var(--hover); }
  .choice button { flex: 1; padding: 4px 12px; }
  .choice .on { background: var(--surface); box-shadow: 0 1px 3px var(--shade); }
</style>
<div class="choice">
  <button class="plain" class:on="view == 'day'" aria-pressed="{view == 'day'}" onclick="view(day)">Day</button>
  <button class="plain" class:on="view == 'week'" aria-pressed="{view == 'week'}" onclick="view(week)">Week</button>
  <button class="plain" class:on="view == 'year'" aria-pressed="{view == 'year'}" onclick="view(year)">Year</button>
</div>
```

```blood
view: str = "week"

"view" => a.view = e.arg.clone(),
```

## Field with a mistake

The text of the mistake is the condition: empty means there is none.

```html
<style>
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field input { width: 100%; }
  .field .wrong { border-color: var(--danger); }
  .field small { color: var(--danger); }
</style>
<form class="field" onsubmit="send">
  <label for="mail">Mail</label>
  <input id="mail" bind="mail" class:wrong="mail_error">
  <small role="alert" if="mail_error">{mail_error}</small>
  <button type="submit">Send</button>
</form>
```

```blood
mail: str = "ana@example"
mail_error: str = ""

"send" => {
    a.mail_error = if a.mail.contains("@") && a.mail.contains(".") { "" } else { "Write a full address, like ana@example.com." }
    if a.mail_error == "" { a.say("Sent") }
}
```

## Card and badges

The colors with two more digits at the end are partly clear, so they work on both themes.

```html
<style>
  .card { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px; }
  .badge { padding: 2px 8px; border-radius: 10px; font-size: 12px; background: var(--hover); color: var(--muted); }
  .badge.good { background: #16a34a26; color: #16a34a; }
  .badge.bad { background: #dc262626; color: var(--danger); }
</style>
<div class="card">
  <h3>Order 1024</h3>
  <div class="line"><span class="badge good">Paid</span><span class="badge bad">Late</span><span class="badge">2 items</span></div>
</div>
```

```blood
// No state.

// No events.
```

## Bar chart

The page has no arithmetic: work out `size`, from 0 to 100, in Blood.

```html
<style>
  .chart { display: grid; grid-template-columns: 60px 1fr 30px; gap: 10px; align-items: center; }
  .bar { height: 10px; border-radius: 5px; background: var(--accent); }
</style>
<div class="chart" each="p in parts">
  <span>{p.name}</span><div><div class="bar" style="width: {p.size}%"></div></div><small>{p.value}</small>
</div>
```

```blood
parts: Vec<Part> = []

struct Part { name: str, value: i64, size: i64 }
```

## Folds

```html
<style>
  .fold { border-bottom: 1px solid var(--line); }
  .fold button { display: flex; width: 100%; justify-content: space-between; padding: 8px 0; }
  .fold p { margin: 0 0 10px; color: var(--muted); }
</style>
<div class="fold" each="q in questions" key="q.id">
  <button class="plain" aria-pressed="{q.open}" aria-label="{q.title}" onclick="fold({q.id})"><span>{q.title}</span><span if="q.open">-</span><span if="!q.open">+</span></button>
  <p if="q.open">{q.text}</p>
</div>
```

```blood
questions: Vec<Question> = []

"fold" => for q in mut a.questions { if q.id == e.int() { q.open = !q.open } },
```

## Amount with buttons

```html
<style>
  .line { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
</style>
<div class="line">
  <button onclick="add(-1)" aria-label="One less" disabled="{count == 0}">-</button><b>{count}</b><button onclick="add(1)" aria-label="One more">+</button>
</div>
```

```blood
count: i64 = 1

"add" => a.count += e.int(),
```

## Pages of a list

Show in each page only its part of the list, taken in Blood.

```html
<style>
  .pages { display: flex; gap: 8px; align-items: center; }
</style>
<div class="pages">
  <button onclick="page(-1)" disabled="{page == 1}">Back</button>
  <span>{page} of {pages}</span>
  <button onclick="page(1)" disabled="{page == pages}">Next</button>
</div>
```

```blood
page: i64 = 2
pages: i64 = 5

"page" => a.page += e.int(),
```

## Date

`blanks` are the empty places before the first day. Call `a.calendar()` once at the start.

```html
<style>
  .away { position: fixed; inset: 0; z-index: 10; }
  .date { position: relative; }
  .month { position: absolute; top: 100%; left: 0; z-index: 11; width: 252px; margin-top: 4px; padding: 10px; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 6px 20px var(--shade); }
  .month header { display: flex; align-items: center; }
  .month header b { flex: 1; text-align: center; }
  .grid { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; }
  .grid small { color: var(--muted); }
  .grid button { padding: 5px 0; }
  .grid .on { background: var(--accent); color: var(--on-accent); }
</style>
<div class="date">
  <button onclick="pick">{date}</button>
  <div class="away" if="picking" onclick="pick" shortcut="escape"></div>
  <div class="month" if="picking">
    <header>
      <button class="plain" aria-label="Month before" onclick="month(-1)">&lt;</button><b>{month_name} {year}</b><button class="plain" aria-label="Next month" onclick="month(1)">&gt;</button>
    </header>
    <div class="grid">
      <small>Mo</small><small>Tu</small><small>We</small><small>Th</small><small>Fr</small><small>Sa</small><small>Su</small>
      <span each="b in blanks"></span>
      <button class="plain" each="d in days" class:on="d.on" aria-pressed="{d.on}" onclick="day({d.n})">{d.n}</button>
    </div>
  </div>
</div>
```

```blood
date: str = ""
picking: bool = false
year: i64 = 2026
month: i64 = 3
day: i64 = 14
month_name: str = ""
blanks: Vec<i64> = []
days: Vec<Day> = []

struct Day { n: i64, on: bool }

const MONTHS: [str; 12] = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

fn month_days(year: i64, month: i64) -> i64 {
    match month {
        2 => if year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) { 29 } else { 28 },
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    }
}

/// The day of the week of the first of a month: 0 is Monday.
fn first_weekday(year: i64, month: i64) -> i64 {
    let days = (year - 1) * 365 + (year - 1) / 4 - (year - 1) / 100 + (year - 1) / 400
    for m in 1..month { days += month_days(year, m) }
    days % 7
}

fn App.calendar(mut a: App) {
    a.month_name = MONTHS[(a.month - 1).to_u64()].clone()
    a.day = std.num.min(a.day, month_days(a.year, a.month))
    a.date = "${a.day} ${a.month_name} ${a.year}"
    a.blanks = [i for i in 0..first_weekday(a.year, a.month)]
    a.days = [Day { n, on: n == a.day } for n in 1..month_days(a.year, a.month) + 1]
}

"pick" => a.picking = !a.picking,
"month" => {
    let month = a.year * 12 + a.month - 1 + e.int()
    a.year = month / 12
    a.month = month % 12 + 1
    a.calendar()
}
"day" => {
    a.day = e.int()
    a.picking = false
    a.calendar()
}
```
