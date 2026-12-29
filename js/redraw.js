import wasm from "./wasm.js";

// A letter is 5x7 pixels with one of space. The same numbers as `redraw/text.blood`.
const LETTER = 6;
const LINE = 10;
const DEFAULTS = Object.freeze({});
let compiled;

/** Opaque color. Each channel goes from 0 to 255. */
export const rgb = (r, g, b) => (0xff000000 | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;

/** Translucent color. `a` goes from 0, invisible, to 1, opaque. */
export const rgba = (r, g, b, a) => ((rgb(r, g, b) & 0xffffff) | (byte(a) << 24)) >>> 0;

/** Color from "#rgb", "#rrggbb" or "#rrggbbaa". */
export function hex(text) {
  let digits = /^#?([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.exec(text)?.[1];
  if (!digits) throw new TypeError(`Not a color: ${text}`);
  if (digits.length === 3) digits = digits.replace(/./g, "$&$&");
  const n = parseInt(digits.padEnd(8, "f"), 16);
  return ((n >>> 24) | ((n >>> 8) & 0xff00) | ((n & 0xff00) << 8) | (n << 24)) >>> 0;
}

/** Size of a text in pixels, without the empty space after its last letter. */
export function textSize(words, scale = 1) {
  const lines = String(words).split("\n").map((line) => [...line].length);
  return {
    width: Math.max(0, Math.max(...lines) * LETTER - 1) * scale,
    height: (lines.length * LINE - 3) * scale,
  };
}

/** Downloads and decodes a PNG, WebP, JPEG... for `canvas.image`. Browsers only. */
export async function loadImage(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`Could not load ${url}: ${reply.status}`);
  const bitmap = await createImageBitmap(await reply.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const { width, height } = bitmap;
  const surface = typeof OffscreenCanvas === "undefined"
    ? Object.assign(document.createElement("canvas"), { width, height })
    : new OffscreenCanvas(width, height);
  const context = surface.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return context.getImageData(0, 0, width, height);
}

/**
 * Creates a canvas of `width` x `height` pixels. With `target`, a <canvas> element or an
 * OffscreenCanvas, `show()` puts the pixels on it.
 */
export async function createCanvas(width, height, { target } = {}) {
  for (const n of [width, height]) {
    if (!Number.isInteger(n) || n < 1 || n > 16384) throw new RangeError(`Canvas size must be a whole number from 1 to 16384, not ${n}`);
  }
  compiled ??= WebAssembly.compile(Uint8Array.from(atob(wasm), (c) => c.charCodeAt(0)));
  const { exports } = await WebAssembly.instantiate(await compiled, {});
  exports.__wasm_call_ctors?.();
  return new Canvas(exports, width, height, target);
}

/** An image, or a part of one. Parts share the pixels of the image, so they take no extra memory. */
class Sprite {
  constructor(source, x, y, width, height) {
    this.source = source;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  /** A piece of this sprite. */
  part(x, y, width, height) {
    const whole = [x, y, width, height].every(Number.isInteger);
    if (!whole || x < 0 || y < 0 || width < 1 || height < 1 || x + width > this.width || y + height > this.height) {
      throw new RangeError(`Part ${width}x${height} at (${x}, ${y}) doesn't fit in a ${this.width}x${this.height} image`);
    }
    return new Sprite(this.source, this.x + x, this.y + y, width, height);
  }

  /** Splits a sprite sheet into pieces of the same size: left to right, then top to bottom. */
  grid(width, height) {
    const pieces = [];
    for (let y = 0; y + height <= this.height; y += height) {
      for (let x = 0; x + width <= this.width; x += width) pieces.push(this.part(x, y, width, height));
    }
    if (!pieces.length) throw new RangeError(`No ${width}x${height} piece fits in a ${this.width}x${this.height} image`);
    return pieces;
  }

  /** Gives back the memory of the whole image. None of its parts can be drawn afterwards. */
  free() {
    const { source } = this;
    if (source.at) source.wasm.blood_free(source.at, source.length * 4);
    source.at = 0;
  }
}

class Canvas {
  #wasm;
  #at;
  #length;
  #view;
  #image;
  #context;

  constructor(exports, width, height, target) {
    this.#wasm = exports;
    this.width = width;
    this.height = height;
    this.#length = width * height;
    this.#at = reserve(exports, this.#length);
    this.clear(rgb(0, 0, 0));
    if (target) {
      target.width = width;
      target.height = height;
      // Without alpha the browser doesn't have to mix the canvas with the page.
      this.#context = target.getContext("2d", { alpha: false });
      if (!this.#context) throw new Error("The target already has another kind of context");
    }
  }

  /**
   * The pixels, one color per number, row by row. Read this again after creating an image:
   * WebAssembly may have moved its memory.
   */
  get pixels() {
    const { buffer } = this.#wasm.memory;
    if (this.#view?.buffer !== buffer) {
      this.#view = new Uint32Array(buffer, this.#at, this.#length);
      this.#image = undefined;
    }
    return this.#view;
  }

  /** Fills the canvas. */
  clear(color = 0xff000000) {
    this.#wasm.redraw_clear(this.#at, this.#length, color);
  }

  pixel(x, y, color) {
    this.#wasm.redraw_pixel(this.#at, this.#length, this.width, this.height, x, y, color);
  }

  rect(x, y, width, height, color) {
    this.#wasm.redraw_rect(this.#at, this.#length, this.width, this.height, x, y, width, height, color);
  }

  circle(x, y, radius, color) {
    this.#wasm.redraw_circle(this.#at, this.#length, this.width, this.height, x, y, radius, color);
  }

  line(x1, y1, x2, y2, color) {
    this.#wasm.redraw_line(this.#at, this.#length, this.width, this.height, x1, y1, x2, y2, color);
  }

  /** Writes text with its top left corner at (x, y). "\n" starts a new line. */
  text(words, x, y, color, scale = 1) {
    if (!Number.isInteger(scale) || scale < 1 || scale > 1000) throw new RangeError(`Text scale must be a whole number from 1 to 1000, not ${scale}`);
    let left = x;
    let top = y;
    for (const letter of String(words)) {
      if (letter === "\n") {
        left = x;
        top += LINE * scale;
      } else {
        if (letter !== " ") {
          this.#wasm.redraw_letter(this.#at, this.#length, this.width, this.height, left, top, scale, letter.codePointAt(0), color);
        }
        left += LETTER * scale;
      }
    }
  }

  /** Copies an ImageData, or anything with `width`, `height` and RGBA `data`, to draw it later. */
  image({ width, height, data }) {
    const length = width * height;
    if (!Number.isInteger(length) || length < 1 || data?.byteLength !== length * 4) {
      throw new TypeError("An image needs `width`, `height` and `data` with 4 bytes per pixel");
    }
    const wasm = this.#wasm;
    const at = reserve(wasm, length);
    new Uint8Array(wasm.memory.buffer, at, length * 4).set(new Uint8Array(data.buffer, data.byteOffset, length * 4));
    const solid = wasm.redraw_prepare(at, length) === 1;
    return new Sprite({ wasm, at, length, stride: width, solid }, 0, 0, width, height);
  }

  /**
   * Draws a sprite with its top left corner at (x, y). `opacity` goes from 0 to 1. `add` adds
   * light instead of covering.
   */
  draw(sprite, x, y, { flipX = false, flipY = false, opacity = 1, add = false } = DEFAULTS) {
    const { source } = sprite;
    if (source.wasm !== this.#wasm) throw new Error("This sprite belongs to another canvas");
    if (!source.at) throw new Error("This sprite was freed");
    const alpha = opacity === 1 ? 255 : byte(opacity);
    // Mixing is only needed if something is half transparent.
    const blend = add ? 2 : source.solid && alpha === 255 ? 0 : 1;
    this.#wasm.redraw_image(
      this.#at, this.#length, this.width, this.height, x, y,
      source.at, source.length, source.stride, sprite.x, sprite.y, sprite.width, sprite.height,
      blend, (flipX ? 1 : 0) | (flipY ? 2 : 0), alpha,
    );
  }

  /** Puts the pixels on the target. */
  show() {
    if (!this.#context) throw new Error("Pass a `target` to createCanvas to use show()");
    const { pixels } = this;
    this.#image ??= new ImageData(new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength), this.width, this.height);
    this.#context.putImageData(this.#image, 0, 0);
  }
}

function byte(part) {
  return part > 0 ? Math.round(Math.min(part, 1) * 255) : 0;
}

function reserve(wasm, length) {
  const at = wasm.blood_alloc(length * 4, 16) >>> 0;
  if (!at) throw new RangeError("Not enough memory");
  return at;
}
