import { describe, expect, it } from 'vitest'
import { PLACES, ROADS } from '../data/places'
import { puff, fullness, sow, NEAR } from '../world/clouds'
import { plazaField, toPaint } from '../world/terrain'
import { MODELS } from '../world/houses'
describe('the areas to discover', () => {
  it('only the paths and squares that are known get painted on the ground', () => { for (const m of [0, 2, 8, 16, 27]) { const isKnown = (id: string) => PLACES.find(l => l.id === id)!.m <= m, { paths, plazas } = toPaint(isKnown); expect(paths.every(([a, b]) => isKnown(a) && isKnown(b))).toBe(true); expect(plazas.every(l => l.m <= m)).toBe(true); if (m < 8) expect(paths.length).toBeLessThan(ROADS.length) } expect(toPaint(() => true).paths).toHaveLength(ROADS.length) })
  it('no cloud right on top of places already discovered', () => { for (const m of [0, 2, 8, 16]) { const knownIds = PLACES.filter(l => l.m <= m); for (const p of sow()) if (knownIds.some(l => Math.hypot(l.x - p.x, l.y - p.y) <= NEAR)) expect(fullness(p.x, p.y, knownIds)).toBe(0) } })
  it('they are few and light, and with the map uncovered they disappear', () => { const n = sow(); expect(n.length).toBeGreaterThan(40); expect(n.length * puff().attributes.position.count / 3).toBeLessThan(260000); expect(n.filter(p => fullness(p.x, p.y, PLACES) > 0.7)).toHaveLength(0) })
})
it('every pane has a single number: no flickering at night', () => { for (const [n, m] of Object.entries(MODELS)) { const q = m.geo().attributes.part; for (let i = 0; i < q.count; i += 3) expect(q.getX(i) === q.getX(i + 1) && q.getX(i) === q.getX(i + 2), n).toBe(true) } })
it('paving is laid only where one has arrived', () => { const n = (m: number) => { const d = plazaField([], id => PLACES.find(l => l.id === id)!.m <= m).image.data as Uint8Array; let t = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 127) t++; return t }; expect(n(-1)).toBe(0); expect(n(0)).toBeGreaterThan(0); expect(n(27)).toBeGreaterThan(n(5)) })
