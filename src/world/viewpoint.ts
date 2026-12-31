// The best view of a place: for each direction around the target, finds how low you can go without a mountain, a building or a cloud covering the view.
export const STEPS = 36 // one direction every ten degrees
const TURN = Math.PI * 2, BASS = 1.1, HEIGHTS = 0.5
export interface Point { x: number; y: number; z: number }
/** `cap`: how high whatever stands at a point of the model is. `radius`: how wide the place is, which must not cover itself.
 *  Returns, for each direction, the tilt of the camera (greater = closer to the ground), already softened so it can go round without jolts. */
export function viewpoint(a: Point, gap: number, radius: number, cap: (x: number, z: number) => number): Float32Array {
  const clearView = (az: number, polar: number) => { const sx = Math.sin(az) * Math.sin(polar), sy = Math.cos(polar), sz = Math.cos(az) * Math.sin(polar); for (let d = Math.max(1.5, radius); d <= gap + 1.5; d += 0.8) if (a.y + sy * d < cap(a.x + sx * d, a.z + sz * d) + 0.35 + (d / gap) * 1.1) return false; return true }
  const raw = new Float32Array(STEPS); for (let k = 0; k < STEPS; k++) { let p = BASS; while (p > HEIGHTS && !clearView((k / STEPS) * TURN, p)) p -= 0.04; raw[k] = Math.max(HEIGHTS, p) }
  const turn = (v: Float32Array, k: number) => v[(k + STEPS) % STEPS], around = [-2, -1, 0, 1, 2]
  const minimums = raw.map((_, k) => Math.min(...around.map(i => turn(raw, k + i)))); return minimums.map((_, k) => around.reduce((t, i) => t + turn(minimums, k + i), 0) / 5)
}
/** The tilt in any direction. */
export function tilt(p: Float32Array, az: number) { const q = ((((az / TURN) % 1) + 1) % 1) * STEPS, i = Math.floor(q), u = q - i; return p[i % STEPS] * (1 - u) + p[(i + 1) % STEPS] * u }
/** How far away to look from, and how low you can go at most. In town you stay close, to see people and houses; on routes higher up, to see the road and where you are going. */
export function distance(type: string, r: number, tall: number, narrow: boolean): { gap: number; plus: number } {
  const nearbyOne = Math.min(narrow ? 36 : 31, Math.max(17, (9 + Math.min(9, r) * 1.05 + tall * 0.95) * (narrow ? 1.16 : 1))), wide = ['route', 'water', 'bridge'].includes(type) ? 31 : type === 'forest' ? 25 : 0
  return { gap: Math.max(nearbyOne, wide * (narrow ? 1.16 : 1)), plus: wide > 30 ? 0.86 : wide ? 0.98 : BASS }
}
/** Where to look from: the side with the best view, but without straying from north by more than twenty degrees or so. Whoever turned the map themselves finds their own bearing again. */
export const WIDTH = 0.42
export function bestSide(p: Float32Array, now: number): number {
  const mine = shortestTurn(0, now), center = Math.abs(mine) <= WIDTH + 0.15 ? 0 : mine, stays = Math.max(center - WIDTH, Math.min(center + WIDTH, mine)); let b = stays, score = -Infinity
  for (let k = -6; k <= 6; k++) { const az = center + (k / 6) * WIDTH, v = tilt(p, az) * 1.5 - 0.22 * Math.abs(az - stays) - 0.08 * Math.abs(az - center); if (v > score + 1e-6) { score = v; b = az } } return b
}
/** The shortest angle from `a` to `b`, with its sign. */
export const shortestTurn = (a: number, b: number) => { const d = (((b - a) % TURN) + TURN * 1.5) % TURN - Math.PI; return d < -Math.PI + 1e-9 ? Math.PI : d }
