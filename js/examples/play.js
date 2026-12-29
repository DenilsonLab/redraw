import { createCanvas, loadImage } from "../redraw.js";

const STEP = 1000 / 60;
const KEYS = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up",
  ArrowDown: "down", KeyS: "down", Space: "jump", KeyZ: "jump", Enter: "jump",
};

/**
 * Runs a game. It moves 60 times per second on any screen, and `draw` gets how far the next step
 * is, from 0 to 1, to place things in between.
 */
export async function play(create, width, height) {
  const target = document.querySelector("canvas");
  const status = document.querySelector("#status");
  try {
    const [canvas, sheet] = await Promise.all([
      createCanvas(width, height, { target }),
      loadImage(new URL("sheet.png", import.meta.url)),
    ]);
    const game = create(canvas, sheet);
    const input = listen(target, width, height);
    const time = document.querySelector("#time");
    let last = performance.now();
    let behind = 0;
    let spent = 0;
    let frames = 0;
    const frame = (now) => {
      requestAnimationFrame(frame);
      behind = Math.min(behind + Math.max(0, now - last), STEP * 5);
      last = now;
      const start = performance.now();
      while (behind >= STEP) {
        game.update(input);
        input.pressed = false;
        behind -= STEP;
      }
      game.draw(behind / STEP);
      canvas.show();
      spent += performance.now() - start;
      if (++frames === 60) {
        time.textContent = `${(spent / frames).toFixed(2)} ms`;
        spent = frames = 0;
      }
    };
    status.textContent = "";
    requestAnimationFrame(frame);
  } catch (error) {
    status.textContent = "The game could not start. Open it from a web server, in a recent browser.";
    throw error;
  }
}

/** `pressed` is true for one step after pressing jump. `pointer` is where the canvas is touched. */
function listen(target, width, height) {
  const input = { left: false, right: false, up: false, down: false, jump: false, pressed: false, pointer: null };
  const set = (action, down) => {
    if (action === "jump" && down && !input.jump) input.pressed = true;
    input[action] = down;
  };
  const release = () => {
    for (const action of ["left", "right", "up", "down", "jump"]) input[action] = false;
    input.pointer = null;
  };
  const key = (event) => {
    const action = KEYS[event.code];
    // Buttons and links keep their own keys.
    if (!action || event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.("a, button")) return;
    event.preventDefault();
    if (!event.repeat) set(action, event.type === "keydown");
  };
  addEventListener("keydown", key);
  addEventListener("keyup", key);
  addEventListener("blur", release);
  const move = (event) => {
    const box = target.getBoundingClientRect();
    input.pointer = { x: ((event.clientX - box.left) / box.width) * width, y: ((event.clientY - box.top) / box.height) * height };
  };
  target.addEventListener("pointerdown", (event) => {
    target.setPointerCapture(event.pointerId);
    input.pressed = true;
    move(event);
  });
  target.addEventListener("pointermove", (event) => { if (input.pointer) move(event); });
  for (const name of ["pointerup", "pointercancel"]) target.addEventListener(name, () => { input.pointer = null; });
  for (const button of document.querySelectorAll("[data-key]")) {
    const { key: action } = button.dataset;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      set(action, true);
    });
    for (const name of ["pointerup", "pointercancel"]) button.addEventListener(name, () => set(action, false));
  }
  return input;
}
