import { hex, rgba, textSize } from "../redraw.js";
import { glow, sprites } from "./sheet.js";

export const WIDTH = 320;
export const HEIGHT = 192;
const TILE = 16;
const WHITE = hex("#fff4e0");
const SKY = hex("#231d38");

// # ground, o crystal, O crystal under water, ^ spikes, ~ water, s slime, b bat, D door, P start
export const LEVELS = [
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "....................................o.......................",
    "..........................b........###......................",
    "..............oo..........................b....o............",
    "......o...o..####......o...##...##............###...........",
    ".........###..........###.................##................",
    ".P................s...............^^..............s...o..D..",
    "###########..##########~~~~~~~##############...#############",
    "###########..##########~~~O~~~##############...#############",
    "###########..###############################...#############",
  ],
  [
    "................................................................",
    "................................................................",
    "................................o...............................",
    "....................b..o.......###..............................",
    "......................###...........o...b...................o...",
    ".......o......o....................###.........b...........###..",
    "...........#####...##........................o...o...o..........",
    "......###.....................###.......................##......",
    ".P.......s....^^^......s..............^^.................s....D.",
    "############################~~~~~~~########...#...#...##########",
    "############################~~~O~~~########...#...#...##########",
    "###########################################...#...#...##########",
  ],
];

const SPEED = 1.6;
const GRAVITY = 0.25;
const JUMP = 4.6;

const cell = (rows, x, y) => rows[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] ?? ".";
const wet = (rows, x, y) => "~O".includes(cell(rows, x, y));
/** The sides of a level are walls. */
const blocked = (rows, x, y) => x < 0 || x >= rows[0].length * TILE || cell(rows, x, y) === "#";
/** Whether a box touches the ground. No box is larger than a tile, so its corners are enough. */
const hits = (rows, x, y, w, h) =>
  blocked(rows, x, y) || blocked(rows, x + w - 1, y) || blocked(rows, x, y + h - 1) || blocked(rows, x + w - 1, y + h - 1);
const near = (a, b, dx, dy) => Math.abs(a.x - b.x) < dx && Math.abs(a.y - b.y) < dy;

/** The hero is an 8x15 box. `x` and `y` are its top left corner. */
export function newHero(rows) {
  const y = rows.findIndex((row) => row.includes("P"));
  return { x: rows[y].indexOf("P") * TILE + 4, y: y * TILE + 1, vx: 0, vy: 0, grounded: true, left: false, late: 0, early: 0 };
}

/** One step of the hero. Returns false if it was the last one. */
export function moveHero(rows, hero, input) {
  const swimming = wet(rows, hero.x + 4, hero.y + 8);
  const wanted = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * SPEED * (swimming ? 0.7 : 1);
  hero.vx += (wanted - hero.vx) * 0.3;
  if (Math.abs(hero.vx) < 0.05) hero.vx = 0;
  if (wanted) hero.left = wanted < 0;
  // Jumping still works a moment after leaving a ledge, or if pressed a moment before landing.
  hero.late = hero.grounded ? 6 : Math.max(0, hero.late - 1);
  hero.early = input.pressed ? 6 : Math.max(0, hero.early - 1);
  if (hero.early && (hero.late || swimming)) {
    hero.vy = swimming ? -3.4 : -JUMP;
    hero.early = hero.late = 0;
  } else if (hero.vy < -1.5 && !input.jump && !swimming) {
    hero.vy = -1.5;
  }
  hero.vy = Math.min(hero.vy + (swimming ? 0.12 : GRAVITY), swimming ? 1.2 : 5);
  if (hits(rows, hero.x + hero.vx, hero.y, 8, 15)) hero.vx = 0;
  hero.x += hero.vx;
  hero.grounded = false;
  if (hits(rows, hero.x, hero.y + hero.vy, 8, 15)) {
    // Moves up to the edge of the tile.
    const foot = Math.floor((hero.y + hero.vy + 14) / TILE) * TILE - 15;
    const head = Math.ceil((hero.y + hero.vy) / TILE) * TILE;
    hero.grounded = hero.vy > 0;
    hero.y = hero.vy > 0 ? foot : head;
    hero.vy = 0;
  } else {
    hero.y += hero.vy;
  }
  const spiked = [1, 6].some((x) => cell(rows, hero.x + x, hero.y + 14) === "^" && (hero.y + 14) % TILE > 9);
  return !spiked && hero.y < rows.length * TILE;
}

