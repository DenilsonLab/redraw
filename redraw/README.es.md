# El motor de Redraw

[English](README.md) · **Español**

Dibuja en 2D con la CPU: figuras, imágenes, texto y luz, escritos en una memoria que es tuya. No depende de nada, no conoce la pantalla y no sabe nada de lo que se hace con él. Sobre este paquete están hechos [Redraw UI](../ui/README.es.md), para programas de escritorio, y [`redraw2d`](../js/README.es.md), para JavaScript.

Úsalo directamente si haces un juego u otro dibujo en Blood. Para ventanas con botones y formularios, usa Redraw UI.

## Úsala desde Blood

Un lienzo es un slice `[u32]` con un número por píxel, más un `Size`. La memoria es tuya: Redraw solo escribe en ella y no reserva nada.

1. Declárala en tu paquete, `hello/package.blood`:

   ```blood
   Package {
       name: "hello"
       deps: [Dep { name: "redraw", source: .Git { url: "https://github.com/DenilsonLab/redraw.git", tag: "v0.6.0", path: "redraw" }, caps: [] }]
   }
   ```

2. Ejecuta `blood pkg lock` en esa carpeta para descargarla.

3. Dibuja, en `hello/hello.blood`:

   ```blood
   namespace hello

   pub fn draw(mut px: [u32]) {
       let size = redraw.Size { w: 320, h: 240 }
       redraw.clear(mut px, redraw.rgb(16, 19, 30))
       redraw.rect(mut px, size, 20, 20, 80, 40, redraw.rgb(232, 72, 85))
       redraw.circle(mut px, size, 160, 120, 30, redraw.rgb(249, 200, 70))
       redraw.line(mut px, size, 0, 0, 319, 239, redraw.rgb(70, 140, 230))
       redraw.number(mut px, size, 310, 10, 3, 1234, redraw.rgb(238, 240, 245))
   }

   test "the circle is drawn" {
       let px: Vec<u32> = Vec.filled(320 * 240, 0u32)
       draw(mut px)
       assert px[140 * 320 + 160] == redraw.rgb(249, 200, 70)
   }
   ```

Para mostrar el resultado en una página web, exporta una función que llame a `draw` y copia los píxeles a un canvas con `putImageData`. [`web.blood`](../examples/games/bricks/web.blood) y [`page.html`](../examples/games/bricks/page.html) son un ejemplo corto y completo, y [Tu primer juego en Blood](GUIDE.es.md) hace uno paso a paso.

### Funciones

Todas reciben primero `mut px`. Todas menos `clear` reciben también el `Size` y se recortan en los bordes, así que puedes dibujar parcial o totalmente fuera del lienzo.

| Función | Qué dibuja |
|---|---|
| `rgb(r, g, b)` | Nada: devuelve un color opaco |
| `clear(px, color)` | Todo el lienzo |
| `pixel(px, size, x, y, color)` | Un píxel |
| `rect(px, size, x, y, w, h, color)` | Un rectángulo relleno |
| `circle(px, size, cx, cy, r, color)` | Un círculo relleno |
| `line(px, size, ax, ay, bx, by, color)` | Una línea, con ambos extremos incluidos |
| `sprite(px, size, x, y, w, h, img)` | Una imagen. Omite los píxeles con alfa 0 |
| `sprite_flip(px, size, x, y, w, h, img)` | La misma imagen, reflejada de izquierda a derecha |
| `image(px, size, x, y, img, part, look)` | Un trozo (`Part`) de una imagen, como un cuadro de una hoja de sprites. `Look` elige la mezcla (`Cut`, `Mix` o `Add`), los reflejos y la opacidad. Llama una vez a `premultiply(img)` antes de usar `Mix` |
| `rgba(r, g, b, a)` | Un color translúcido, para cualquier figura o texto |
| `sprite_add(px, size, x, y, w, h, img)` | Una imagen sumada a lo que ya hay, para luces y brillos |
| `text(px, size, x, y, scale, words, color)` | Texto, con `\n` para una línea nueva. `text_width(words, scale)` indica su ancho |
| `number(px, size, right, y, scale, value, color)` | Un número, alineado a la derecha |

Una imagen es un slice `[u32]` de `w * h` colores, fila por fila.

La fuente tiene letras mayúsculas, dígitos, puntuación y los signos del español (`Ñ`, `Á`, `¿`...). Las minúsculas se dibujan como mayúsculas. Las tildes van por encima de la letra, así que deja `2 * scale` píxeles libres sobre la primera línea.

### Hilos

Redraw puede dividir un fotograma en franjas horizontales, una por hilo. Cada hilo dibuja la escena completa en su franja y el recorte descarta el resto.

- `band(h, count, i)` devuelve el inicio (`top`) y el alto (`h`) de la franja `i`. Dibuja con `Size { w: w, h: band.h }` y resta `band.top` a cada y.
- `Tuner` decide cuántos hilos usar. Llama a `next()` para saber cuántos le tocan al próximo fotograma, y a `record(ms)` con el tiempo que tardó.

