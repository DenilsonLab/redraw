# Redraw UI

[English](README.md) · **Español**

Redraw UI es la parte de escritorio de [Redraw](../README.es.md). Ventanas de escritorio para [Blood](https://blood-lang.org), descritas con HTML y CSS. Sin navegador, sin JavaScript y sin otras librerías: los lectores de HTML y CSS, la colocación, las letras, el dibujo y la conexión con la pantalla son código Blood de esta carpeta y de [`redraw`](../redraw/README.es.md).

![Un programa de inventario con menú lateral, cifras, buscador y tabla](../docs/ui-demo.gif)

Funciona en Linux, con X11 y también en escritorios Wayland gracias a XWayland, y en Windows 10 (1703) o posterior. El mismo programa sirve para los dos sin cambios. La versión de Windows está probada a fondo con Wine, y sus demos también se abren y funcionan en un Windows real.

## Una ventana con un botón

```blood
namespace counter

@derive(std.Json)
struct App { count: i64 = 0 }

const PAGE: str = r#"
<h1>{count}</h1>
<button class="primary" onclick="more">Más</button>
"#

fn on(mut a: App, move e: redraw_ui.Event, mut _c: redraw_ui.Ctl) {
    match e.name { "more" => a.count += 1, _ => {} }
}

pub fn main() -> u8 {
    provide { std.sys.Host, redraw_ui.Desktop } { redraw_ui.run(redraw_ui.Window { title: "Contador" }, PAGE, App {}, on) }
}
```

El struct es el estado, la página lo muestra y `on` lo cambia. No hay más que aprender: no se crean, conectan ni refrescan componentes.

## Instala

En la carpeta de tu paquete:

```sh
blood pkg add github:denilsonlab/redraw@v0.6.0 --path ui --name redraw_ui --allow-ffi --caps Fs,Net,Env,Clock,Stdio
```

No hay que copiar nada: Blood la descarga junto con el motor, y `package.lock` guarda la versión exacta. [GUIDE.md](GUIDE.md) empieza con un programa completo.

## Documentación

**[GUIDE.md](GUIDE.md)** es toda la API en una página (en inglés): plantilla, eventos, elementos, CSS, pruebas y errores frecuentes.

**[COMPONENTS.md](COMPONENTS.md)** tiene piezas listas para copiar (en inglés): pestañas, menú, avisos, interruptor, gráfico, plegables, calendario y más.

![Menú, interruptores, un campo con un error, un gráfico, plegables y un calendario](../docs/ui-components.png)

### Con un asistente de IA

Pega esto en tu asistente y dile después qué programa quieres:

```text
Set up Redraw UI from https://github.com/DenilsonLab/redraw and read its skill.
```

El [skill](../skills/redraw/SKILL.md) contiene los pasos, la guía y los componentes. Para dejarlo instalado, usa `npx skills add DenilsonLab/redraw`, o en Claude Code `/plugin install redraw --marketplace DenilsonLab/redraw`. Con cualquier otro, dale `GUIDE.md` y `COMPONENTS.md`. Esto le ayuda a trabajar sin pantalla:

- Los errores dicen la línea, la columna y qué escribir: `12:6: Unknown attribute "onclik" in <button>. Did you mean "onclick"?`
- `Tester` hace clic y escribe en las pruebas, sin abrir una ventana.
- `REDRAW_UI_SHOT=page.png` guarda una imagen de la página y termina.

## Qué tiene

- HTML con condiciones, listas y campos en los dos sentidos. El texto del estado siempre es texto, nunca HTML.
- CSS con flex, grid, tablas, variables, `:hover`, `@media`, sombras, esquinas redondas y desplazamiento.
- Campos de texto con selección, deshacer, portapapeles y acentos. Casillas, opciones, listas, deslizadores, números y textos largos.
- Lectores de pantalla: Orca en Linux, Narrador y NVDA en Windows, sin escribir nada especial en la mayoría de las páginas.
- Diálogos, ayudas emergentes, atajos de teclado, y el tabulador para llegar a todo.
- Un aspecto propio, claro y oscuro, que no necesita CSS.
- Las fuentes del sistema, con bordes suaves, y dibujo nítido en pantallas de alta densidad.

## Demos

| | |
|---|---|
| [`counter`](../examples/desktop/counter/main.blood) | El programa más pequeño |
| [`todo`](../examples/desktop/todo/main.blood) | Una lista de tareas que se guarda en un archivo |
| [`notes`](../examples/desktop/notes/main.blood) | Un editor de texto que abre y guarda archivos, y pregunta antes de perder cambios |
| [`inventory`](../examples/desktop/inventory/main.blood) | Una tabla con buscador, un formulario con comprobaciones, ajustes y tema oscuro |
| [`gallery`](../examples/desktop/gallery/main.blood) | Todos los controles y componentes, en claro y oscuro |
| [`speed`](../bench/ui/main.blood) | Las medidas de abajo |

```bash
blood run inventory.main --release
```

![El mismo programa con el tema oscuro y una lista abierta](../docs/ui-dark.png)

## Velocidad

Una lista de 1000 filas, cada una con casilla, texto y botón, en una ventana de 1280 x 800:

| | Tiempo |
|---|---:|
| Primera imagen | 4,9 ms |
| Cambio del estado | 2,6 ms |
| Puntero sobre otra fila | 1,9 ms |
| Desplazamiento | 2,4 ms |

Intel(R) Xeon(R) Processor, un hilo, Blood 0.0.26, con la fuente de píxeles. Repítelo con `blood run speed.main --release`. Los tiempos no incluyen el envío de la imagen a la pantalla.

A 60 imágenes por segundo hay 16,7 ms para cada una. Solo se dibujan y envían las zonas que cambian. Si no hay nada que hacer, el programa duerme y no usa el procesador. La demo `todo` es un solo archivo de 1,5 MB en Linux y 1,3 MB en Windows, y usó 8 MB de memoria al abrirse.

## Cómo está hecha

Cada archivo hace una cosa, y solo los últimos saben de ventanas:

| Archivo | Qué hace |
|---|---|
| `data.blood` | Lee el estado, como JSON |
| `html.blood`, `css.blood` | Leen la página y sus estilos, y encuentran errores |
| `dom.blood`, `style.blood` | Unen página y estado en nodos, y dan a cada uno su aspecto |
| `font.blood` | Lee fuentes TrueType y dibuja letras |
| `layout.blood` | Decide dónde va cada cosa |
| `paint.blood`, `canvas.blood` | Hacen la lista de lo que se dibuja, la comparan con la anterior y dibujan la diferencia |
| `page.blood`, `edit.blood` | Puntero, teclado, foco y campos de texto |
| `access.blood` | Cuenta la página a quien no la ve: elementos, nombres y estados |
| `picker.blood` | La página para elegir un archivo en Linux. Windows tiene su propia ventana para eso |
| `testing.blood` | `Tester` e imágenes de una página |
| `app.blood` | El ciclo del programa |
| `window.blood` | Lo que una ventana le cuenta a la página, igual en todos los sistemas |
| `x11.blood`, `keys.blood` | La ventana en Linux |
| `speak.blood`, `bus.blood` | Lectores de pantalla en Linux, por un socket |
| `win.blood` | La ventana en Windows |
| `win_speak.blood` | Lectores de pantalla en Windows |

Otro sistema solo necesita un archivo como `win.blood`.

### ¿O el `ui` de Blood?

Blood tiene un paquete oficial `ui`, y cada uno sirve para programas distintos:

| | Redraw UI | El `ui` de Blood |
|---|---|---|
| Escribes | HTML y CSS | Código Blood que describe cada imagen |
| Dibuja con | El procesador | La tarjeta gráfica |
| Linux | Nada que instalar | Necesita un controlador Vulkan, `wgpu-native` y otros paquetes |
| Windows | Sí | Experimental |
| macOS, teléfonos y navegadores | No | Sí |
| Animaciones, y escribir en chino, japonés o coreano | No | Sí, según el sistema |
| Lectores de pantalla | Linux y Windows | En Linux no |

Con Blood 0.0.29. Usa el oficial para macOS, teléfonos o animaciones, y este para herramientas con formularios y tablas que se abran en cualquier escritorio Linux o en Windows.

En Linux el programa habla con la pantalla por un socket y no llama a ninguna función ajena. En Windows la única forma de tener una ventana es llamar al sistema, así que `win.blood` llama a `user32`, `gdi32`, `comdlg32`, `kernel32`, `oleaut32` y `uiautomationcore`, que están en todos los Windows. Por eso los programas escriben `allow_ffi: true` y entregan `redraw_ui.Desktop`. No hay código C.

## Limitaciones

- Aún no hay ventana para macOS.
- En Windows, la página y sus eventos `tick` se detienen mientras se arrastra la ventana por el título. Al cambiar su tamaño siguen. Si se apaga Windows, el programa puede acabar sin su evento `closing`.
- Una ventana por programa. Los diálogos van dentro. No hay menú del sistema. Se elige un archivo cada vez, y no se puede elegir una carpeta.
- Sin JavaScript. No es un navegador y no abre sitios web.
- Sin animaciones, degradados, `transform` ni `calc()`. La guía tiene la lista del CSS que funciona.
- Las fuentes deben ser TrueType (`.ttf`). Los emojis no tienen color.
- En Windows, los lectores de pantalla leen los títulos y las tablas como texto corriente, sin su nivel ni sus filas. En Linux lo reciben todo. Probado con Orca en Linux y, en Windows, solo con Wine y sin lector.
- Sin texto de derecha a izquierda ni métodos de entrada para chino, japonés o coreano.
- Las imágenes solo pueden ser PNG.
- `overflow: hidden` corta el contenido con esquinas rectas, y `opacity` se aplica por separado a cada elemento de dentro.
- Se colocan todas las filas de una lista, visibles o no. A partir de unos miles, muéstralas por páginas.
- No admite pantallas remotas (`ssh -X`).