/** What each letter puts in the level. */
export function things(rows) {
  const found = { crystals: [], slimes: [], bats: [], door: null };
  rows.forEach((row, r) => [...row].forEach((letter, c) => {
    const at = { x: c * TILE, y: r * TILE };
    if (letter === "o" || letter === "O") found.crystals.push(at);
    if (letter === "s") found.slimes.push({ ...at, px: at.x, vx: 0.4, flat: 0 });
    if (letter === "b") found.bats.push({ ...at, px: at.x, py: at.y, home: at, phase: c });
    if (letter === "D") found.door = at;
  }));
  return found;
}

export function create(canvas, source) {
  const art = sprites(canvas.image(source));
  const cold = canvas.image(glow(24, [40, 120, 150]));
  const warm = canvas.image(glow(56, [150, 100, 40]));
  const total = LEVELS.reduce((n, rows) => n + things(rows).crystals.length, 0);
  let level, rows, hero, before, crystals, slimes, bats, door, dust, taken, falls, tick, clock, view, viewBefore, fade, over;

  function load(n) {
    level = n;
    rows = LEVELS[n];
    ({ crystals, slimes, bats, door } = things(rows));
    dust = [];
    respawn();
  }

  function respawn() {
    hero = newHero(rows);
    before = { ...hero };
    view = viewBefore = follow();
    fade = 30;
  }

  function restart() {
    taken = falls = tick = clock = 0;
    over = false;
    load(0);
  }

  const follow = () => Math.max(0, Math.min(hero.x + 4 - WIDTH / 2, rows[0].length * TILE - WIDTH));

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2;
      dust.push({ x, y, vx: Math.cos(angle) * (0.6 + (i % 3) * 0.4), vy: Math.sin(angle) - 0.5, life: 30, color });
    }
  }

  function lose() {
    falls++;
    burst(hero.x + 4, hero.y + 8, [224, 72, 77], 16);
    respawn();
  }

  function update(input) {
    tick++;
    dust = dust.filter((d) => --d.life > 0);
    for (const d of dust) {
      d.x += d.vx;
      d.y += d.vy;
      d.vy += 0.05;
    }
    if (fade) fade--;
    if (over) {
      if (input.pressed && !fade) restart();
      return;
    }
    clock++;
    before = { ...hero };
    viewBefore = view;
    const falling = hero.vy;
    if (!moveHero(rows, hero, input)) return lose();
    if (hero.grounded && falling > 3) burst(hero.x + 4, hero.y + 14, [180, 170, 200], 6);
    view += (follow() - view) * 0.15;

    const middle = { x: hero.x - 4, y: hero.y };
    crystals = crystals.filter((c) => {
      if (!near(c, middle, 12, 14)) return true;
      taken++;
      burst(c.x + 8, c.y + 8, [123, 224, 232], 12);
      return false;
    });
    slimes = slimes.filter((s) => !s.flat || --s.flat);
    for (const s of slimes) {
      s.px = s.x;
      if (s.flat) continue;
      const front = s.vx > 0 ? s.x + 15 : s.x;
      const ahead = cell(rows, front + s.vx, s.y + 20);
      if (blocked(rows, front + s.vx, s.y + 8) || ahead !== "#" || cell(rows, front + s.vx, s.y + 8) === "^") s.vx = -s.vx;
      s.x += s.vx;
      if (!near(s, middle, 11, 10)) continue;
      if (hero.vy <= 0 || hero.y > s.y - 2) return lose();
      s.flat = 25;
      hero.vy = -3.6;
      burst(s.x + 8, s.y + 12, [111, 207, 106], 10);
    }
    for (const b of bats) {
      Object.assign(b, { px: b.x, py: b.y });
      b.x = b.home.x + Math.sin(tick / 50 + b.phase) * 40;
      b.y = b.home.y + Math.sin(tick / 23 + b.phase) * 10;
      if (near(b, middle, 10, 9)) return lose();
    }
    if (near(door, middle, 8, 10)) {
      if (level + 1 < LEVELS.length) load(level + 1);
      else {
        over = true;
        fade = 30;
      }
    }
  }

  function draw(ahead) {
    const between = (a, b) => a + (b - a) * ahead;
    const left = Math.floor(between(viewBefore, view));
    canvas.clear(SKY);
    // Two layers of far hills. Being translucent, they get darker where they overlap.
    for (const [speed, base, radius, color] of [[0.2, 150, 60, rgba(90, 70, 140, 0.35)], [0.45, 185, 70, rgba(47, 95, 110, 0.4)]]) {
      for (let i = -1; i < 7; i++) canvas.circle(i * 80 + 40 - ((left * speed) % 80), base + (i & 1) * 8, radius, color);
    }

    canvas.draw(warm, door.x + 8 - 56 - left, door.y + 8 - 56, { add: true, opacity: 0.8 + Math.sin(tick / 20) * 0.2 });
    canvas.draw(art.door, door.x - left, door.y);
    const first = Math.floor(left / TILE);
    for (let r = 0; r < rows.length; r++) {
      for (let c = first; c <= first + WIDTH / TILE; c++) {
        const x = c * TILE - left;
        if (rows[r][c] === "#") canvas.draw(rows[r - 1]?.[c] === "#" ? art.dirt : art.grass, x, r * TILE);
        else if (rows[r][c] === "^") canvas.draw(art.spikes, x, r * TILE);
      }
    }
    for (const c of crystals) {
      const y = c.y + Math.sin(tick / 15 + c.x) * 2;
      canvas.draw(cold, c.x - 16 - left, y - 16, { add: true });
      canvas.draw(art.crystal[(tick >> 4) & 1], c.x - left, y);
    }
    for (const s of slimes) {
      canvas.draw(s.flat ? art.slime[1] : art.slime[(tick >> 4) & 1], between(s.px, s.x) - left, s.y, { flipX: s.vx < 0, opacity: s.flat ? s.flat / 25 : 1 });
    }
    for (const b of bats) canvas.draw(art.bat[(tick >> 3) & 1], between(b.px, b.x) - left, between(b.py, b.y));

    const x = between(before.x, hero.x) - 4 - left;
    const y = between(before.y, hero.y) - 1;
    if (hero.grounded) canvas.rect(x + 3, y + 15, 10, 1, rgba(0, 0, 0, 0.4));
    let pose = art.stand;
    if (!hero.grounded) pose = art.jump;
    else if (Math.abs(hero.vx) > 0.3) pose = art.run[(tick >> 2) & 1];
    canvas.draw(pose, x, y, { flipX: hero.left });

    // Drawn last, so that everything under water takes its color.
    for (let r = 0; r < rows.length; r++) {
      for (let c = first; c <= first + WIDTH / TILE; c++) {
        if (!"~O".includes(rows[r][c] ?? ".")) continue;
        const surface = !"~O".includes(rows[r - 1][c]);
        canvas.draw(surface ? art.waves : art.water, c * TILE - left, r * TILE, { flipX: surface && ((tick >> 5) & 1) === 1 });
      }
    }
    for (const d of dust) canvas.rect(d.x - left, d.y, 2, 2, rgba(...d.color, d.life / 30));

    canvas.rect(0, 0, WIDTH, 15, rgba(0, 0, 0, 0.35));
    canvas.text(`CRYSTALS ${taken}/${total}`, 6, 4, WHITE);
    const right = `LEVEL ${level + 1}   ${time(clock)}`;
    canvas.text(right, WIDTH - 6 - textSize(right).width, 4, WHITE);
    if (fade) canvas.rect(0, 0, WIDTH, HEIGHT, rgba(20, 14, 28, over ? 0.7 * (1 - fade / 30) : fade / 30));
    if (over && !fade) {
      canvas.rect(0, 0, WIDTH, HEIGHT, rgba(20, 14, 28, 0.7));
      centered("YOU MADE IT!", 60, 3);
      centered(`${taken} OF ${total} CRYSTALS   ${falls} FALLS   ${time(clock)}`, 100, 1);
      centered("JUMP TO PLAY AGAIN", 124, 1);
    }
  }

  function centered(words, y, scale) {
    canvas.text(words, (WIDTH - textSize(words, scale).width) / 2, y, WHITE, scale);
  }

  restart();
  return { update, draw, get state() { return { level, hero, crystals, taken, falls, over, slimes, bats }; } };
}

function time(steps) {
  const seconds = Math.floor(steps / 60);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
