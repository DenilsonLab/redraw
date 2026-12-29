/** Names the pieces of sheet.png. */
export function sprites(sheet) {
  const [stand, run1, run2, jump, crystal1, crystal2, spikes, slime1, slime2, bat1, bat2, door,
    grass, dirt, waves, water, ghost1, ghost2, tree, weeds] = sheet.grid(16, 16);
  return {
    stand, jump, spikes, door, grass, dirt, waves, water, tree, weeds,
    run: [run1, run2], crystal: [crystal1, crystal2], slime: [slime1, slime2], bat: [bat1, bat2], ghost: [ghost1, ghost2],
  };
}

/** A round light that fades towards its edge, to draw with `add`. */
export function glow(radius, [r, g, b]) {
  const size = radius * 2;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const far = Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
      const light = Math.max(0, 1 - far) ** 2;
      data.set([r * light, g * light, b * light, 255], (y * size + x) * 4);
    }
  }
  return { width: size, height: size, data };
}
