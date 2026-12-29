import assert from "node:assert/strict";
import { test } from "node:test";
import { createCanvas, hex, rgb, rgba, textSize } from "../redraw.js";

const RED = rgb(255, 0, 0);
const BLUE = rgb(0, 0, 255);
const BLACK = rgb(0, 0, 0);
const CLEAR = 0;

/** An image from rows of colors. */
const picture = (rows) => ({
  width: rows[0].length,
  height: rows.length,
  data: new Uint8Array(Uint32Array.from(rows.flat()).buffer),
});
const count = (canvas, color) => canvas.pixels.reduce((n, p) => n + (p === color), 0);

/** Each channel within `by` of the expected value. */
function near(color, [r, g, b], by = 2) {
  const got = [color & 255, (color >> 8) & 255, (color >> 16) & 255];
  [r, g, b].forEach((v, i) => assert.ok(Math.abs(got[i] - v) <= by, `${got} is not near ${[r, g, b]}`));
  assert.equal(color >>> 24, 255);
}

test("colors", () => {
  assert.equal(RED, 0xff0000ff);
  assert.equal(hex("#f00"), RED);
  assert.equal(hex("0000ff"), BLUE);
  assert.equal(hex("#11223380"), rgba(0x11, 0x22, 0x33, 128 / 255));
  assert.equal(rgba(1, 2, 3, 1), rgb(1, 2, 3));
  assert.equal(rgba(1, 2, 3, 5), rgb(1, 2, 3));
  assert.equal(rgba(0, 0, 0, NaN), 0);
  assert.throws(() => hex("red"), TypeError);
});

test("a new canvas is black, and clear fills it", async () => {
  const c = await createCanvas(7, 5);
  assert.equal(count(c, BLACK), 35);
  c.clear(RED);
  assert.equal(count(c, RED), 35);
  c.clear(rgba(0, 0, 255, 0.5));
  assert.equal(count(c, BLUE), 35);
});

test("shapes, clipped at every edge", async () => {
  const c = await createCanvas(20, 10);
  c.rect(-3, -3, 5, 5, RED);
  c.rect(18, 8, 50, 50, RED);
  assert.equal(count(c, RED), 8);
  c.clear();
  c.circle(10, 5, 2, RED);
  assert.equal(count(c, RED), 13);
  c.clear();
  c.line(0, 0, 9, 9, RED);
  assert.equal(count(c, RED), 10);
  c.pixel(0, 1, BLUE);
  c.pixel(-1, 1, BLUE);
  assert.equal(count(c, BLUE), 1);
});

test("fractions round down on both sides of 0", async () => {
  const c = await createCanvas(4, 1);
  c.pixel(1.99, 0.5, RED);
  assert.equal(c.pixels[1], RED);
  c.clear();
  c.rect(-0.5, 0, 2, 1, RED);
  assert.deepEqual([...c.pixels], [RED, BLACK, BLACK, BLACK]);
});

test("absurd numbers draw nothing and don't crash", async () => {
  const c = await createCanvas(8, 8);
  const s = c.image(picture([[RED]]));
  for (const bad of [NaN, undefined, 1e300, -1e300, 2 ** 32]) {
    c.pixel(bad, 0, RED);
    c.rect(bad, 0, 3, 3, RED);
    c.circle(bad, 0, 3, RED);
    c.line(bad, 0, bad, 5, RED);
    c.text("A", bad, 0, RED);
    c.draw(s, bad, 0);
  }
  c.rect(0, 0, NaN, 5, RED);
  c.circle(4, 4, -1, RED);
  assert.equal(count(c, BLACK), 64);
  c.rect(-Infinity, 0, Infinity, 1, RED);
});

test("translucent colors mix", async () => {
  const c = await createCanvas(9, 1);
  c.clear(RED);
  c.rect(0, 0, 9, 1, rgba(0, 0, 255, 0.5));
  for (const p of c.pixels) near(p, [127, 0, 128]);
  c.rect(0, 0, 9, 1, rgba(0, 0, 255, 0));
  for (const p of c.pixels) near(p, [127, 0, 128]);
});

test("text: size, lines, accents and spaces", async () => {
  const c = await createCanvas(80, 40);
  c.text("H", 0, 0, RED);
  assert.equal(count(c, RED), 17);
  c.text("  ", 0, 0, BLUE);
  assert.equal(count(c, BLUE), 0);
  c.clear();
  c.text("H\nH", 2, 0, RED, 2);
  assert.equal(count(c, RED), 17 * 4 * 2);
  assert.equal(c.pixels[20 * 80 + 2], RED);
  assert.deepEqual(textSize("HOLA"), { width: 23, height: 7 });
  assert.deepEqual(textSize("Ñ\nAB", 2), { width: 22, height: 34 });
  assert.deepEqual(textSize(""), { width: 0, height: 7 });
  c.clear();
  c.text(42, 0, 0, RED);
  assert.ok(count(c, RED) > 10);
  assert.throws(() => c.text("A", 0, 0, RED, 1.5), RangeError);
});

