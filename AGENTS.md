# For AI assistants

Redraw is one 2D engine in Blood (`redraw/`) and two libraries on top: Redraw UI (`ui/`) for desktop programs in Blood, and redraw2d (`js/`) for JavaScript. Go to the one that fits the task:

- A program with windows, buttons or forms: the next section.
- A game or drawing in JavaScript: [`js/README.md`](js/README.md) has the whole API, and `js/examples/` two games.
- A game or drawing in Blood: [`redraw/GUIDE.md`](redraw/GUIDE.md) from an empty folder to a web page, [`redraw/README.md`](redraw/README.md) for every function, and `examples/games/bricks`.

To use Redraw in another project, read [the skill](skills/redraw/SKILL.md): it has how to start, check and fix each of the three.

## Writing a desktop program with Redraw UI

1. Read [`ui/GUIDE.md`](ui/GUIDE.md) first, whole. It is one page and has the complete API: template, events, elements, every CSS property and the tests. If something isn't there, the library doesn't have it.
2. For tabs, menus, notices, switches, charts, folds or a calendar, copy from [`ui/COMPONENTS.md`](ui/COMPONENTS.md).
3. Start from a program in `examples/desktop/`: `counter` is the smallest, `todo` remembers its data, `notes` opens and saves files the person chooses, `inventory` has a table with a form.
4. Check your work without a screen:
   - `blood test NAME`, with a test that starts with `assert t.problems() == ""`. That finds every mistake of the page, with its line.
   - `REDRAW_UI_SHOT=page.png blood run NAME.main` writes a picture of the page. Look at it.

## Changing this repository

| Folder | What it is |
|---|---|
| `redraw/` | The engine. Depends on nothing |
| `ui/` | Redraw UI. Depends only on `redraw`. `ui/README.md` says what each file does |
| `js/` | The JavaScript package. `js/bridge` is the Blood code it calls; `js/wasm.js` is built |
| `examples/` | `desktop` uses Redraw UI; `games` uses the engine |
| `skills/` | The skill that teaches assistants to use Redraw in other projects, in English (`SKILL.md`, the one that is installed) and Spanish (`SKILL.es.md`) |
| `bench/` | Speed measurements, and `naive`, the plain renderer that tests compare with the engine |
| `web/` | The page with the games. `bricks.html` and `storm.html` are built from `examples/games/*/page.html` |

- No external dependencies, and no C code.
- Run all Blood tests with `blood test`, and those of JavaScript with `npm test` in `js/`. `sh build.sh` runs both and builds what the web uses; run it after changing `redraw/`, `js/bridge/` or a game. Tests check the examples of `ui/GUIDE.md` and `ui/COMPONENTS.md`, so change those pages together with the code. The skill has copies of both and of `examples/desktop/inventory`: run `sh skills/update.sh` after changing any.
- A version is a tag of the whole repository, such as `v0.6.0`. For a new one, change `version` in `redraw/`, `ui/` and `.claude-plugin/plugin.json`, and the tag in `ui/GUIDE.md`, `redraw/GUIDE.md`, `skills/redraw/SKILL.md` and the READMEs of both, each also in its `.es.md`. The skill changes with the version: update its version numbers, its messages and its limits, and run its programs again.
- Published addresses must keep working: `web/`, `js/redraw.js`, `js/examples/` and `docs/*.png`.
- Code, comments and messages are in English. The READMEs, the guides and the skill are also in Spanish, in `.es.md` files with the same code: change both.
