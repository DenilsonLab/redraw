// Compares redraw2d with the plain JavaScript of pure.js. Run it with `npm run bench`.
import { createCanvas } from "../redraw.js";
import { PureCanvas } from "./pure.js";
import { SCENES } from "./scenes.js";

const WIDTH = 640;
const HEIGHT = 360;
const ROUNDS = 25;
const xs = Float64Array.from({ length: 1024 }, () => Math.random() * (WIDTH + 32) - 32);
const ys = Float64Array.from({ length: 1024 }, () => Math.random() * (HEIGHT + 32) - 32);

function time(draw, times) {
  const start = performance.now();
  for (let i = 0; i < times; i++) draw(xs[i & 1023], ys[i & 1023]);
  return ((performance.now() - start) * 1e6) / times;
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];

console.log("| Drawing | Plain JavaScript | redraw2d | Speedup |\n|---|---:|---:|---:|");
for (const [name, times, prepare] of SCENES) {
  const pure = prepare(new PureCanvas(WIDTH, HEIGHT));
  const fast = prepare(await createCanvas(WIDTH, HEIGHT));
  const spent = [[], []];
  // They take turns, so a busy moment of the computer affects both. The first rounds only warm up.
  for (let round = -5; round < ROUNDS; round++) {
    const pair = [time(pure, times), time(fast, times)];
    if (round >= 0) pair.forEach((ns, i) => spent[i].push(ns));
  }
  const [a, b] = spent.map(middle);
  console.log(`| ${name} | ${Math.round(a)} ns | ${Math.round(b)} ns | ${(a / b).toFixed(1)}x |`);
}
