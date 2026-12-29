import { rgb, rgba } from "../redraw.js";

const RED = rgb(224, 72, 77);
const SOFT = rgba(224, 72, 77, 0.5);

/** A `size` x `size` image, with holes if `solid` or with every transparency if not. */
function picture(size, solid) {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) data.set([i * 7, i * 13, 255 - i, solid ? (i % 5 ? 255 : 0) : i * 37], i * 4);
  return { width: size, height: size, data };
}

/** What to measure. Each entry prepares a canvas and returns how to draw at (x, y). */
export const SCENES = [
  ["Clear 640x360", 3000, (c) => () => c.clear(RED)],
  ["Rectangle 16x16", 60000, (c) => (x, y) => c.rect(x, y, 16, 16, RED)],
  ["Rectangle 64x64", 20000, (c) => (x, y) => c.rect(x, y, 64, 64, RED)],
  ["Translucent rectangle 64x64", 8000, (c) => (x, y) => c.rect(x, y, 64, 64, SOFT)],
  ["Circle 32 px wide", 30000, (c) => (x, y) => c.circle(x, y, 16, RED)],
  ...[["Sprite 16x16", 16, true, {}], ["Sprite 64x64", 64, true, {}], ["Half transparent sprite 16x16", 16, false, {}],
    ["Half transparent sprite 64x64", 64, false, {}], ["Sprite 16x16, with opacity", 16, true, { opacity: 0.5 }],
    ["Sprite 16x16, added light", 16, true, { add: true }]].map(([name, size, solid, options]) => [
    name, size > 16 ? 5000 : 40000, (c) => {
      const image = c.image(picture(size, solid));
      return (x, y) => c.draw(image, x, y, options);
    }]),
  ["Rectangle 1x1", 100000, (c) => (x, y) => c.rect(x, y, 1, 1, RED)],
];
