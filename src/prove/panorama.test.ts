import { expect, it } from 'vitest'
import { inclina, migliorLato, PASSI, panorama, versoCorto } from '../world/panorama'
const A = { x: 0, y: 1, z: 0 }
it('in pianura si guarda da vicino in ogni direzione', () => { const p = panorama(A, 18, 3, () => 0); expect(Math.min(...p)).toBeGreaterThan(1) })
it('davanti a un monte la camera sale, e sceglie l’altro lato', () => {
  const monte = (x: number, z: number) => (z > 6 && z < 12 && Math.abs(x) < 7 ? 9 : 0), p = panorama(A, 18, 3, monte); expect(p[0]).toBeLessThan(0.85); expect(p[PASSI / 2]).toBeGreaterThan(1); expect(Math.cos(migliorLato(p, null))).toBeLessThan(0.5)
  for (let k = 0; k < PASSI; k++) for (let d = 3; d <= 18; d += 1) { const az = (k / PASSI) * Math.PI * 2; expect(A.y + Math.cos(p[k]) * d).toBeGreaterThan(monte(Math.sin(az) * Math.sin(p[k]) * d, Math.cos(az) * Math.sin(p[k]) * d)) } // mai dentro la montagna
})
it('a parità di vista arriva dalla strada percorsa', () => { const p = panorama(A, 18, 3, () => 0); expect(Math.abs(versoCorto(migliorLato(p, 2), 2))).toBeLessThan(0.6); expect(migliorLato(p, null)).toBe(0) })
it('gira senza scossoni e per la via più corta', () => { const p = panorama(A, 18, 3, (x, z) => (z > 6 && Math.abs(x) < 4 ? 8 : 0)); for (let a = 0; a < 7; a += 0.02) expect(Math.abs(inclina(p, a) - inclina(p, a + 0.02))).toBeLessThan(0.03); expect(versoCorto(0.1, 6.2)).toBeCloseTo(6.1 - Math.PI * 2, 5); expect(versoCorto(6.2, 0.1)).toBeCloseTo(Math.PI * 2 - 6.1, 5) })
