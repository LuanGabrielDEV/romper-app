/** Limita uma fração a [0, 1]; NaN/Infinity viram 0. */
export function clampFraction(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}
