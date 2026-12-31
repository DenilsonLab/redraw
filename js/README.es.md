# redraw2d

[English](README.md) · **Español**

Dibujo 2D rápido de píxeles para JavaScript: figuras, texto, hojas de sprites y transparencia. Funciona en la CPU, con WebAssembly creado a partir de [Redraw](https://github.com/DenilsonLab/redraw/blob/main/README.es.md). No tiene dependencias y pesa 15 KB con gzip.

Solo dibuja. Tu motor o tu juego conserva su propio bucle, controles, sonido y física.

| [Crystal Cave](https://denilsonlab.github.io/redraw/js/examples/cave.html) | [Fireflies](https://denilsonlab.github.io/redraw/js/examples/fireflies.html) |
|---|---|
| ![Un minero junto a cristales brillantes y agua translúcida](https://denilsonlab.github.io/redraw/docs/cave.png) | ![Una linterna ilumina un bosque oscuro](https://denilsonlab.github.io/redraw/docs/fireflies.png) |

## Empezar

Todavía no está en npm. Impórtala desde su dirección, o copia `redraw.js` y `wasm.js` en tu proyecto (y `redraw.d.ts` para TypeScript). Funciona en navegadores, en Node 18 o posterior y con empaquetadores.

```html
<canvas id="screen" style="width: 640px; image-rendering: pixelated"></canvas>
<script type="module">
  import { createCanvas, loadImage, rgb, rgba } from "https://denilsonlab.github.io/redraw/js/redraw.js";

  const canvas = await createCanvas(320, 180, { target: document.querySelector("#screen") });
  const sheet = canvas.image(await loadImage("https://denilsonlab.github.io/redraw/js/examples/sheet.png"));
  const tiles = sheet.grid(16, 16);

  canvas.clear(rgb(35, 29, 56));
  canvas.circle(160, 90, 40, rgba(255, 209, 102, 0.5));
  canvas.draw(tiles[1], 152, 82, { flipX: true });
  canvas.text("HOLA", 149, 110, rgb(255, 255, 255));
  canvas.show();
</script>
```

Esa dirección siempre tiene la última versión. Si vas a publicar algo, copia los archivos.

## Referencia

`await createCanvas(width, height, { target })` crea un lienzo. `target` es un `<canvas>` o un `OffscreenCanvas`; sin él también puedes dibujar y leer `pixels`, por ejemplo en un servidor.

| En un lienzo | Qué hace |
|---|---|
| `clear(color)` | Rellena todo |
| `pixel(x, y, color)` | Un píxel |
| `rect(x, y, width, height, color)` | Rectángulo relleno |
| `circle(x, y, radius, color)` | Círculo relleno alrededor de (x, y) |
| `line(x1, y1, x2, y2, color)` | Línea, con ambos extremos |
| `text(words, x, y, color, scale)` | Texto en mayúsculas, con tildes y `\n` |
| `image(source)` | Copia un `ImageData`, o cualquier `{ width, height, data }`, y devuelve un sprite |
| `draw(sprite, x, y, options)` | Dibuja un sprite. Opciones: `flipX`, `flipY`, `opacity` (de 0 a 1) y `add`, que suma luz |
| `show()` | Muestra los píxeles en `target` |
| `pixels` | Los píxeles, como `Uint32Array`. Léelo de nuevo después de crear una imagen |

| En un sprite | Qué hace |
|---|---|
| `grid(width, height)` | Divide una hoja en una lista de sprites, fila por fila |
| `part(x, y, width, height)` | Un trozo de cualquier tamaño |
| `free()` | Libera la memoria de la imagen y de todos sus trozos |

| Función | Qué hace |
|---|---|
| `rgb(r, g, b)`, `rgba(r, g, b, a)`, `hex("#ffcc00")` | Colores. Los canales van de 0 a 255, y `a` de 0 a 1 |
| `loadImage(url)` | Descarga y decodifica una imagen, en navegadores |
| `textSize(words, scale)` | Ancho (`width`) y alto (`height`) de un texto |

Las coordenadas se redondean hacia abajo, y lo que queda fuera del lienzo se recorta. Un sprite solo se puede dibujar en el lienzo que lo creó.

## Velocidad

Medido con Node en un servidor Xeon de 2,3 GHz, en un lienzo de 640x360 y contando la llamada desde JavaScript:

| Dibujo | Tiempo |
|---|---:|
| Sprite de 16x16 | 150 ns |
| Sprite de 16x16, semitransparente | 230 a 280 ns |
| Sprite de 16x16, sumando luz | 190 ns |
| Rectángulo de 16x16, opaco / translúcido | 77 / 200 ns |
| Texto, 12 caracteres | 390 ns |

Cada llamada cuesta unos 15 ns, así que no hace falta agrupar los dibujos. Las imágenes sin píxeles semitransparentes usan solas un camino más rápido, salvo que pases `opacity`.

Es ideal para lienzos pequeños de pixel art. Para alta resolución, rotación o filtros, usa la GPU.

### Contra JavaScript puro

Los mismos dibujos en [JavaScript puro bien optimizado](bench/pure.js), que un test compara píxel por píxel, con Node 22 y en el mismo servidor:

| Dibujo | JavaScript puro | redraw2d | Mejora |
|---|---:|---:|---:|
| Rellenar 640x360 | 15.215 ns | 15.448 ns | 1,0x |
| Rectángulo de 16x16 | 224 ns | 80 ns | 2,8x |
| Rectángulo de 64x64 | 1.128 ns | 519 ns | 2,2x |
| Rectángulo translúcido de 64x64 | 5.915 ns | 2.427 ns | 2,4x |
| Círculo de 32 px de ancho | 665 ns | 368 ns | 1,8x |
| Sprite de 16x16 | 390 ns | 150 ns | 2,6x |
| Sprite de 64x64 | 5.444 ns | 1.245 ns | 4,4x |
| Sprite semitransparente de 16x16 | 604 ns | 228 ns | 2,6x |
| Sprite semitransparente de 64x64 | 8.450 ns | 2.486 ns | 3,4x |
| Sprite de 16x16, con opacidad | 751 ns | 268 ns | 2,8x |
| Sprite de 16x16, sumando luz | 839 ns | 197 ns | 4,2x |
| Rectángulo de 1x1 | 16 ns | 35 ns | 0,5x |

La ventaja viene de trabajar con cuatro píxeles por instrucción, algo que JavaScript no puede hacer. Desaparece cuando no hay nada que agrupar: rellenar todo el lienzo es un empate, porque `fill` ya es nativo, y con píxeles sueltos gana JavaScript puro, porque la llamada cuesta más que el dibujo. Para esos, escribe en `pixels`. Mídelo en tu máquina con `npm run bench`.

## Cómo funciona en un navegador

Los navegadores no conocen Blood, ni lo necesitan. `build.sh` compila el código Blood a WebAssembly, un formato que ejecuta cualquier navegador moderno, y guarda el resultado como texto dentro de `wasm.js`. Quien usa la librería no tiene que instalar Blood; solo lo necesita quien cambie el código Blood.

## Límites

- No rota ni escala imágenes, y tiene una sola fuente.
- Usa un hilo. La librería en Blood sí puede [repartir un fotograma entre varios](https://github.com/DenilsonLab/redraw/blob/main/redraw/README.es.md#hilos).
- El lienzo siempre es opaco. El navegador necesita WebAssembly SIMD.

## Ejemplos y tests

`examples/` tiene dos juegos. `cave.js` muestra hojas de sprites, mapas de bloques y agua translúcida; `fireflies.js`, oscuridad, luz y fantasmas. Sus sprites están dibujados como texto en `make-sheet.js`.

Desde esta carpeta, `npm test` comprueba la librería, que los dos niveles de Crystal Cave se puedan terminar con todos los cristales, y que se pueda ganar en Fireflies. El WebAssembly sale de `js/bridge/`: vuelve a crearlo con `sh build.sh` en la carpeta principal.

[MIT](https://github.com/DenilsonLab/redraw/blob/main/LICENSE)
