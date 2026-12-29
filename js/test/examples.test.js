import assert from "node:assert/strict";
import { test } from "node:test";
import { createCanvas } from "../redraw.js";
import * as cave from "../examples/cave.js";
import * as fireflies from "../examples/fireflies.js";
import { drawSheet } from "../examples/make-sheet.js";

const IDLE = { left: false, right: false, up: false, down: false, jump: false, pressed: false, pointer: null };

/** Tries every way to move, eight steps at a time, and returns the tiles the hero can touch. */
function explore(rows) {
  const moves = [];
  for (const way of [{}, { left: true }, { right: true }]) for (const jump of [false, true]) moves.push({ ...IDLE, ...way, jump });
  const seen = new Set();
  const touched = new Set();
  const queue = [cave.newHero(rows)];
  while (queue.length) {
    const from = queue.pop();
    for (const move of moves) {
      const hero = { ...from };
      let alive = true;
      for (let i = 0; i < 8 && alive; i++) {
        alive = cave.moveHero(rows, hero, { ...move, pressed: move.jump && i === 0 });
        if (alive) touched.add(`${Math.floor((hero.x + 4) / 16)},${Math.floor((hero.y + 8) / 16)}`);
      }
      if (!alive) continue;
      const key = [hero.x / 4, hero.y / 4, hero.vy, hero.vx, hero.late > 0].map((v) => Math.round(Number(v))).join();
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(hero);
    }
  }
  return touched;
}

cave.LEVELS.forEach((rows, n) => {
  test(`Crystal Cave ${n + 1}: the door and every crystal can be reached`, () => {
    assert.ok(rows.every((row) => row.length === rows[0].length));
    const touched = explore(rows);
    const { crystals, door } = cave.things(rows);
    for (const { x, y } of [...crystals, door]) assert.ok(touched.has(`${x / 16},${y / 16}`), `nobody gets to column ${x / 16}, row ${y / 16}`);
  });
});

test("Crystal Cave runs for a minute with any input", async () => {
  const game = cave.create(await createCanvas(cave.WIDTH, cave.HEIGHT), drawSheet());
  let seed = 3;
  const input = { ...IDLE };
  for (let i = 0; i < 3600; i++) {
    if (i % 12 === 0) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      input.right = seed >>> 30 > 0;
      input.left = !input.right;
      input.jump = input.pressed = (seed >>> 28) % 4 > 1;
    }
    game.update(input);
    input.pressed = false;
    if (i % 3 === 0) game.draw(0.5);
  }
  assert.ok(game.state.taken > 0);
});

/** Walks to the closest firefly, stepping aside if a tree is in the way. */
function walker() {
  let stuck = 0;
  let last = { x: 0, y: 0 };
  return ({ hero, flies }) => {
    const goal = flies.reduce((a, b) => (Math.hypot(a.x - hero.x, a.y - hero.y) < Math.hypot(b.x - hero.x, b.y - hero.y) ? a : b));
    if (Math.hypot(hero.x - last.x, hero.y - last.y) < 0.8) stuck = 25;
    last = { x: hero.x, y: hero.y };
    let x = goal.x - hero.x;
    let y = goal.y - hero.y;
    if (stuck && stuck--) [x, y] = stuck > 12 ? [-y, x] : [y, -x];
    const side = Math.hypot(x, y) * 0.38;
    return { ...IDLE, left: x < -side, right: x > side, up: y < -side, down: y > side };
  };
}

test("Fireflies can be won, and standing still loses", async () => {
  const canvas = await createCanvas(fireflies.WIDTH, fireflies.HEIGHT);
  const sheet = drawSheet();
  const start = (seed) => {
    const game = fireflies.create(canvas, sheet, seed);
    for (let i = 0; i < 32; i++) game.update({ ...IDLE, pressed: true });
    assert.equal(game.state.phase, "play");
    assert.equal(game.state.flies.length, 20);
    return game;
  };
  const caught = [];
  for (let seed = 1; seed <= 20; seed++) {
    const game = start(seed);
    const walk = walker();
    for (let i = 0; i < 10000 && game.state.phase === "play"; i++) {
      game.update(walk(game.state));
      if (i % 20 === 0) game.draw(0.5);
    }
    caught.push(game.state.caught);
  }
  // This walker ignores the ghosts. Someone who dodges them does better.
  assert.ok(caught.some((n) => n === 20), `caught ${caught}`);
  const idle = start(1);
  for (let i = 0; i < 2000; i++) idle.update(IDLE);
  assert.equal(idle.state.phase, "lost");
});
