import assert from "node:assert/strict";
import { test } from "node:test";
import { createCanvas } from "../redraw.js";
import { PureCanvas } from "../bench/pure.js";
import { SCENES } from "../bench/scenes.js";

for (const [name, , prepare] of SCENES) {
  test(`plain JavaScript draws the same: ${name}`, async () => {
    const fast = await createCanvas(90, 50);
    const pure = new PureCanvas(90, 50);
    const [a, b] = [prepare(fast), prepare(pure)];
    for (const c of [fast, pure]) c.rect(20, 10, 40, 30, 0xff40c080);
    for (let i = 0; i < 60; i++) {
      const [x, y] = [((i * 37) % 160) - 65.5, ((i * 23) % 120) - 65.5];
      a(x, y);
      b(x, y);
    }
    assert.deepEqual(fast.pixels, new Uint32Array(pure.pixels.buffer));
  });
}
