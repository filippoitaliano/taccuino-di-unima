import { expect, it } from 'vitest'
import { distance, tilt, WIDTH, bestSide, STEPS, viewpoint, shortestTurn } from '../world/viewpoint'
const A = { x: 0, y: 1, z: 0 }
it('on the plains you look closely in every direction', () => { const p = viewpoint(A, 18, 3, () => 0); expect(Math.min(...p)).toBeGreaterThan(1) })
it('in front of a mountain the camera rises, without turning to the other side', () => {
  const mount = (x: number, z: number) => (z > 6 && z < 12 && Math.abs(x) < 7 ? 9 : 0), p = viewpoint(A, 18, 3, mount); expect(p[0]).toBeLessThan(0.85); expect(p[STEPS / 2]).toBeGreaterThan(1); expect(Math.abs(bestSide(p, 0))).toBeLessThanOrEqual(WIDTH)
  for (let k = 0; k < STEPS; k++) for (let d = 3; d <= 18; d += 1) { const az = (k / STEPS) * Math.PI * 2; expect(A.y + Math.cos(p[k]) * d).toBeGreaterThan(mount(Math.sin(az) * Math.sin(p[k]) * d, Math.cos(az) * Math.sin(p[k]) * d)) } // never inside the mountain
})
it('north stays up, and whoever turned the map finds their own bearing again', () => {
  const p = viewpoint(A, 18, 3, () => 0); expect(bestSide(p, 0)).toBeCloseTo(0, 5)
  let az = 0; for (let i = 0; i < 40; i++) { const m = viewpoint(A, 18, 3, (x, z) => (Math.sin(i * 2.4) * x + Math.cos(i * 2.4) * z > 7 ? 7 : 0)), n = bestSide(m, az); expect(Math.abs(n)).toBeLessThanOrEqual(WIDTH + 1e-9); az = n } // forty places in a row: it never drifts
  expect(Math.abs(shortestTurn(bestSide(p, 2.5), 2.5))).toBeLessThanOrEqual(WIDTH)
})
it('turns without jolts and by the shortest way', () => { const p = viewpoint(A, 18, 3, (x, z) => (z > 6 && Math.abs(x) < 4 ? 8 : 0)); for (let a = 0; a < 7; a += 0.02) expect(Math.abs(tilt(p, a) - tilt(p, a + 0.02))).toBeLessThan(0.03); expect(shortestTurn(0.1, 6.2)).toBeCloseTo(6.1 - Math.PI * 2, 5); expect(shortestTurn(6.2, 0.1)).toBeCloseTo(Math.PI * 2 - 6.1, 5) })
it('on routes you look from higher up than in town', () => { for (const narrow of [false, true]) { const c = distance('city', 5, 2, narrow), p = distance('route', 2.5, 0, narrow), b = distance('forest', 2.5, 0, narrow); expect(p.gap).toBeGreaterThan(c.gap * 1.35); expect(p.plus).toBeLessThan(c.plus); expect(b.gap).toBeGreaterThan(c.gap); expect(b.gap).toBeLessThan(p.gap) } })
