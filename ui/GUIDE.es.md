# Redraw UI: toda la API

[English](GUIDE.md) · **Español**

Todo lo necesario para escribir un programa, en una página. Las pestañas, menús, avisos, interruptores, gráficos y un calendario están en [COMPONENTS.es.md](COMPONENTS.es.md), listos para copiar. Está pensada para leerla y para pegarla en el contexto de un asistente de IA.

Redraw UI abre ventanas de escritorio desde Blood. HTML da la estructura, CSS el aspecto y un struct de Blood el estado. No hay JavaScript: los elementos envían eventos con nombre a una sola función de Blood.

El código es el mismo que en la versión en inglés, que es la que comprueban las pruebas.

## Un programa completo

`hello/package.blood`

```blood
Package {
    name: "hello"
    version: "0.1.0"
    entry: "hello.main"
    deps: [Dep {
        name: "redraw_ui"
        source: .Git { url: "https://github.com/DenilsonLab/redraw.git", tag: "v0.6.0", path: "ui" }
        caps: [.Fs, .Net, .Env, .Clock, .Stdio]
        allow_ffi: true
    }]
    caps: [.Fs, .Net, .Env, .Clock, .Stdio]
}
```

`hello/main.blood`

```blood
namespace hello

@derive(std.Json)
struct Item { id: i64, text: str }

@derive(std.Json)
struct App { draft: str = "", items: Vec<Item> = [], next: i64 = 1 }

const PAGE: str = r#"
<style>
  form, .item { display: flex; gap: 8px; align-items: center; }
  form input, .item span { flex: 1; }
</style>
<h1>{items.length} items</h1>
<form onsubmit="add">
  <input bind="draft" placeholder="New item" autofocus>
  <button type="submit" disabled="{draft == ''}">Add</button>
</form>
<div class="item" each="i in items" key="i.id">
  <span>{i.text}</span>
  <button class="plain" aria-label="Remove {i.text}" onclick="remove({i.id})">Remove</button>
</div>
<p if="!items.length">Nothing yet.</p>
"#

fn on(mut a: App, move e: redraw_ui.Event, mut c: redraw_ui.Ctl) {
    match e.name {
        "add" => {
            a.items.push(Item { id: a.next, text: a.draft.clone() })
            a.next += 1
            a.draft = ""
        }
        "remove" => a.items = [i.clone() for i in a.items if i.id != e.int()],
        "quit" => c.quit(),
        _ => {}
    }
}

pub fn main() -> u8 {
    provide { std.sys.Host, redraw_ui.Desktop } {
        redraw_ui.run(redraw_ui.Window { title: "Hello", w: 420, h: 360 }, PAGE, App {}, on)
    }
}

test "adding and removing" {
    let t = redraw_ui.Tester.new(PAGE, App {})
    assert t.problems() == ""
    t.type_in("input", "Bread", on)
    t.press("enter", on)
    assert t.text("h1") == "1 items"
    t.click(".item button", on)
    assert t.count(".item") == 0
}
```

