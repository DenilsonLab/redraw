# Redraw

[English](README.md) · **Español**

Dibuja con el procesador, sin GPU y sin otras librerías. Redraw es un motor 2D pequeño y rápido, escrito desde cero en [Blood](https://blood-lang.org), y dos formas de crear con él: **programas de escritorio** en Blood, y **juegos y dibujos en la web** con JavaScript.

| Escritorio | Web |
|---|---|
| ![Un programa de inventario con barra lateral, buscador y tabla](docs/ui-inventory.png) | ![Redraw Storm: una nave rodeada de cientos de enemigos y miles de chispas brillantes](docs/storm.png) |

## Elige por dónde empezar

| Quieres hacer | Lenguaje | Usa |
|---|---|---|
| Un programa de escritorio con ventanas, botones, formularios y tablas, para Linux y Windows | Blood, HTML y CSS | [**Redraw UI**](ui/README.es.md) |
| Un juego o dibujo 2D para una página web o Node | JavaScript o TypeScript | [**redraw2d**](js/README.es.md) |
| Un juego o tu propio dibujo, píxel a píxel | Blood | [**El motor**](redraw/README.es.md) |

[**Prueba los juegos en tu navegador**](https://denilsonlab.github.io/redraw/web/), en la computadora o el teléfono.

O pega esto en tu asistente de programación:

```text
Set up Redraw UI from https://github.com/DenilsonLab/redraw and read its skill.
```

### Guías

| | |
|---|---|
| [Redraw UI: toda la API](ui/GUIDE.es.md) | Escribe un programa de escritorio, desde la primera ventana hasta sus pruebas |
| [Componentes para copiar](ui/COMPONENTS.es.md) | Pestañas, menús, avisos, interruptores, un gráfico y un calendario |
| [redraw2d](js/README.es.md) | Todo lo que puede hacer en JavaScript |
| [Tu primer juego en Blood](redraw/GUIDE.es.md) | De una carpeta vacía a un juego en una página web |
| [El skill](skills/redraw/SKILL.es.md) | Para un asistente de programación: cómo empezar con cada una de las tres, comprobarlo sin pantalla y arreglar lo que falla |

## Cómo encaja todo

```text
  Programas de escritorio       Páginas web
  examples/desktop              js/examples
         |                          |
    ui/  Redraw UI             js/  redraw2d          examples/games
    HTML, CSS, ventanas        JavaScript                   |
         |                          |                       |
         +--------------------------+-----------------------+
                                    |
                           redraw/  el motor
                   figuras, imágenes, texto, luz, hilos
```

El motor solo escribe píxeles en memoria. Lo que está encima decide adónde van: a una ventana, o a un canvas del navegador mediante WebAssembly. Si el motor dibuja más rápido un círculo, lo hace en todos.

Las tres partes cumplen lo mismo: ninguna dependencia externa, nada de código C y una velocidad que puedes medir por tu cuenta.

## Ejemplos

| Programa | Hecho con | Qué enseña |
|---|---|---|
| [`counter`](examples/desktop/counter/main.blood) | Redraw UI | La ventana más pequeña |
| [`todo`](examples/desktop/todo/main.blood) | Redraw UI | Una lista guardada en un archivo |
| [`notes`](examples/desktop/notes/main.blood) | Redraw UI | Un editor de texto que abre y guarda archivos |
| [`inventory`](examples/desktop/inventory/main.blood) | Redraw UI | Una tabla con buscador, formularios, ajustes y tema oscuro |
| [`gallery`](examples/desktop/gallery/main.blood) | Redraw UI | Todos los controles y componentes |
| [Crystal Cave](https://denilsonlab.github.io/redraw/js/examples/cave.html) | redraw2d | Hojas de sprites, mapas de casillas y agua transparente |
| [Fireflies](https://denilsonlab.github.io/redraw/js/examples/fireflies.html) | redraw2d | Oscuridad y luz |
| [Blood Bricks](https://denilsonlab.github.io/redraw/web/bricks.html) | El motor | Un juego pequeño y completo |
| [Redraw Storm](https://denilsonlab.github.io/redraw/web/storm.html) | El motor | 7.000 elementos en movimiento, e hilos |

Ejecuta uno de escritorio con `blood run inventory.main --release`. Los juegos también se abren desde una descarga del repositorio, en `web/`.

## Qué tan rápido es

En un servidor Xeon de 2,3 GHz, con un hilo:

| | Tiempo |
|---|---:|
| Un fotograma de Redraw Storm, 640x360 con 7.000 elementos en movimiento | cerca de 1 ms |
| Un cambio en una ventana con 1.000 filas de controles | 2,6 ms |
| Un sprite de 16x16, llamado desde JavaScript | 150 ns |

A 60 fotogramas por segundo hay 16,7 ms para cada uno. El motor es [hasta 14 veces más rápido](redraw/README.es.md#mediciones) que el código obvio, y dibuja píxeles idénticos.

## El repositorio

| Carpeta | Contenido |
|---|---|
| [`redraw/`](redraw/README.es.md) | El motor. No depende de nada |
| [`ui/`](ui/README.es.md) | Redraw UI. Solo depende del motor |
| [`js/`](js/README.es.md) | redraw2d, con sus juegos en `js/examples`. `js/bridge` es el código Blood al que llama |
| `examples/` | `desktop` tiene programas hechos con Redraw UI, y `games`, juegos hechos con el motor |
| [`skills/`](skills/redraw/SKILL.md) | Lo que lee un asistente de programación para usar Redraw en tu proyecto, también [en español](skills/redraw/SKILL.es.md) |
| `bench/` | `drawing` y `ui` miden la velocidad. `naive` es el dibujo obvio con el que se compara el motor |
| `web/` | La página con los juegos. `build.sh` genera `bricks.html` y `storm.html` |
| `docs/` | Imágenes, y [una guía para aprender Blood con este código](docs/LEARNING.es.md) |

Para probar todo lo escrito en Blood, ejecuta `blood test`. Para generar además los juegos y el WebAssembly del paquete de JavaScript, necesitas Clang 16 o posterior, `wasm-ld`, Python 3 y Node 18:

```sh
sh build.sh
```

Probado con Blood 0.0.29 en Linux x86-64. Blood está en una etapa muy temprana (pre-alpha), así que versiones nuevas pueden exigir cambios en el código. Cada parte explica sus límites en su página.

Si trabajas con un asistente de IA, [`AGENTS.md`](AGENTS.md) le dice dónde mirar.

## Licencia

[MIT](LICENSE)
