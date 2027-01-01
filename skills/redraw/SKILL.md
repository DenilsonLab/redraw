---
name: redraw
description: Write desktop programs with windows, buttons, forms and tables in the Blood language, described with HTML and CSS, using Redraw UI. Also 2D games and drawings in Blood or JavaScript with the Redraw engine. Use when a task mentions Redraw, redraw_ui or redraw2d, or asks for a window, a GUI or a desktop app in Blood.
---

# Redraw

| The task | Read |
|---|---|
| A desktop program in Blood, for Linux and Windows | This page, then [references/GUIDE.md](references/GUIDE.md), whole |
| A game or drawing in JavaScript, in a web page or Node | <https://raw.githubusercontent.com/DenilsonLab/redraw/main/js/README.md> |
| A game or drawing in Blood | <https://raw.githubusercontent.com/DenilsonLab/redraw/main/redraw/README.md> |

Blood changes often and is newer than what you learned. Install it with `curl -fsSL https://blood-lang.org/install.sh | sh`, and read `blood guide` and `blood guide language` before you write. `blood guide std` has the standard library, and `blood pkg add csv` adds one of its packages.

## A desktop program

1. Read `references/GUIDE.md`. It is the complete API: if something isn't there, the library doesn't have it. For tabs, menus, notices, switches, charts, folds or a calendar, copy from [references/COMPONENTS.md](references/COMPONENTS.md) instead of inventing them. For a table with search, a form to add and edit, and settings, start from [references/inventory.blood](references/inventory.blood), a whole program.
2. Make a folder with the `package.blood` and `main.blood` that open the guide, and change them. Run `blood pkg lock` once. In a package that exists already:

   ```sh
   blood pkg add github:denilsonlab/redraw@v0.6.0 --path ui --name redraw_ui --allow-ffi --caps Fs,Net,Env,Clock,Stdio
   ```

3. Put the state in one struct, the page in one constant and the changes in one function `on`. Keep `on` free of files when you can, so that tests call it.
4. Write a test for each thing that the person can do. Start the first with `assert t.problems() == ""`: it finds every mistake of the page, with its line and what to write instead.
5. Look at it. `REDRAW_UI_SHOT=page.png blood run NAME.main` writes a picture with no window, and `t.picture()` one of any state in a test, such as an open dialog. Open the pictures and fix what looks wrong.
6. Read `t.spoken()` once: it is what a person with a screen reader gets. Every control needs a name.

## What fails most often

- It isn't a browser: no JavaScript, `calc()`, `float`, `transform`, gradients or animations.
- The page has no arithmetic and no functions. Work out totals, filters and texts in Blood, in a `refresh` function called at the end of `on`.
- A condition compares fields of the state. Every struct in the state needs `@derive(std.Json)`.
- `"#` ends the page, so write `onclick` and not `href="#"`.
- A list only scrolls with `overflow: auto` and a limited height. Give `min-width: 0` to what doesn't shrink.