El regulador empieza con un hilo. Si un fotograma tarda más de 4 ms, prueba con el doble alternando ambas opciones fotograma a fotograma, y solo mantiene el cambio si ahorra al menos un 15 %. De vez en cuando también comprueba si bastan menos. Las escenas ligeras se quedan en un hilo, porque despertar a otros cuesta más de lo que ahorra.

Los hilos los pones tú. Storm usa web workers, cada uno con su copia del módulo y su propia memoria, así que no necesita cabeceras especiales del servidor: mira [su página](../examples/games/storm/page.html).

## Por qué es rápida

1. **Recorta una vez, no en cada píxel.** Cada figura se ajusta al lienzo antes de dibujar, así los bucles internos no revisan los bordes.
2. **Cuatro píxeles por instrucción.** Las filas se llenan con SIMD de 128 bits. La última escritura se superpone con la anterior en vez de recorrer los píxeles sobrantes.
3. **Los círculos son filas.** En vez de probar cada píxel del cuadrado que lo rodea, calcula el ancho de cada fila y la llena. No necesita raíces cuadradas.
4. **Sprites sin condiciones.** Los píxeles transparentes se eligen con una máscara SIMD, no con un `if` por píxel.
5. **Brillo en una instrucción.** `sprite_add` suma a la vez los 16 canales de cuatro píxeles y se detiene en 255.
6. **Sin reservas de memoria.** No se crea ni se libera nada al dibujar.
7. **Hilos solo cuando convienen.** Mira [Hilos](#hilos).

El juego también ayuda: los elementos vivos están juntos en memoria, y con una cuadrícula de 16 píxeles cada disparo revisa solo a los enemigos cercanos.

### Mediciones

Tiempo por llamada frente a [`bench/naive`](../bench/naive/naive.blood), la versión obvia que recorre y comprueba cada píxel. Sus funciones `rect`, `circle` y `line` son el código de Redraw 0.1.

| Operación | Píxel por píxel | Redraw | Mejora |
|---|---:|---:|---:|
| `clear` 640x360 | 15,3 µs | 15,6 µs | 1,0x |
| `rect` 4x4 | 31 ns | 17 ns | 1,8x |
| `rect` 16x16 | 239 ns | 63 ns | 3,8x |
| `rect` 64x64 | 2.900 ns | 436 ns | 6,7x |
| `circle` de 8 px de ancho | 486 ns | 109 ns | 4,5x |
| `circle` de 32 px de ancho | 5.999 ns | 408 ns | 14,7x |
| `line` de hasta 64 px | 309 ns | 188 ns | 1,6x |
| `sprite` 16x16 | 611 ns | 99 ns | 6,2x |
| `sprite_flip` 16x16 | 684 ns | 107 ns | 6,4x |
| `text`, 12 caracteres, escala 1 | 2.275 ns | 346 ns | 6,6x |
| `text`, 12 caracteres, escala 3 | 3.774 ns | 2.477 ns | 1,5x |
| `image` con alfa, 16x16 | 1.504 ns | 182 ns | 8,2x |
| `image` con alfa y opacidad, 16x16 | 1.506 ns | 250 ns | 6,0x |
| `rect` translúcido, 16x16 | 617 ns | 183 ns | 3,4x |
| `sprite_add` 8x8 | 280 ns | 43 ns | 6,5x |
| `sprite_add` 16x16 | 1.025 ns | 99 ns | 10,4x |

WebAssembly en Node 22, Intel Xeon a 2,30 GHz, Blood 0.0.26, mediana de 21 repeticiones. Las figuras están en posiciones aleatorias y los bordes cortan algunas. `clear` no mejora porque el compilador ya convertía el bucle original en SIMD. Repite la medición con `node bench/drawing/run.mjs` después de compilar.

### Los hilos en la práctica

Storm es tan ligero que le basta un hilo. Repitiendo su dibujo 24 veces por fotograma para hacerlo pesado, cada fotograma tardó unos 9 ms con un hilo y 6 ms con dos, en el mismo servidor. Cuatro hilos no fueron más rápidos que dos: copiar la escena y esperar a la franja más lenta anulan la ventaja.

Los tests dibujan miles de figuras aleatorias con ambas versiones y exigen píxeles idénticos.

## Limitaciones

- Dibuja con la CPU. Es ideal para lienzos de pixel art; el costo crece con la cantidad de píxeles.
- Hay una sola fuente, y no hay rotación ni escalado de imágenes.
- Las coordenadas y los tamaños deben ser razonables (los millones no son problema). Los valores extremos desbordan y detienen el programa.
- Una línea larga que solo se ve en parte recorre también su parte oculta.
- El navegador debe ser compatible con WebAssembly SIMD.
- Blood está en una etapa muy temprana (pre-alpha), así que versiones nuevas pueden exigir cambios en el código.
