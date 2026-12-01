/** A normalized offset from the center of the viewport, each axis in -1..1. */
export interface ParallaxPoint {
  x: number;
  y: number;
}

const SETTLE_EPSILON = 0.0005;

export function clamp(value: number, min = -1, max = 1): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(min, value));
}

/** Maps a pointer position inside a viewport to an offset from its center. */
export function normalizePointer(
  clientX: number,
  clientY: number,
  width: number,
  height: number,
): ParallaxPoint {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: clamp((clientX / width) * 2 - 1),
    y: clamp((clientY / height) * 2 - 1),
  };
}

export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** Moves `current` toward `target`; returns a new point, inputs are not mutated. */
export function approach(
  current: ParallaxPoint,
  target: ParallaxPoint,
  amount: number,
): ParallaxPoint {
  const step = clamp(amount, 0, 1);
  return {
    x: lerp(current.x, target.x, step),
    y: lerp(current.y, target.y, step),
  };
}

/** True when `current` has (practically) reached `target`. */
export function isSettled(
  current: ParallaxPoint,
  target: ParallaxPoint,
  epsilon = SETTLE_EPSILON,
): boolean {
  return Math.abs(current.x - target.x) < epsilon && Math.abs(current.y - target.y) < epsilon;
}

/** Turns a normalized point into a composited CSS translate, rounded to 0.01px. */
export function toTranslate(point: ParallaxPoint, distance: number): string {
  const round = (value: number) => Math.round(value * 100) / 100;
  return `translate3d(${round(point.x * distance)}px, ${round(point.y * distance)}px, 0)`;
}
