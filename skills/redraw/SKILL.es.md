---
name: redraw
description: Escribe programas de escritorio con ventanas, botones, formularios y tablas en el lenguaje Blood, descritos con HTML y CSS, con Redraw UI. También juegos 2D y dibujos de píxeles en JavaScript, TypeScript o Blood con el motor Redraw. Úsalo cuando una tarea mencione Redraw, redraw_ui o redraw2d, o pida una ventana, una interfaz o un programa de escritorio en Blood, o un juego o dibujo 2D en Blood.
---

# Redraw

Un motor 2D que dibuja con el procesador, y dos librerías encima. Esta página es para la versión 0.6.0. [In English](https://github.com/DenilsonLab/redraw/blob/main/skills/redraw/SKILL.md), que es la que se instala.

| La tarea | Usa | Toda la API |
|---|---|---|
| Un programa con ventanas, para Linux y Windows | [Redraw UI](#un-programa-de-escritorio), en Blood | [ui/GUIDE.es.md](https://raw.githubusercontent.com/DenilsonLab/redraw/main/ui/GUIDE.es.md) |
| Un juego o dibujo en una página web o en Node | [redraw2d](#un-juego-en-javascript), en JavaScript | [js/README.es.md](https://raw.githubusercontent.com/DenilsonLab/redraw/main/js/README.es.md) |
| Un juego o dibujo en Blood | [El motor](#un-dibujo-en-blood) | [redraw/README.es.md](https://raw.githubusercontent.com/DenilsonLab/redraw/main/redraw/README.es.md) |

Lee entera la página de la API de tu parte antes de escribir: si algo no está ahí, la librería no lo tiene.

Blood cambia a menudo y es más nuevo que lo que aprendiste. Redraw 0.6.0 está probado con Blood 0.0.29. Instálalo con `curl -fsSL https://blood-lang.org/install.sh | sh`, y lee `blood guide` y `blood guide language` antes de escribir. `blood guide std` tiene la librería estándar, y `blood pkg add csv` añade uno de sus paquetes.

## Un programa de escritorio

```sh
blood new counter && cd counter
blood pkg add github:denilsonlab/redraw@v0.6.0 --path ui --name redraw_ui --allow-ffi --caps Fs,Net,Env,Clock,Stdio
```

`main.blood`, completo:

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

1. Pon el estado en un struct, la página en una constante y los cambios en una función `on`. Deja `on` sin archivos cuando puedas, para que las pruebas la llamen.
2. Copia en vez de inventar: [COMPONENTS.es.md](https://raw.githubusercontent.com/DenilsonLab/redraw/main/ui/COMPONENTS.es.md) tiene pestañas, menús, avisos, interruptores, gráficos, plegables y un calendario. [references/inventory.blood](references/inventory.blood) ([en línea](https://raw.githubusercontent.com/DenilsonLab/redraw/main/examples/desktop/inventory/main.blood)) es un programa completo con tabla, buscador, formularios y ajustes.
3. Escribe una prueba para cada cosa que la persona pueda hacer, y ejecuta `blood test`. Empieza la primera con `assert t.problems() == ""`: encuentra todos los errores de la página, con su línea y qué escribir en su lugar.
4. Míralo. `REDRAW_UI_SHOT=page.png blood run counter.main` guarda una imagen sin abrir una ventana, y `t.picture()`, una de cualquier estado en una prueba, como un diálogo abierto. Abre las imágenes y arregla lo que se vea mal.
5. Lee `t.spoken()` una vez: es lo que recibe una persona con lector de pantalla. Todos los controles necesitan un nombre.

| Qué falla | Causa |
|---|---|
| ``no impl of `std.Json` `` | Todos los structs del estado necesitan `@derive(std.Json)` |
| `a comment starts with //`, al final de la página | `"#` termina la página: escribe `onclick` y no `href="#"` |
| ``this call needs `redraw_ui.Desktop` `` | `main` entrega `std.sys.Host` y `redraw_ui.Desktop` |
| `There is no display` | Aquí no hay pantalla. Usa las pruebas y `REDRAW_UI_SHOT` |
| Un total o un filtro no cambia | La página no tiene cuentas ni funciones. Calcúlalo en Blood, en una función `refresh` que se llama al final de `on` |
| Una condición nunca se cumple | Compara campos del estado: `if="false"` busca un campo llamado `false` |
| Una lista no se desplaza | Necesita `overflow: auto` y una altura limitada |

Límites: no es un navegador. Sin JavaScript, `calc()`, `float`, `transform`, degradados ni animaciones. Una sola ventana, imágenes solo PNG, y sin macOS.

## Un juego en JavaScript

No está en npm. Pon `redraw.js` y `wasm.js` en el proyecto, y `redraw.d.ts` para TypeScript:

```sh
for f in redraw.js wasm.js redraw.d.ts; do curl -fsSO https://raw.githubusercontent.com/DenilsonLab/redraw/v0.6.0/js/$f; done
```

Para probarlo sin archivos, importa `https://denilsonlab.github.io/redraw/js/redraw.js`, siempre la última versión. `index.html`, completo:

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

- Solo dibuja: sin bucle, teclas ni sonido. Copia el bucle y las teclas de [play.js](https://raw.githubusercontent.com/DenilsonLab/redraw/main/js/examples/play.js), y un juego completo de [cave.js](https://raw.githubusercontent.com/DenilsonLab/redraw/main/js/examples/cave.js).
- Para comprobarlo sin pantalla, deja `step(game)` y `draw(canvas, game)` en su propio módulo. En Node 18 o posterior, `createCanvas(320, 180)` funciona sin `target`: dibuja y compara `canvas.pixels[y * 320 + x]` con `rgb(…)`. Después haz una captura de la página, desde un servidor web.

| Qué falla | Causa |
|---|---|
| No se dibuja nada, y no hay error | Un color es un número: `rgb()`, `rgba()` o `hex("#ff0000")`, no `"#ff0000"`. O falta `show()` |
| `canvas.pixels` está vacío | Al crear una imagen se movió la memoria. Lee `canvas.pixels` de nuevo cada vez |
| `This sprite belongs to another canvas` | Crea la imagen en el lienzo que la dibuja |
| `loadImage` falla en Node | Es para navegadores. Pasa `{ width, height, data }` a `canvas.image` |
| La página queda en blanco al abrirla como archivo | Los módulos necesitan un servidor web: `python3 -m http.server` |

Límites: sin rotación ni escalado de imágenes. El texto solo tiene mayúsculas, dígitos y los acentos del español: las minúsculas pasan a mayúsculas, y las demás letras a `?`. Sirve para lienzos pequeños de píxeles.

## Un dibujo en Blood

```sh
blood new hello && cd hello
blood pkg add github:denilsonlab/redraw@v0.6.0 --path redraw --name redraw
blood pkg add github:denilsonlab/redraw@v0.6.0 --path ui --name redraw_ui --test --allow-ffi --caps Fs,Net,Env,Clock,Stdio
```

La segunda es solo para las pruebas: crea archivos PNG. `main.blood`, completo:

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

Ejecuta `blood test` y abre `frame.png`. Para jugarlo en una página web, sigue [la guía](https://raw.githubusercontent.com/DenilsonLab/redraw/main/redraw/GUIDE.es.md): estado, página, teclas y los mensajes de cada error.

| Qué falla | Causa |
|---|---|
| `this argument is 'view'` | Escribe `mut` también en la llamada: `redraw.clear(mut px, …)` |
| `bounds_check in redraw:redraw.span` | `px` tiene menos de `w * h` píxeles |
| `does not cross to C`, solo en `blood build` | Un struct que guarda la página necesita `@repr(C) @derive(Copy)` y solo números dentro |
| `conflicting dependency sources` | Las direcciones de las dos dependencias deben ser iguales, también en las mayúsculas |

Límites: los de JavaScript, y el motor no tiene ventana, sonido ni teclas.
