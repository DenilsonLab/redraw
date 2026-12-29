import { hex, rgba, textSize } from "../redraw.js";
import { glow, sprites } from "./sheet.js";

export const WIDTH = 320;
export const HEIGHT = 180;
export const WORLD = 640;
const FLIES = 20;
const FULL = 100;
const WHITE = hex("#fff4e0");
const GRASS = hex("#24493d");
const NIGHT = [10, 12, 30, 0.93];
/** Sizes of the hole that the lantern opens in the dark. Drawing them once keeps each frame cheap. */
const HOLES = Array.from({ length: 13 }, (_, i) => 28 + i * 5);

/** Random numbers that repeat for the same seed. */
function dice(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

/** The dark around a light: clear in the middle, night at the edge. */
function hole(radius) {
  const size = radius * 2;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const far = Math.min(1, Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius);
      data.set([NIGHT[0], NIGHT[1], NIGHT[2], 255 * NIGHT[3] * far * far * far], (y * size + x) * 4);
    }
  }
  return { width: size, height: size, data };
}

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inside = (v) => Math.max(12, Math.min(WORLD - 12, v));

export function create(canvas, source, seed = 7) {
  const art = sprites(canvas.image(source));
  const holes = HOLES.map((radius) => canvas.image(hole(radius)));
  const spark = canvas.image(glow(14, [200, 220, 90]));
  const ember = canvas.image(glow(48, [70, 45, 15]));
  let hero, trees, weeds, flies, ghosts, light, caught, tick, phase, hurt, best = 0;

  /** Positions are the middle of each thing. */
  function restart() {
    const random = dice(seed++);
    const place = () => ({ x: inside(random() * WORLD), y: inside(random() * WORLD) });
    /** Tries places until one is at least `gap` away from everything in `others`. */
    const spread = (n, gap, others) => {
      const out = [];
      for (let tries = 0; out.length < n && tries < n * 50; tries++) {
        const spot = place();
        if ([...others, ...out].every((o) => apart(o, spot) > gap)) out.push(spot);
      }
      return out;
    };
    hero = { x: WORLD / 2, y: WORLD / 2, px: WORLD / 2, py: WORLD / 2, left: false, moving: false };
    trees = spread(90, 30, [hero]).sort((a, b) => a.y - b.y);
    weeds = spread(160, 14, []);
    flies = spread(FLIES, 22, [hero, ...trees]).map((f, i) => ({ ...f, home: f, phase: i * 2.4 }));
    ghosts = spread(4, 170, [hero]).map((g, i) => ({ ...g, px: g.x, py: g.y, phase: i * 1.7 }));
    light = FULL;
    caught = hurt = tick = 0;
  }

  function steer(input) {
    let x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (input.pointer) {
      const view = camera(hero.x, hero.y);
      x = input.pointer.x + view.x - hero.x;
      y = input.pointer.y + view.y - hero.y;
      if (Math.hypot(x, y) < 4) return { x: 0, y: 0 };
    }
    const size = Math.hypot(x, y);
    return size ? { x: x / size, y: y / size } : { x: 0, y: 0 };
  }

  const solid = (x, y) => trees.some((t) => Math.abs(t.x - x) < 8 && Math.abs(t.y + 5 - y) < 6);

  function update(input) {
    tick++;
    if (phase !== "play") {
      if (input.pressed && tick > 30) {
        if (phase !== "title") restart();
        phase = "play";
        tick = 0;
      }
      return;
    }
    const way = steer(input);
    hero.px = hero.x;
    hero.py = hero.y;
    const x = inside(hero.x + way.x * 1.5);
    const y = inside(hero.y + way.y * 1.5);
    if (!solid(x, hero.y)) hero.x = x;
    if (!solid(hero.x, y)) hero.y = y;
    hero.moving = Boolean(way.x || way.y);
    if (way.x) hero.left = way.x < 0;
    if (hurt) hurt--;

    light -= 0.055;
    flies = flies.filter((f) => {
      f.x = f.home.x + Math.sin(tick / 40 + f.phase) * 8;
      f.y = f.home.y + Math.cos(tick / 31 + f.phase) * 6;
      if (apart(f, hero) > 14) return true;
      caught++;
      light = Math.min(FULL, light + 14);
      return false;
    });
    for (const g of ghosts) {
      g.px = g.x;
      g.py = g.y;
      const far = apart(g, hero);
      // They drift until the lantern gets near, then follow it a little slower than you walk.
      const chasing = far < 110 && !hurt;
      const angle = chasing ? Math.atan2(hero.y - g.y, hero.x - g.x) : Math.sin(tick / 90 + g.phase) * 3 + g.phase;
      const speed = chasing ? 0.75 + caught * 0.02 : 0.5;
      g.x = inside(g.x + Math.cos(angle) * speed);
      g.y = inside(g.y + Math.sin(angle) * speed);
      if (far < 13 && !hurt) {
        light -= 25;
        hurt = 90;
      }
    }
    best = Math.max(best, caught);
    if (!flies.length) phase = "won";
    else if (light <= 0) phase = "lost";
    if (phase !== "play") tick = 0;
  }

  const camera = (x, y) => ({
    x: Math.floor(Math.max(0, Math.min(x - WIDTH / 2, WORLD - WIDTH))),
    y: Math.floor(Math.max(0, Math.min(y - HEIGHT / 2, WORLD - HEIGHT))),
  });

  function draw(ahead) {
    const moving = phase === "play" ? ahead : 1;
    const between = (a, b) => a + (b - a) * moving;
    const x = between(hero.px, hero.x);
    const y = between(hero.py, hero.y);
    const view = camera(x, y);
    const put = (sprite, at, options) => canvas.draw(sprite, at.x - 8 - view.x, at.y - 8 - view.y, options);

    canvas.clear(GRASS);
    for (const w of weeds) put(art.weeds, w);
    const shade = rgba(0, 0, 0, 0.3);
    for (const t of trees) canvas.circle(t.x - view.x, t.y + 6 - view.y, 7, shade);
    // Trees further down the screen cover the hero.
    for (const t of trees) if (t.y <= y) put(art.tree, t);
    canvas.rect(x - 5 - view.x, y + 7 - view.y, 10, 2, shade);
    if (!hurt || (tick >> 2) & 1) {
      put(hero.moving && phase === "play" ? art.run[(tick >> 3) & 1] : art.stand, { x, y }, { flipX: hero.left });
    }
    for (const t of trees) if (t.y > y) put(art.tree, t);

    const reach = Math.max(0, Math.min(1, light / FULL)) * (HOLES.length - 1);
    dark(x - view.x, y - view.y, Math.round(reach));
    canvas.draw(ember, x - 48 - view.x, y - 48 - view.y, { add: true, opacity: 0.85 + Math.sin(tick / 7) * 0.1 });

    // These are lit from inside, so the dark doesn't hide them.
    for (const g of ghosts) {
      const at = { x: between(g.px, g.x), y: between(g.py, g.y) + Math.sin(tick / 18 + g.phase) * 2 };
      put(art.ghost[(tick >> 4) & 1], at, { flipX: at.x > x, opacity: Math.max(0.25, Math.min(0.9, 1.3 - apart(g, hero) / 130)) });
    }
    for (const f of flies) {
      const pulse = 0.6 + Math.sin(tick / 12 + f.phase) * 0.4;
      canvas.draw(spark, f.x - 14 - view.x, f.y - 14 - view.y, { add: true, opacity: pulse });
      canvas.rect(f.x - 1 - view.x, f.y - 1 - view.y, 2, 2, WHITE);
    }

    canvas.rect(0, 0, WIDTH, 15, rgba(0, 0, 0, 0.4));
    canvas.text(`FIREFLIES ${caught}/${FLIES}`, 6, 4, WHITE);
    canvas.text("LIGHT", WIDTH - 104, 4, WHITE);
    canvas.rect(WIDTH - 70, 4, 64, 7, rgba(255, 255, 255, 0.2));
    canvas.rect(WIDTH - 70, 4, (Math.max(0, light) / FULL) * 64, 7, light < 30 ? hex("#e0484d") : hex("#ffd166"));
    if (phase !== "play") message();
  }

  /** Covers everything but the light: one image for the hole and four rectangles around it. */
  function dark(x, y, n) {
    const r = HOLES[n];
    const night = rgba(...NIGHT);
    const left = Math.floor(x) - r;
    const top = Math.floor(y) - r;
    canvas.draw(holes[n], left, top);
    canvas.rect(0, 0, WIDTH, top, night);
    canvas.rect(0, top + r * 2, WIDTH, HEIGHT, night);
    canvas.rect(0, top, left, r * 2, night);
    canvas.rect(left + r * 2, top, WIDTH, r * 2, night);
  }

  function message() {
    const [title, lines] = {
      title: ["FIREFLIES", ["CATCH THEM ALL BEFORE YOUR LANTERN GOES OUT.", "EACH ONE GIVES YOU LIGHT. GHOSTS TAKE IT."]],
      won: ["ALL CAUGHT!", [`WITH ${Math.ceil(Math.max(0, light))}% OF YOUR LIGHT LEFT.`]],
      lost: ["LIGHTS OUT", [`YOU CAUGHT ${caught} OF ${FLIES}. YOUR BEST IS ${best}.`]],
    }[phase];
    canvas.rect(0, 0, WIDTH, HEIGHT, rgba(8, 10, 24, 0.6));
    const centered = (words, y, scale, color = WHITE) =>
      canvas.text(words, (WIDTH - textSize(words, scale).width) / 2, y, color, scale);
    centered(title, 48, 4);
    lines.forEach((line, i) => centered(line, 94 + i * 14, 1));
    centered("SPACE OR TAP TO PLAY", 138, 1, hex("#ffd166"));
  }

  restart();
  phase = "title";
  return { update, draw, get state() { return { hero, flies, ghosts, trees, light, caught, phase }; } };
}
