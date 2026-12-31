# Aprende Blood con este proyecto

[English](LEARNING.md) · **Español**

Lee el código en este orden:

1. `bench/naive/naive.blood`: la forma más simple de dibujar cada figura. Empieza aquí.
2. `redraw/redraw.blood`: las mismas figuras, optimizadas. Compara las dos versiones de `circle`.
3. `redraw/redraw_tests.blood` y `bench/drawing/bench_tests.blood`: cómo se prueban.
4. `examples/games/bricks/bricks.blood` y `examples/games/bricks/web.blood`: un juego pequeño y su conexión con la página.
5. `examples/games/storm/storm.blood` y `examples/games/storm/art.blood`: un juego más grande.
6. `redraw/text.blood` y `redraw/threads.blood`: la fuente, y cómo se elige la cantidad de hilos.

## Cómo llega un fotograma a la pantalla

1. La página le pide memoria a WebAssembly una sola vez, para el estado del juego y los píxeles.
2. Unas 60 veces por segundo llama a `step`, que avanza el juego 1/60 s, y luego a `draw`.
3. `draw` escribe colores en el slice de píxeles. El píxel (x, y) está en la posición `y * ancho + x`.
4. La página copia esos píxeles al canvas con `putImageData`.

La velocidad del juego no depende de la pantalla: si es lenta, se dan varios pasos por cada dibujo. Storm también dibuja posiciones intermedias entre dos pasos, para que el movimiento se vea fluido en cualquier pantalla.

## Qué observar en el lenguaje

- **`mut` aparece dos veces.** `fn clear(mut px: [u32], ...)` puede cambiar su argumento, y quien la llama también debe escribir `redraw.clear(mut px, ...)`. Los parámetros sin `mut` ni `move` son préstamos de solo lectura.
- **Las variables `let` pueden cambiar.** No existe `let mut` como en Rust.
- **No hay imports.** Los otros paquetes se usan por su nombre completo, como `redraw.rect`.
- **No hay conversiones automáticas de números.** Escribe `.to_i64()`, `.to_f32()`, etc.
- **Un desbordamiento detiene el programa.** Las operaciones `+`, `-` y `*` con enteros se comprueban durante la ejecución.
- **`if` y `match` devuelven valores**, y la última expresión de una función es su resultado.
- **`Option` reemplaza a null.** Mira `clip` en `redraw.blood`: `let .Some(c) = clip(...) else { return }`.
- **`std.simd`** opera con varios números a la vez. `span`, en `redraw.blood`, es el ejemplo más corto.
- **`@export` y `@repr(C)`** permiten usar funciones y structs desde JavaScript.

## Ejercicios

1. **Calentamiento:** cambia el ancho de la paleta, la velocidad de la pelota y los colores de las filas en `bricks`.
2. **`redraw.outline`:** dibuja el borde de un rectángulo usando `line`. Escribe primero su test.
3. **`redraw.triangle`:** rellena un triángulo fila por fila con `span`. Es la base del dibujo en 3D.
4. **`redraw.sprite_flip_y`:** dibuja un sprite de cabeza. Escribe primero la versión simple en `naive` y luego compara ambas en `bench`.
5. **Ladrillos más duros:** haz que algunos resistan dos golpes. El `u64` que guarda los ladrillos usa un bit para cada uno, así que necesitarás otra forma de guardarlos.
6. **Prueba de carga:** sube los límites de `storm.blood` (y los de `examples/games/storm/page.html`) hasta que un fotograma tarde 16 ms en tu máquina.
7. **Un tercer juego:** crea Snake o Pong con `redraw`, sin cambiar la librería solo para ese juego.

Ejecuta `blood test` después de cada cambio. `blood guide` abre la guía del lenguaje en la terminal.