En la carpeta `hello`, ejecuta `blood pkg lock` una vez para descargar Redraw UI. Después, `blood run hello.main` abre el programa y `blood test` lo prueba. Hay más programas en [`examples/desktop`](https://github.com/DenilsonLab/redraw/tree/main/examples/desktop). Uno que esté dentro de ese repositorio no lleva `source` y se apunta en `workspace.blood`.

## Cómo funciona

1. La página muestra el estado. Nunca cambies la página: cambia el estado en `on`, y la página lo sigue.
2. El estado es un struct con `@derive(std.Json)`, igual que todos los structs que contiene.
3. `on` recibe los eventos en orden. Cuando termina, la página se actualiza y solo se dibuja lo que cambió.
4. La página no tiene cuentas ni funciones. Calcula en Blood lo que muestra y guárdalo en campos, normalmente en una función `refresh` al final de `on`.
5. `on` puede usar servicios, como `needs { std.sys.Fs }`. Mientras trabaja, la ventana no responde, así que hazla breve.

### Guardar en un archivo

Deja `on` sin archivos y envuélvela para la ventana. Guarda solo lo que debe durar, no los diálogos ni los avisos abiertos. Esto funciona con el programa de arriba:

```blood
/// What is kept between runs.
@derive(std.Json)
struct Saved { items: Vec<Item>, next: i64 }

/// In the folder of the person, since a program can start in any folder.
fn data_file() -> str needs { std.sys.Env } { "${std.sys.Env.var("APPDATA") ?? std.sys.Env.var("HOME") ?? "."}/hello.json" }

fn load() -> App needs { std.sys.Fs, std.sys.Env } {
    let a = App {}
    let text: Option<str> = try std.sys.Fs.read_text(data_file())
    let .Some(found) = text else { return a }
    let saved: Option<Saved> = try std.json.decode<Saved>(found)
    match saved {
        .Some(s) => { a.items = s.items.clone(); a.next = s.next }
        // Keep apart a file that can't be read, or the next save would replace it.
        .None => { let _ = try std.sys.Fs.write("${data_file()}.damaged", std.bytes.of_str(found)) }
    }
    a
}

fn on_and_save(mut a: App, move e: redraw_ui.Event, mut c: redraw_ui.Ctl) needs { std.sys.Fs, std.sys.Env } {
    let tick = e.name == "tick"
    on(mut a, move e, mut c)
    if tick { return }
    let wrote = try { std.sys.Fs.write(data_file(), std.bytes.of_str(std.json.encode(Saved { items: a.items.clone(), next: a.next })))?; true } catch { _ => false }
    if !wrote { c.title("Hello (can't save)") }
}
```

En `main`: `redraw_ui.run(window, PAGE, load(), on_and_save)`. Pruébalo con archivos en memoria:

```blood
test "the items are there the next time" {
    provide { std.sys.MemFs, std.sys.Env.Test } {
        let t = redraw_ui.Tester.new(PAGE, load())
        t.type_in("input", "Bread", on_and_save)
        t.press("enter", on_and_save)
        assert load().items[0].text == "Bread"
    }
}
```

### Dejar que la persona elija un archivo

`c.open_file` y `c.save_file` muestran la ventana para elegir un archivo. Solo preguntan: cuando la persona elige, llega el evento que nombraste, y ahí el programa lee o escribe. Si cancela, no llega nada.

```blood
"open" => c.open_file("opened", "txt md"),                // which endings to show; "" is every file
"save" => c.save_file("save_to", "notes.txt", "txt md"),  // it asks before replacing a file
"opened" => {                                             // e.value is the path; e.arg, the name of the file
    let text: Option<str> = try std.sys.Fs.read_text(e.value)
    match text { .Some(t) => a.text = move t, .None => a.error = "Can't read ${e.arg}." }
}
"save_to" => { let _ = try std.sys.Fs.write(e.value, std.bytes.of_str(a.text)) }
"closing" => if a.changed { c.stay(); a.asking = true },  // keep the window open to ask about unsaved changes
```

Estas líneas van en el `match` de `on`, que entonces lleva `needs { std.sys.Fs }`. `examples/desktop/notes` es un editor completo hecho así.

## API de Blood

| | |
|---|---|
| `run(window, html, state, on) -> u8` | Abre la ventana y funciona hasta que se cierra. Devuelve el código de salida para `main` |
| `Window { title, w, h, css, tick_ms }` | Tamaños en píxeles de CSS. `css` es CSS añadido. `tick_ms: 500` envía "tick" dos veces por segundo; 0, nunca |
| `Event { name, arg, value }` | `name(arg)` del atributo; `value` es lo que contiene el control |
| `e.int()` | `arg` como `i64`, o 0 |
| `c.quit()` | Cierra la ventana |
| `c.title("…")` | Cambia el título |
| `c.focus("id")` | Lleva el foco al elemento con ese `id`, después de actualizar la página: puede ser uno que acaba de aparecer |
| `c.copy_text("…")` | Llena el portapapeles |
| `c.open_file("event", "png jpg")` | Deja que la persona elija un archivo. Luego llega `event` con su ruta en `value` y su nombre en `arg` |
| `c.save_file("event", "name.png", "png")` | Lo mismo, para elegir dónde guardar. El programa escribe el archivo |
| `c.stay()` | En el evento "closing", mantiene abierta la ventana |
| `snapshot(html, state, window, scale)` | Un archivo PNG de la página, como `Vec<u8>`. `scale` es un `f32`, como `1.0`. Es la forma de ver un diálogo o cualquier otro estado |

Eventos que llegan solos: `"input"` después de que un `bind` cambie el estado (`arg` es su ruta), `"tick"`, y `"closing"` cuando se cierra la ventana. Termina `match e.name` con `_ => {}`.

## Plantilla

| Escribe | Para |
|---|---|
| `{path.to.field}` | Mostrar un valor, en textos y atributos. `{list.length}` cuenta. Siempre es texto, nunca HTML |
| `{{` y `}}` | Mostrar llaves |
| `if="done"` | Conservar el elemento solo mientras se cumpla la condición |
| `each="x in list"`, `each="x, i in list"` | Repetir el elemento. `i` empieza en 0 |
| `key="x.id"` | Conservar el foco y el desplazamiento de una fila cuando cambia la lista. Úsalo en todo `each` con controles |
| `bind="path"` | Unir un control con un campo del estado, en los dos sentidos |
| `class:name="condition"` | Añadir una clase mientras se cumpla la condición |

Condiciones: `done`, `!done`, `n > 0`, `tab == 'home'`, `a == b`, unidas solo con `&&` o solo con `||`. Sin paréntesis. Los textos y listas vacíos, 0, `false` y null son falsos. Los atributos que se ponen o se quitan llevan una condición entre llaves: `disabled="{n == 0}"`. Son `checked selected disabled hidden open readonly autofocus aria-pressed`.

Una condición compara campos del estado: `if="false"` busca un campo llamado `false`.

La página es un texto en bruto, `r#"…"#`, así que `"#` dentro de ella la termina: no pongas `href="#"` en los enlaces. Ahí `$` es un carácter normal.

Un tamaño que depende del estado va en `style`: `<div style="width: {part.percent}%"></div>`. También sirve una lista de textos: `<option each="c in categories">{c}</option>`, con `categories: Vec<str>`.

Dentro de `each`, `bind` trabaja con el elemento de la lista: `<input bind="x.text">`.

## Eventos

| Atributo | Cuándo |
|---|---|
| `onclick` | Un clic, o Enter y espacio con el foco |
| `oninput` | En cada cambio de un control |
| `onchange` | Al terminar un cambio: Enter, salir del campo, elegir una opción |
| `onsubmit` | En un `<form>`: su botón, o Enter en un campo |
| `onclose` | En un `<dialog>`: Escape, o un clic fuera |

- `onclick="name"` u `onclick="name({x.id})"`. Un argumento como mucho. Una palabra suelta es texto: `onclick="tab(home)"` llega con `e.arg == "home"`.
- Solo se ejecuta el `onclick` más interior. Los eventos no suben.
- `<button type="button">` no envía el formulario en el que está.
- `shortcut="ctrl+s"` hace clic en el elemento con esas teclas, o le da el foco si es un campo de texto. Funciona mientras el elemento está en la página, y un diálogo bloquea los de fuera. También `alt`, `shift`, de `f1` a `f12`, `delete`, `escape`.

## Elementos

- Estructura: `div span p h1`–`h6 section article header footer main nav aside ul ol li table thead tbody tfoot tr th td pre hr br`
- Texto: `a b strong i em u s small code kbd`
- Controles: `button input textarea select option label form fieldset legend progress dialog img`
- Tipos de `input`: `text password number email search tel url checkbox radio range button`

Notas:

- `bind` en una casilla necesita un `bool`. En un número o un deslizador, un número. En los botones de opción y en `<select>`, el campo toma el `value` elegido.
- Un campo de número conserva lo que se está escribiendo, como `1.`; el estado solo cambia cuando es un número del tipo correcto. Por eso, uno vacío conserva el último número: para saber que está vacío, usa `bind` con un texto y conviértelo en número en Blood.
- `<label for="id">`, o una etiqueta alrededor del control.
- `<dialog if="asking" onclose="cancel">` es una ventana modal dentro de la página: existe mientras se cumple la condición. El foco se queda dentro, y empieza en su primer control o en el que tenga `autofocus`. Al cerrarse, vuelve a donde estaba antes.
- `<progress value="{done}" max="100">`.
- `<img src="logo.png" alt="Logo">` lee archivos PNG, desde la carpeta donde se ejecuta el programa.
- `title="…"` es una ayuda emergente. `tabindex="0"` permite que cualquier elemento reciba el foco.
- Hay que cerrar todas las etiquetas, menos `br hr img input`.

### Lectores de pantalla

Los programas funcionan con los lectores de pantalla de Linux (Orca) y Windows (Narrador, NVDA) sin hacer nada, porque HTML dice qué es cada cosa: usa `<button>` y no un `<div>` con `onclick`, de `<h1>` a `<h6>` para los títulos, `<table>` para las tablas y `<label>` para cada campo. Tres atributos dicen lo que HTML no puede:

| Escribe | Para |
|---|---|
| `aria-label="Close"` | Dar nombre a un elemento sin texto, o con un signo como × o un icono. En una lista, di de qué: `aria-label="Delete {i.text}"`. Si falta, `placeholder` da nombre a un campo y `title` a un botón |
| `aria-pressed="{tab == 'home'}"` | Decir si un botón está activado, para pestañas e interruptores |
| `role="alert"` | Leer un texto en voz alta cuando aparece o cambia: un aviso, o un error en un campo |

`t.spoken()` da en una prueba lo que se lee, con un elemento en cada línea, como `button "Save"`.

## CSS

Selectores: `tag .class #id [attr] [attr="x"] *`, descendientes, `>`, listas con comas, y `:hover :active :focus :disabled :checked :root :first-child :last-child :nth-child()`. También `@media (min-width: 600px)` y `max-width`, `--variables` con `var()`, y `!important`.

Unidades: `px % em rem vw vh`. 1 `rem` son 14 px, el tamaño normal del texto. Todas las cajas son `border-box`.

Las propiedades y sus valores. *Longitud* es un número con unidad; *color* es `#3b82f6`, `#3b82f680`, `rgb(59 130 246 / 50%)`, `rgba(59, 130, 246, 0.5)`, `transparent`, `currentcolor`, o un nombre común como `white`, `gray` o `tomato`. No hay `hsl()`.

| Propiedad | Valores |
|---|---|
| `display` | `block inline inline-block flex grid table none` |
| `width height min-width max-width min-height max-height` | Longitud, `auto` |
| `margin padding inset`, cada una también con `-top -right -bottom -left`, menos `inset` | De 1 a 4 longitudes. También un margen automático: `margin: 0 auto` centra. |
| `border`, `border-top`… | `1px solid #ccc`, `none`. Solo `solid`. También `border-width border-style border-color` |
| `border-radius` | De 1 a 4 longitudes |
| `outline`, `outline-offset` | `2px solid red`, `none`; `2px` |
| `box-shadow` | `0 2px 8px rgba(0,0,0,0.2)`, `none`. Solo una, y por fuera |
| `overflow overflow-x overflow-y` | `visible hidden auto scroll` |
| `opacity` | De 0 a 1 |
| `visibility` | `visible hidden` |
| `flex` | `1`, `none`, `1 0 200px`. También `flex-grow flex-shrink flex-basis` |
| `flex-direction`, `flex-wrap` | `row column`; `nowrap wrap` |
| `justify-content` | `flex-start center flex-end space-between space-around space-evenly` |
| `align-items align-self` | `stretch flex-start center flex-end baseline` |
| `gap row-gap column-gap` | Longitud |
| `grid-template-columns` | `200px 1fr auto`, `repeat(3, 1fr)` |
| `grid-column` | `span 2`, `1 / -1` para toda la fila |
| `position` | `static relative absolute fixed sticky` |
| `top right bottom left`, `z-index` | Longitud; un número entero |
| `color background accent-color` | Color |
| `font-family` | Una lista de nombres, `sans-serif serif monospace` |
| `font-size letter-spacing` | Longitud |
| `font-weight`, `font-style` | `normal bold`, o de 100 a 900, negrita desde 600; `normal italic` |
| `line-height` | Un número, o una longitud |
| `text-align` | `left center right` |
| `text-decoration`, `text-transform` | `none underline line-through`; `none uppercase` |
| `white-space`, `text-overflow` | `normal nowrap pre pre-wrap`; `clip ellipsis` |
| `cursor` | `default pointer text move ew-resize ns-resize wait not-allowed` |
| `list-style` | `disc none`. También números, que vienen con `ol` |

Un elemento `sticky` sigue a la vista mientras se desplaza lo que lo contiene. Para conservar la cabecera de una tabla larga, pon la tabla en una caja con `overflow: auto` y una altura, y escribe `th { position: sticky; top: 0; background: var(--surface) }`. Necesita un fondo, o las filas se ven a través de ella.

No se admite: `calc()`, degradados, imágenes de fondo, `float`, `transform`, transiciones ni animaciones.

Atributos: `id class style title hidden tabindex`, `for name value type placeholder maxlength readonly disabled checked selected autofocus min max step rows cols`, `src alt width height`, `colspan`, `open`, `aria-label aria-pressed role`, y los de Plantilla y Eventos. `title` muestra una ayuda.

### El aspecto inicial

Las páginas se ven bien sin CSS. Existen estas clases: `button.primary`, `button.danger`, `button.plain`, y `.dark` en cualquier elemento para el tema oscuro. Para toda la ventana, con un `dark: bool` en el estado, escribe la página dentro de `<body class:dark="dark">…</body>`. Sin eso, la etiqueta `body` no hace falta.

Cambia los colores de toda la página con variables, en `:root`:

```css
:root { --accent: #7c3aed; --radius: 4px; }
```

Las variables son `--bg --surface --text --muted --line --hover --press --accent --accent-hover --on-accent --danger --radius --field --shade`. Úsalas en tu propio CSS, y el tema oscuro funciona solo.

### Distribuciones para copiar

Llenar la ventana, con una lista que se desplaza:

```html
<style>
  body { height: 100vh; margin: 0; display: flex; flex-direction: column; }
  .list { flex: 1; overflow: auto; }
</style>
<header>Title</header>
<div class="list">Rows</div>
<footer>Buttons</footer>
```

Barra lateral y contenido:

```html
<style>
  body { height: 100vh; margin: 0; display: flex; }
  aside { width: 200px; border-right: 1px solid var(--line); }
  main { flex: 1; min-width: 0; overflow: auto; }
</style>
<aside>Menu</aside>
<main>Contents</main>
```

Un formulario en dos columnas:

```html
<style>.fields { display: grid; grid-template-columns: 120px 1fr; gap: 10px; align-items: center; }</style>
<div class="fields">
  <label for="name">Name</label><input id="name">
  <label for="mail">Mail</label><input id="mail" type="email">
</div>
```

## Pruebas

`Tester` ejecuta la página en memoria, sin ventana. Los selectores son los de CSS, y cuenta la primera coincidencia.

| | |
|---|---|
| `Tester.new(PAGE, state)`, `Tester.sized(PAGE, state, window)` | Abre la página |
| `t.problems()` | Los errores de la página, o `""`. Empieza con esto todas las pruebas |
| `t.click("#save", on)` | Hace clic. Se desplaza hasta el elemento si hace falta. Falla si está oculto, tapado o desactivado |
| `t.type_in("#name", "Ana", on)` | Reemplaza el texto de un campo |
| `t.choose("#size", "Large", on)` | Elige una opción de un `<select>`, por su texto o su valor |
| `t.press("ctrl+s", on)` | Pulsa teclas: `enter tab escape space up f5`… |
| `t.send("tick", on)`, `t.send("edit(3)", on)` | Envía un evento por su nombre |
| `t.scroll(x, y, dy)` | Gira la rueda sobre un punto de la página |
| `t.picture()` | Un archivo PNG de la página tal como está, también con un diálogo abierto o una lista desplazada, como `Vec<u8>` |
| `t.pick_file("/a/b.txt", on)` | Responde a `c.open_file` o `c.save_file` como si una persona eligiera esa ruta. Dentro de `provide { std.sys.MemFs }` el programa lee y escribe en memoria. `t.asks_file()` dice si el programa está preguntando |
| `t.text("h1")`, `t.value("#name")` | Lo que muestra un elemento, o lo que contiene un control |
| `t.spoken()` | Lo que un lector de pantalla cuenta de la página |
| `t.count(".row")`, `t.is_visible("dialog")` | Cuántos coinciden, y si se puede ver |
| `t.state`, `t.ctl` | El estado, y lo que se le pidió a la ventana |

El mismo programa funciona en Linux y en Windows. `allow_ffi: true` en el paquete y `redraw_ui.Desktop` en `main` hacen falta siempre: en Windows permiten que la librería llame al sistema, y en Linux no hacen nada. En Windows, los errores de la página van a la consola, o a un cuadro de mensaje si no hay ninguna. Para un programa con su propio icono ahí, añade `windows: Windows { icon: "app.ico" }` a su paquete.

Para ver un diálogo o cualquier otro estado, guarda una imagen desde una prueba, dentro de `provide { std.sys.Host }`: `std.sys.Fs.write("dialog.png", t.picture())?`. Para ver solo la primera página, ejecuta el programa con `REDRAW_UI_SHOT=page.png`: guarda una imagen y termina. `REDRAW_UI_SCALE=2` duplica el tamaño. `REDRAW_UI_SPEAK=0` apaga los lectores de pantalla, y `1` funciona como si siempre hubiera uno abierto, en Windows.

## Errores y sus mensajes

Si la página tiene errores, `run` los escribe con su línea y columna y devuelve 2:

```text
12:6: Unknown attribute "onclik" in <button>. Did you mean "onclick"?
20:3: Unknown property "colr". Did you mean "color"?
```

Los más comunes:

- El estado no compila: a un struct de dentro le falta `@derive(std.Json)`.
- Un campo cambia, pero lo que depende de él no: llama a `refresh` también en los eventos `"input"`.
- Un hijo de un flex es demasiado ancho para su columna: dale `min-width: 0`.
- Una lista no se desplaza: necesita `overflow: auto` y una altura limitada, como en las distribuciones de arriba.
