# Tu primer juego en Blood

[English](GUIDE.md) · **Español**

De una carpeta vacía a una pelota que diriges en una página web, con el [motor de Redraw](README.es.md). El motor solo escribe píxeles en memoria, así que el juego tiene tres partes:

| Archivo | Qué hace |
|---|---|
| `hello.blood` | El juego: su estado, `step` para avanzarlo y `draw` para pintarlo. No sabe nada de la web |
| `web.blood` | Ofrece esas funciones a JavaScript |
| `index.html` | Guarda la memoria y el reloj, lee las teclas y muestra los píxeles |

Necesitas Blood 0.0.29, y Clang con `wasm-ld` para compilar para la web. Todas las funciones de dibujo están en [el README](README.es.md#funciones).

## El juego

`hello/package.blood`

```blood
Package {
    name: "hello"
    version: "0.1.0"
    entry: "hello.web"
    deps: [Dep { name: "redraw", source: .Git { url: "https://github.com/DenilsonLab/redraw.git", tag: "v0.6.0", path: "redraw" }, caps: [] }]
    caps: []
    ffi: Ffi { symbols: ["hello_*"] }
}
```

`ffi` nombra las funciones que la página puede llamar. `*` vale por cualquier final.

`hello/hello.blood`

```blood
namespace hello

pub const W: i64 = 320
pub const H: i64 = 240

@repr(C) @derive(Copy)
pub struct State { x: f32, speed: f32, bounces: u32 }

pub fn fresh() -> State { State { x: 160.0, speed: 2.0, bounces: 0 } }

/// Advances 1/60 of a second. `dir` is -1, 0 or 1.
pub fn step(mut s: State, dir: i32) {
    if dir != 0 { s.speed = dir.to_f32() * 2.0 }
    s.x += s.speed
    if s.x < 20.0 { s.x = 20.0; s.speed = 2.0; s.bounces += 1 }
    if s.x > 300.0 { s.x = 300.0; s.speed = -2.0; s.bounces += 1 }
}

pub fn draw(s: State, mut px: [u32]) {
    let size = redraw.Size { w: W, h: H }
    redraw.clear(mut px, redraw.rgb(16, 19, 30))
    redraw.circle(mut px, size, s.x.to_i64(), 120, 20, redraw.rgb(249, 200, 70))
    redraw.text(mut px, size, 10, 12, 2, "Bounces: ${s.bounces}", redraw.rgb(238, 240, 245))
}

test "the ball moves, turns and is drawn" {
    let s = fresh()
    for _ in 0..30 { step(mut s, 0) }
    let px: Vec<u32> = Vec.filled((W * H).to_u64(), 0u32)
    draw(s, mut px)
    assert px[120 * 320 + 220] == redraw.rgb(249, 200, 70)
    assert px[120 * 320 + 160] == redraw.rgb(16, 19, 30)
    step(mut s, -1)
    assert s.x == 218.0
}
```

El estado es un struct plano: números, `bool` y arreglos de tamaño fijo. Así la página puede guardarlo en memoria, y una prueba puede crear el estado que quiera. Lo que viene en cantidad, como los enemigos, va en slices que también guarda la página: mira [`storm`](../examples/games/storm/web.blood).

En la carpeta `hello`, ejecuta `blood pkg lock` una vez para descargar el motor, y después `blood test`.

## La página

`hello/web.blood`

```blood
/// Functions called by the page.
namespace hello.web

@export("hello_reset")
pub fn reset(mut s: hello.State) { s = hello.fresh() }

@export("hello_step")
pub fn step(mut s: hello.State, dir: i32) { hello.step(mut s, dir) }

@export("hello_draw")
pub fn draw(s: hello.State, mut px: [u32]) { hello.draw(s, mut px) }
```

JavaScript pasa un struct como su dirección, y un slice como su dirección y su largo.

`hello/index.html`

```html
<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<title>Hello</title>
<canvas width="320" height="240" style="width: 640px; image-rendering: pixelated"></canvas>
<script type="module">
  const W = 320, H = 240, STATE = 12, STEP = 1000 / 60;
  const bytes = await (await fetch("hello.wasm")).arrayBuffer();
  const { instance: { exports: e } } = await WebAssembly.instantiate(bytes, {});
  e.__wasm_call_ctors?.();

  // Ask for the memory once: the state, which takes 4 bytes for each of its 3 fields, and the pixels.
  const state = e.blood_alloc(STATE, 16) >>> 0;
  const px = e.blood_alloc(W * H * 4, 16) >>> 0;
  e.hello_reset(state);

  const keys = {};
  addEventListener("keydown", (k) => { keys[k.key] = 1; });
  addEventListener("keyup", (k) => { keys[k.key] = 0; });

  const screen = document.querySelector("canvas").getContext("2d");
  let last = performance.now();
  let behind = 0;
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    // The game advances 60 times per second on any screen. After a long pause it doesn't catch up.
    behind = Math.min(behind + now - last, 100);
    last = now;
    for (; behind >= STEP; behind -= STEP) e.hello_step(state, (keys.ArrowRight ?? 0) - (keys.ArrowLeft ?? 0));
    e.hello_draw(state, px, W * H);
    // Make this view again in each frame: when the memory grows, the old one stops working.
    screen.putImageData(new ImageData(new Uint8ClampedArray(e.memory.buffer, px, W * H * 4), W, H), 0, 0);
  });
</script>
</html>
```

Compílalo y abre <http://localhost:8000>. Necesita un servidor web porque una página abierta como archivo no puede cargar `hello.wasm`:

```sh
blood build hello.web --target wasm32-unknown-unknown --emit cdylib -o hello.wasm
python3 -m http.server
```

Las flechas izquierda y derecha dirigen la pelota.

## Míralo sin pantalla

Una prueba puede guardar un fotograma como imagen. Redraw UI sabe crear archivos PNG, y como dependencia de las pruebas no añade nada al juego. En `package.blood`:

```blood
    test_deps: [Dep { name: "redraw_ui", source: .Git { url: "https://github.com/DenilsonLab/redraw.git", tag: "v0.6.0", path: "ui" }, caps: [.Fs, .Net, .Env, .Clock, .Stdio], allow_ffi: true }]
    test_caps: [.Fs, .Net, .Env, .Clock, .Stdio]
```

Y en `hello.blood`:

```blood
test "a picture to look at" {
    provide { std.sys.Host } {
        let px: Vec<u32> = Vec.filled((W * H).to_u64(), 0u32)
        draw(fresh(), mut px)
        std.sys.Fs.write("frame.png", redraw_ui.write_png(redraw_ui.Picture { w: 320, h: 240, pixels: move px }))?
    }
}
```

Ejecuta otra vez `blood pkg lock`, luego `blood test`, y abre `frame.png`. Las dos direcciones deben estar escritas igual, también en las mayúsculas, o Blood responde `conflicting dependency sources`.

## Errores y sus mensajes

| Mensaje | Causa |
|---|---|
| `external dependency 'redraw' … needs blood pkg lock` | El paquete cambió. Ejecuta `blood pkg lock` |
| `takes argument 1 by 'mut', but this argument is 'view'` | Escribe `mut` también en la llamada: `redraw.clear(mut px, …)` |
| ``expected `i64`, found `f32` `` | Blood no convierte números por su cuenta. Las coordenadas son `i64`: escribe `s.x.to_i64()` |
| `bounds_check in redraw:redraw.span` | `px` tiene menos de `w * h` píxeles |
| `parameter 1 does not cross to C` | El estado necesita `@repr(C) @derive(Copy)`, y nada de `str`, `Vec` u `Option` dentro. Solo lo dice `blood build`: `blood test` pasa |
| ``must declare the `ffi` it writes`` | El nombre exportado no está en el `ffi` de `package.blood` |
| `Cannot convert 1 to a BigInt`, en el navegador | Una función exportada recibe un `i64`. Recibe `i32`, `u32` o `f32` desde la página |

## Y después

- [`bricks`](../examples/games/bricks/bricks.blood) es un juego pequeño y completo con esta misma estructura, y [`storm`](../examples/games/storm/storm.blood), uno mayor, con sprites, luz e hilos.
- [Aprende Blood con este código](../docs/LEARNING.es.md) tiene un orden para leerlo, y ejercicios.
