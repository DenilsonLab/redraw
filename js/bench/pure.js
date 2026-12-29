// The same drawings in plain JavaScript, to compare. It is written to be fast: it clips before
// looping, works on two channels at a time and keeps every number a 32-bit integer.

const widen = (alpha) => alpha + (alpha >> 7);
const fade = (c, by) =>
  (Math.imul((c >>> 8) & 0xff00ff, by) & 0xff00ff00) | ((Math.imul(c & 0xff00ff, by) >>> 8) & 0xff00ff);
const over = (old, soft) => 0xff000000 | ((soft & 0xffffff) + (fade(old, 256 - widen(soft >>> 24)) & 0xffffff));
const premultiplied = (c) => (c & 0xff000000) | (fade(c, widen(c >>> 24)) & 0xffffff);

/** Adds four channels, each stopping at 255. */
function add(a, b) {
  let rb = (a & 0xff00ff) + (b & 0xff00ff);
  let ag = ((a >>> 8) & 0xff00ff) + ((b >>> 8) & 0xff00ff);
  let full = rb & 0x1000100;
  rb = (rb | (full - (full >>> 8))) & 0xff00ff;
  full = ag & 0x1000100;
  ag = (ag | (full - (full >>> 8))) & 0xff00ff;
  return (ag << 8) | rb;
}

export class PureCanvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Int32Array(width * height).fill(0xff000000);
  }

  clear(color) {
    this.pixels.fill(color | 0xff000000);
  }

  #span(from, to, color) {
    const { pixels } = this;
    if (color >>> 24 === 255) {
      // `fill` is faster on long rows, and a loop on short ones.
      if (to - from > 48) pixels.fill(color, from, to);
      else for (let i = from; i < to; i++) pixels[i] = color;
    } else {
      const soft = premultiplied(color);
      for (let i = from; i < to; i++) pixels[i] = over(pixels[i], soft);
    }
  }

  rect(x, y, width, height, color) {
    x = Math.floor(x);
    y = Math.floor(y);
    const left = Math.max(x, 0);
    const right = Math.min(x + width, this.width);
    const bottom = Math.min(y + height, this.height);
    if (left >= right) return;
    for (let r = Math.max(y, 0); r < bottom; r++) this.#span(r * this.width + left, r * this.width + right, color | 0);
  }

  circle(cx, cy, radius, color) {
    cx = Math.floor(cx);
    cy = Math.floor(cy);
    let half = radius;
    for (let dy = 0; dy <= radius; dy++) {
      while (half * half + dy * dy > radius * radius) half--;
      const left = Math.max(cx - half, 0);
      const right = Math.min(cx + half + 1, this.width);
      if (left >= right) continue;
      const above = cy - dy;
      const below = cy + dy;
      if (above >= 0 && above < this.height) this.#span(above * this.width + left, above * this.width + right, color | 0);
      if (dy && below >= 0 && below < this.height) this.#span(below * this.width + left, below * this.width + right, color | 0);
    }
  }

  image({ width, height, data }) {
    const pixels = new Int32Array(data.slice().buffer);
    const solid = pixels.every((c) => c >>> 24 === 0 || c >>> 24 === 255);
    return { width, height, solid, pixels: pixels.map(premultiplied) };
  }

  draw(image, x, y, { opacity = 1, add: light = false } = {}) {
    x = Math.floor(x);
    y = Math.floor(y);
    const left = Math.max(x, 0);
    const right = Math.min(x + image.width, this.width);
    const bottom = Math.min(y + image.height, this.height);
    const by = widen(Math.round(opacity * 255));
    const from = image.pixels;
    const to = this.pixels;
    for (let r = Math.max(y, 0); r < bottom; r++) {
      let at = r * this.width + left;
      const end = r * this.width + right;
      let i = (r - y) * image.width + left - x;
      if (light) {
        for (; at < end; at++, i++) to[at] = add(to[at], by === 256 ? from[i] : fade(from[i], by));
      } else if (by !== 256) {
        for (; at < end; at++, i++) to[at] = over(to[at], fade(from[i], by));
      } else if (image.solid) {
        for (; at < end; at++, i++) if (from[i] !== 0) to[at] = from[i];
      } else {
        for (; at < end; at++, i++) to[at] = over(to[at], from[i]);
      }
    }
  }
}
