// Times redraw against the per-pixel version. Usage: node bench/drawing/run.mjs (after build.sh)
import { readFileSync } from "node:fs";
const bytes = readFileSync(new URL("../../web/bench.wasm", import.meta.url));
const { instance } = await WebAssembly.instantiate(bytes, {});
const e = instance.exports;
e.__wasm_call_ctors?.();
const W = 640, H = 360, N = W * H;
const px = e.blood_alloc(N * 4, 16) >>> 0;
const img = e.blood_alloc(64 * 64 * 4, 16) >>> 0;
if (!px || !img) throw Error("out of memory");
const tests = [
  ["clear 640x360", 0, 16, 200], ["rect 4x4", 1, 4, 20000], ["rect 16x16", 1, 16, 20000], ["rect 64x64", 1, 64, 5000],
  ["circle 8 px", 2, 8, 20000], ["circle 32 px", 2, 32, 10000], ["line up to 64 px", 3, 64, 20000],
  ["sprite 16x16", 4, 16, 20000], ["sprite_flip 16x16", 5, 16, 20000], ["text, 12 characters, scale 1", 6, 4, 5000],
  ["text, 12 characters, scale 3", 6, 16, 5000], ["image with alpha, 16x16", 7, 16, 20000], ["image with alpha and opacity, 16x16", 8, 16, 20000], ["translucent rect 16x16", 11, 16, 20000],
  ["sprite_add 8x8", 12, 8, 20000], ["sprite_add 16x16", 12, 16, 20000],
];
// Alternates both versions and keeps the median, so a hiccup of the machine doesn't decide.
const time = (kind, size, count, fast) => {
  const t = performance.now();
  e.bench_draw(px, N, BigInt(W), BigInt(H), img, size * size, BigInt(size), kind, count, fast, 1);
  return (performance.now() - t) * 1e6 / count;
};
const median = a => a.sort((x, y) => x - y)[a.length >> 1];
console.log("| Operation | Per pixel | Redraw | Speedup |\n|---|---:|---:|---:|");
for (const [name, kind, size, count] of tests) {
  e.bench_dot(img, size * size, BigInt(size));
  for (let i = 0; i < 5; i++) { time(kind, size, count, 0); time(kind, size, count, 1); }
  const slow = [], fast = [];
  for (let i = 0; i < 21; i++) { slow.push(time(kind, size, count, 0)); fast.push(time(kind, size, count, 1)); }
  const a = median(slow), b = median(fast);
  console.log(`| ${name} | ${a.toFixed(0)} ns | ${b.toFixed(0)} ns | ${(a / b).toFixed(1)}x |`);
}
