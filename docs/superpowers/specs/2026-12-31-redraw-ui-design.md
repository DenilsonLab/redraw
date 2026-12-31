# Redraw UI: ventanas de escritorio en Blood con HTML y CSS

## Intención
Que un programador de Blood (o un LLM que programa por él) cree una aplicación de escritorio escribiendo HTML, CSS y una función. Debe ser práctica, fácil y **propia de verdad**: la librería contiene el motor, no envuelve el de otro.

## Objetivos
- Un paquete, `redraw_ui`, que dibuja con `redraw`. Primero Linux; después Windows, con las funciones del propio sistema.
- Propio: lector de HTML y CSS, cálculo de estilos, layout, fuentes TrueType, dibujo, controles y conexión con la ventana.
- Del exterior solo: Blood y su biblioteca estándar, y el sistema operativo.
- Rápida: tras cada cambio solo se vuelven a dibujar las zonas distintas.
- Se puede probar sin pantalla y guardar una captura PNG.

## Fuera de alcance
JavaScript, páginas web de Internet, animaciones CSS, lectores de pantalla, texto de derecha a izquierda, macOS.

**Sería un fracaso** que hiciera falta instalar un navegador, GTK, Qt o SDL, o que un CSS no compatible se ignorara en silencio.

## Cómo se usa
El estado es un `struct` con `@derive(std.Json)`. El HTML lo muestra con `{campo}`, `if="..."`, `each="x in lista"` y `bind="campo"`. `onclick="nombre({x.id})"` llama a la función del programa con un `Event`.

## Enfoques considerados
1. **Motor propio sobre Redraw (elegido).** Más trabajo, pero nada que instalar y todo es nuestro.
2. Incrustar un navegador (WebKit, WebView2). Rápido de hacer; no sería propio.
3. Montarlo sobre `ui` de Blood. Hereda `wgpu-native`, Vulkan y sus paquetes.

El usuario eligió el 1, con Linux primero y Windows después.

## Decisiones
- **Ventana en Linux:** protocolo X11 por su socket, sin `libX11`. En Wayland funciona a través de XWayland.
- **Límite entre motor y sistema:** `Page` no sabe nada de ventanas: recibe entradas y entrega píxeles. Windows será otro archivo junto a `x11.blood`.
- **Repintado:** el árbol se recalcula al cambiar el estado. Se comparan las listas de dibujo anterior y nueva, y solo se pintan las diferencias.
- **Errores:** con línea, columna y sugerencia. El programa no abre la ventana si el HTML o el CSS tienen errores.
- **Fuentes:** las TrueType instaladas en el sistema; si no hay, la de Redraw.

## Windows, added after the Linux version

- `win.blood` calls `user32`, `gdi32` and `kernel32` from Blood, with no C code. `main` provides `redraw_ui.Desktop` for it.
- All messages are read from the queue, so there is no window function of our own. Size, scale and closing are looked up after each batch, because Windows tells them only to that function.
- The library drags the borders itself. The default function of Windows would keep the program stopped until the button goes up.
- Tested with Wine 9: typing, Alt Gr, dead keys, clipboard, borders, maximize, minimize, 150 % scale, closing.