test("sprites: transparent pixels, flips and clipping", async () => {
  const c = await createCanvas(3, 2);
  const s = c.image(picture([[RED, BLUE], [CLEAR, RED]]));
  c.draw(s, 0, 0);
  assert.deepEqual([...c.pixels], [RED, BLUE, BLACK, BLACK, RED, BLACK]);
  c.clear();
  c.draw(s, 0, 0, { flipX: true });
  assert.deepEqual([...c.pixels], [BLUE, RED, BLACK, RED, BLACK, BLACK]);
  c.clear();
  c.draw(s, 0, 0, { flipY: true });
  assert.deepEqual([...c.pixels], [BLACK, RED, BLACK, RED, BLUE, BLACK]);
  c.clear();
  c.draw(s, -1, 1, { flipX: true });
  assert.deepEqual([...c.pixels], [BLACK, BLACK, BLACK, RED, BLACK, BLACK]);
});

test("sprite sheets: grid, parts and parts of parts", async () => {
  const c = await createCanvas(2, 1);
  const n = (i) => rgb(i, 0, 0);
  // 5 columns: the last one doesn't fill a 2x2 piece, so it is left out.
  const sheet = c.image(picture([0, 1, 2, 3].map((y) => [0, 1, 2, 3, 4].map((x) => n(y * 5 + x + 1)))));
  const pieces = sheet.grid(2, 2);
  assert.equal(pieces.length, 4);
  c.draw(pieces[3], 0, 0);
  assert.deepEqual([...c.pixels], [n(13), n(14)]);
  c.draw(sheet.part(1, 1, 3, 3).part(1, 1, 2, 1), 0, 0);
  assert.deepEqual([...c.pixels], [n(13), n(14)]);
  assert.throws(() => sheet.part(4, 0, 2, 1), RangeError);
  assert.throws(() => sheet.part(0.5, 0, 1, 1), RangeError);
  assert.throws(() => sheet.grid(9, 9), RangeError);
});

test("half transparent images, opacity and added light", async () => {
  const c = await createCanvas(6, 1);
  const soft = c.image(picture([Array(6).fill(rgba(0, 0, 255, 0.5))]));
  const solid = c.image(picture([Array(6).fill(BLUE)]));
  c.clear(RED);
  c.draw(soft, 0, 0);
  for (const p of c.pixels) near(p, [127, 0, 128]);
  c.clear(RED);
  c.draw(solid, 0, 0, { opacity: 0.25 });
  for (const p of c.pixels) near(p, [191, 0, 64]);
  c.clear(RED);
  c.draw(solid, 0, 0, { opacity: 0 });
  assert.equal(count(c, RED), 6);
  c.draw(solid, 0, 0, { add: true });
  assert.equal(count(c, rgb(255, 0, 255)), 6);
  c.draw(solid, 0, 0, { add: true });
  assert.equal(count(c, rgb(255, 0, 255)), 6);
});

test("the canvas survives when memory grows", async () => {
  const c = await createCanvas(64, 64);
  c.clear(RED);
  const before = c.pixels;
  const big = c.image({ width: 3000, height: 2000, data: new Uint8ClampedArray(3000 * 2000 * 4).fill(255) });
  assert.notEqual(c.pixels, before);
  assert.equal(count(c, RED), 4096);
  c.draw(big, -1000, -1000);
  assert.equal(count(c, rgb(255, 255, 255)), 4096);
});

test("freed memory is used again", async () => {
  const c = await createCanvas(4, 4);
  const source = { width: 1000, height: 1000, data: new Uint8Array(4e6) };
  const first = c.image(source);
  const piece = first.part(0, 0, 1, 1);
  first.free();
  first.free();
  assert.throws(() => c.draw(piece, 0, 0), /freed/);
  c.image(source).free();
  const size = c.pixels.buffer.byteLength;
  for (let i = 0; i < 50; i++) c.image(source).free();
  assert.equal(c.pixels.buffer.byteLength, size);
});

test("mistakes get a clear error", async () => {
  await assert.rejects(createCanvas(0, 5), RangeError);
  await assert.rejects(createCanvas(5.5, 5), RangeError);
  const a = await createCanvas(4, 4);
  const b = await createCanvas(4, 4);
  assert.throws(() => a.image({ width: 2, height: 2, data: new Uint8Array(3) }), TypeError);
  assert.throws(() => a.draw(b.image(picture([[RED]])), 0, 0), /another canvas/);
  assert.throws(() => a.show(), /target/);
});
