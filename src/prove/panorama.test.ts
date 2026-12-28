import { expect, it } from 'vitest'
import { distanza, inclina, LARGO, migliorLato, PASSI, panorama, versoCorto } from '../world/panorama'
const A = { x: 0, y: 1, z: 0 }
it('in pianura si guarda da vicino in ogni direzione', () => { const p = panorama(A, 18, 3, () => 0); expect(Math.min(...p)).toBeGreaterThan(1) })
it('davanti a un monte la camera sale, senza girare dall’altra parte', () => {
  const monte = (x: number, z: number) => (z > 6 && z < 12 && Math.abs(x) < 7 ? 9 : 0), p = panorama(A, 18, 3, monte); expect(p[0]).toBeLessThan(0.85); expect(p[PASSI / 2]).toBeGreaterThan(1); expect(Math.abs(migliorLato(p, 0))).toBeLessThanOrEqual(LARGO)
  for (let k = 0; k < PASSI; k++) for (let d = 3; d <= 18; d += 1) { const az = (k / PASSI) * Math.PI * 2; expect(A.y + Math.cos(p[k]) * d).toBeGreaterThan(monte(Math.sin(az) * Math.sin(p[k]) * d, Math.cos(az) * Math.sin(p[k]) * d)) } // mai dentro la montagna
})
it('il nord resta in alto, e chi ha girato la mappa ritrova il suo verso', () => {
  const p = panorama(A, 18, 3, () => 0); expect(migliorLato(p, 0)).toBeCloseTo(0, 5)
  let az = 0; for (let i = 0; i < 40; i++) { const m = panorama(A, 18, 3, (x, z) => (Math.sin(i * 2.4) * x + Math.cos(i * 2.4) * z > 7 ? 7 : 0)), n = migliorLato(m, az); expect(Math.abs(n)).toBeLessThanOrEqual(LARGO + 1e-9); az = n } // quaranta posti di fila: non va mai alla deriva
  expect(Math.abs(versoCorto(migliorLato(p, 2.5), 2.5))).toBeLessThanOrEqual(LARGO)
})
it('gira senza scossoni e per la via più corta', () => { const p = panorama(A, 18, 3, (x, z) => (z > 6 && Math.abs(x) < 4 ? 8 : 0)); for (let a = 0; a < 7; a += 0.02) expect(Math.abs(inclina(p, a) - inclina(p, a + 0.02))).toBeLessThan(0.03); expect(versoCorto(0.1, 6.2)).toBeCloseTo(6.1 - Math.PI * 2, 5); expect(versoCorto(6.2, 0.1)).toBeCloseTo(Math.PI * 2 - 6.1, 5) })
it('sui percorsi si guarda più dall’alto che in città', () => { for (const stretto of [false, true]) { const c = distanza('citta', 5, 2, stretto), p = distanza('percorso', 2.5, 0, stretto), b = distanza('bosco', 2.5, 0, stretto); expect(p.dist).toBeGreaterThan(c.dist * 1.35); expect(p.piu).toBeLessThan(c.piu); expect(b.dist).toBeGreaterThan(c.dist); expect(b.dist).toBeLessThan(p.dist) } })
