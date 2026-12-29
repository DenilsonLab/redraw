/** A color, made with `rgb`, `rgba` or `hex`. */
export type Color = number;

/** Pixels in RGBA order, 4 bytes each. An `ImageData` is one. */
export interface ImageSource {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray | Uint8Array;
}

export interface DrawOptions {
  /** Mirrors left to right. */
  flipX?: boolean;
  /** Turns upside down. */
  flipY?: boolean;
  /** From 0, invisible, to 1. */
  opacity?: number;
  /** Adds light instead of covering what is behind. */
  add?: boolean;
}

/** An image, or a part of one. Parts share the pixels of the image. */
export interface Sprite {
  readonly width: number;
  readonly height: number;
  /** A piece of this sprite. */
  part(x: number, y: number, width: number, height: number): Sprite;
  /** Splits a sprite sheet into pieces of the same size: left to right, then top to bottom. */
  grid(width: number, height: number): Sprite[];
  /** Gives back the memory of the whole image. None of its parts can be drawn afterwards. */
  free(): void;
}

/** Coordinates are rounded down. Anything outside the canvas is clipped. */
export interface Canvas {
  readonly width: number;
  readonly height: number;
  /** The pixels, row by row. Read this again after creating an image. */
  readonly pixels: Uint32Array;
  /** Fills the canvas. Black by default. */
  clear(color?: Color): void;
  pixel(x: number, y: number, color: Color): void;
  rect(x: number, y: number, width: number, height: number, color: Color): void;
  circle(x: number, y: number, radius: number, color: Color): void;
  line(x1: number, y1: number, x2: number, y2: number, color: Color): void;
  /** Writes text with its top left corner at (x, y). "\n" starts a new line. */
  text(words: string | number, x: number, y: number, color: Color, scale?: number): void;
  /** Copies an image, to draw it later. */
  image(source: ImageSource): Sprite;
  /** Draws a sprite with its top left corner at (x, y). */
  draw(sprite: Sprite, x: number, y: number, options?: DrawOptions): void;
  /** Puts the pixels on the target. */
  show(): void;
}

/** Opaque color. Each channel goes from 0 to 255. */
export function rgb(r: number, g: number, b: number): Color;
/** Translucent color. `a` goes from 0, invisible, to 1, opaque. */
export function rgba(r: number, g: number, b: number, a: number): Color;
/** Color from "#rgb", "#rrggbb" or "#rrggbbaa". */
export function hex(text: string): Color;
/** Size of a text in pixels. */
export function textSize(words: string | number, scale?: number): { width: number; height: number };
/** Downloads and decodes an image. Browsers only. */
export function loadImage(url: string | URL): Promise<ImageData>;
/** Creates a canvas. With `target`, `show()` puts the pixels on it. */
export function createCanvas(
  width: number,
  height: number,
  options?: { target?: HTMLCanvasElement | OffscreenCanvas },
): Promise<Canvas>;
