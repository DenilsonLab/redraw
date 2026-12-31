# For AI assistants

## Writing a desktop program with Redraw UI

1. Read [`ui/GUIDE.md`](ui/GUIDE.md) first, whole. It is one page and has the complete API: template, events, elements, every CSS property and the tests. If something isn't there, the library doesn't have it.
2. For tabs, menus, notices, switches, charts, folds or a calendar, copy from [`ui/COMPONENTS.md`](ui/COMPONENTS.md).
3. Start from a program in `demos/`: `counter` is the smallest, `todo` saves a file, `inventory` has a table with a form.
4. Check your work without a screen:
   - `blood test NAME`, with a test that starts with `assert t.problems() == ""`. That finds every mistake of the page, with its line.
   - `REDRAW_UI_SHOT=page.png blood run NAME.main` writes a picture of the page. Look at it.

## Changing this repository

| Folder | What it is |
|---|---|
| `redraw/` | The renderer. Depends on nothing |
| `ui/` | Redraw UI. Depends only on `redraw`. `ui/README.md` says what each file does |
| `demos/` | Programs made with Redraw UI |
| `bridge/`, `js/`, `web/` | The JavaScript package and its page |
| `storm/`, `bricks/` | Games made with the renderer |
| `naive/`, `bench/` | The plain version of the renderer, and the measurements against it |

- No external dependencies, and no C code.
- Run all tests with `blood test`. Tests check the examples of `ui/GUIDE.md` and `ui/COMPONENTS.md`, so change those pages together with the code.
- Code, comments and messages are in English. The READMEs are also in Spanish: change both.
