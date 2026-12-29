# Redraw

[English](README.md) · **Español**

Una librería pequeña y rápida para dibujar en 2D usando solo la CPU, escrita desde cero en [Blood](https://blood-lang.org) y compilada a WebAssembly. Incluye dos juegos que dibujan todo con ella.

![Redraw Storm: una nave rodeada de cientos de enemigos y miles de chispas brillantes](docs/storm.png)

**Redraw Storm** mueve unos 7.000 enemigos, disparos y chispas brillantes a 640x360. El fotograma completo (lógica del juego, dibujo y copia al canvas) tardó cerca de 1 ms de los 16,7 ms disponibles a 60 fps, en un servidor Xeon de 2,3 GHz. No se usa la GPU para dibujar.

## Pruébalo

Juega en línea, en la computadora o el teléfono:

- [**Redraw Storm**](https://denilsonlab.github.io/redraw/web/storm.html). Un botón cambia al dibujo píxel por píxel, para que compares el tiempo en tu propia máquina.
- [**Blood Bricks**](https://denilsonlab.github.io/redraw/web/index.html), un juego pequeño de romper ladrillos.

También puedes descargar el repositorio y abrir `web/storm.html` o `web/index.html`. No necesitan servidor ni instalación.

![Blood Bricks: cinco filas de ladrillos de colores, una pelota y una paleta](docs/screenshot.png)

## Usa la librería

Un lienzo es un slice `[u32]` con un número por píxel, más un `Size`. La memoria es tuya: Redraw solo escribe en ella y no reserva nada.

1. Copia la carpeta `redraw/` en tu proyecto y agrégala en `workspace.blood`:

   ```blood
   Workspace { members: ["redraw", "hello"] }
   ```

2. Declárala en tu paquete, `hello/package.blood`:

   ```blood
   Package {
       name: "hello"
       deps: [Dep { name: "redraw", caps: [] }]
   }
   ```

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

Para mostrar el resultado en una página web, exporta una función que llame a `draw` y copia los píxeles a un canvas con `putImageData`. `bricks/web.blood` y `web/template.html` son un ejemplo corto y completo.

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
| `sprite_add(px, size, x, y, w, h, img)` | Una imagen sumada a lo que ya hay, para luces y brillos |
| `number(px, size, right, y, scale, value, color)` | Un número, alineado a la derecha |

Una imagen es un slice `[u32]` de `w * h` colores, fila por fila.

## Por qué es rápida

1. **Recorta una vez, no en cada píxel.** Cada figura se ajusta al lienzo antes de dibujar, así los bucles internos no revisan los bordes.
2. **Cuatro píxeles por instrucción.** Las filas se llenan con SIMD de 128 bits. La última escritura se superpone con la anterior en vez de recorrer los píxeles sobrantes.
3. **Los círculos son filas.** En vez de probar cada píxel del cuadrado que lo rodea, calcula el ancho de cada fila y la llena. No necesita raíces cuadradas.
4. **Sprites sin condiciones.** Los píxeles transparentes se eligen con una máscara SIMD, no con un `if` por píxel.
5. **Brillo con números enteros.** `sprite_add` suma rojo y azul en una sola operación y se detiene en 255 con una máscara de bits.
6. **Sin reservas de memoria.** No se crea ni se libera nada al dibujar.

El juego también ayuda: los elementos vivos están juntos en memoria, y con una cuadrícula de 16 píxeles cada disparo revisa solo a los enemigos cercanos.

### Mediciones

Tiempo por llamada frente a `naive/`, la versión obvia que recorre y comprueba cada píxel. Sus funciones `rect`, `circle` y `line` son el código de Redraw 0.1.

| Operación | Píxel por píxel | Redraw | Mejora |
|---|---:|---:|---:|
| `clear` 640x360 | 15,5 µs | 15,8 µs | 1,0x |
| `rect` 4x4 | 34 ns | 17 ns | 2,0x |
| `rect` 16x16 | 271 ns | 66 ns | 4,1x |
| `rect` 64x64 | 2.815 ns | 434 ns | 6,5x |
| `circle` de 8 px de ancho | 485 ns | 110 ns | 4,4x |
| `circle` de 32 px de ancho | 5.814 ns | 417 ns | 14,0x |
| `line` de hasta 64 px | 313 ns | 188 ns | 1,7x |
| `sprite` 16x16 | 501 ns | 115 ns | 4,4x |
| `sprite_add` 8x8 | 288 ns | 88 ns | 3,3x |
| `sprite_add` 16x16 | 1.001 ns | 262 ns | 3,8x |

WebAssembly en Node 22, Intel Xeon a 2,30 GHz, Blood 0.0.26, mediana de 21 repeticiones. Las figuras están en posiciones aleatorias y los bordes cortan algunas. `clear` no mejora porque el compilador ya convertía el bucle original en SIMD. Repite la medición con `node bench/run.mjs` después de compilar.

Los tests dibujan miles de figuras aleatorias con ambas versiones y exigen píxeles idénticos.

## Compila

Necesitas Blood, Clang 16 o posterior, `wasm-ld` y Python 3. Probado con Blood 0.0.26 en Linux x86-64.

```sh
sh build.sh
```

Esto ejecuta los tests y vuelve a generar las dos páginas en `web/`. Para ejecutar solo los tests, usa `blood test`.

| Carpeta | Contenido |
|---|---|
| `redraw/` | La librería. No tiene dependencias ni sabe nada de los juegos |
| `naive/` | La versión píxel por píxel, para comparar |
| `bench/` | La medición y los tests que comparan ambas versiones |
| `bricks/`, `storm/` | Los juegos. En cada uno, `web.blood` contiene las funciones que llama la página |
| `web/` | Las plantillas y las páginas generadas |

¿Es tu primera vez con Blood? Empieza por [LEARNING.es.md](LEARNING.es.md).

## Limitaciones

- Dibuja en un solo hilo de la CPU. Es ideal para lienzos de pixel art; el costo crece con la cantidad de píxeles.
- No hay más texto que los dígitos, ni rotación, ni escalado, ni transparencia parcial aparte de `sprite_add`.
- Las coordenadas y los tamaños deben ser razonables (los millones no son problema). Los valores extremos desbordan y detienen el programa.
- Una línea larga que solo se ve en parte recorre también su parte oculta.
- El navegador debe ser compatible con WebAssembly SIMD.
- Blood está en una etapa muy temprana (pre-alpha), así que versiones nuevas pueden exigir cambios en el código.

## Licencia

[MIT](LICENSE)
