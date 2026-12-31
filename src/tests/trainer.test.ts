import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { PLACES, ROADS } from '../data/places'
import { createTerrain, H, BRIDGES, elevation, road, W } from '../world/terrain'
import { createPieces, SITES } from '../world/town'
import { MODELS } from '../world/houses'
import { Trainer, walkPath } from '../world/trainer'
import { EMPTY, sanitize } from '../lib/state'
import { merge, whatsNew } from '../lib/live'
import type { SaveData } from '../lib/gen5'
const up = () => true
describe('the roads', () => {
  it('start and end where they should, without jumps', () => { for (const [a, b] of ROADS) { const p = road(a, b), A = PLACES.find(l => l.id === a)!, B = PLACES.find(l => l.id === b)!; if (!BRIDGES[a]) expect(Math.hypot(p[0].x - A.x, p[0].y - A.y), a).toBeLessThan(0.1); if (!BRIDGES[b]) expect(Math.hypot(p.at(-1)!.x - B.x, p.at(-1)!.y - B.y), b).toBeLessThan(0.1); for (let i = 1; i < p.length; i++) expect(Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y), `${a} ${b}`).toBeLessThan(2.4) } })
  it('no house in the middle of the road, and everything rests on the ground', () => { const z = createPieces(), v = new THREE.Vector3(), paths = ROADS.flatMap(([a, b]) => road(a, b)); for (const p of [...z.houses, ...z.centers, ...z.gyms, ...z.firs, ...z.leafyOnes]) { v.setFromMatrixPosition(p.m); const x = v.x + W / 2, y = v.z + H / 2; expect(paths.every(q => Math.hypot(q.x - x, q.y - y) > 0.6)).toBe(true); expect(elevation(x, y)).toBeGreaterThan(0) } })
  it('every town has its buildings', () => { const z = createPieces(), ha = (l: typeof z.centers) => l.map(p => PLACES[p.loc].id); expect(ha(z.centers)).toHaveLength(11); expect(ha(z.gyms)).toHaveLength(8); expect(ha(z.houses).filter(x => x === 'nuvema-town').length).toBeGreaterThan(3) })
  it('the drawn surface and the computed height match', () => { const p = createTerrain().attributes.position; for (let i = 0; i < p.count; i += 97) { const q = elevation(p.getX(i) + W / 2, p.getZ(i) + H / 2); if (q > 0.1) expect(Math.abs(q - p.getY(i))).toBeLessThan(0.02) } })
})
describe('the buildings', () => {
  const z = createPieces(), everyone = [...z.houses, ...z.centers, ...z.gyms]
  it('do not cut into each other, nor into the landmarks', () => { const v = [...everyone.map(p => ({ ...p, n: p.type })), ...Object.entries(SITES).map(([n, s]) => ({ ...s, n }))]; v.forEach((a, i) => v.slice(i + 1).forEach(b => expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.d + b.d) / 2, `${a.n} ${b.n} ${a.x.toFixed(1)},${a.y.toFixed(1)}`).toBe(true))) })
  it('the trees stay outside the walls', () => { const v = new THREE.Vector3(); for (const p of [...z.firs, ...z.leafyOnes]) { v.setFromMatrixPosition(p.m); expect(z.isFree(v.x + W / 2, v.z + H / 2, 0.3)).toBe(true) } })
  it('every model stays within its footprint and is well made', () => { for (const [n, m] of Object.entries(MODELS)) { const g = m.geo(); g.computeBoundingBox(); const b = g.boundingBox!; expect(b.max.x - b.min.x, n).toBeLessThan(m.w + 0.16); expect(b.max.z, n).toBeLessThan(m.d / 2 + 0.3); expect(Math.abs(b.max.y - m.h), n).toBeLessThan(0.35); expect([...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite), n).toBe(true) } })
  it('the special buildings are there, one per place', () => { const where = (t: string) => everyone.filter(p => p.type === t).map(p => PLACES[p.loc].id); expect(where('school')).toEqual(['striaton-city']); expect(where('museum')).toEqual(['nacrene-city']); expect(where('mart')).toEqual(['route-9']); expect(where('lab')).toContain('nuvema-town') })
})
describe('whoever walks', () => {
  const run = (a: Trainer, s: number, every = () => {}) => { for (let i = 0; i < s * 20; i++) { a.step(0.05, i / 20, 20, false); every() } }
  it('walks to the place next door, without ever sinking', () => { for (const [from, id] of ROADS) { const a = new Trainer(); a.goTo(from, up, true); a.goTo(id, up, false); expect(walkPath(from, id, up)).not.toBeNull(); let px = a.x, py = a.y, steps = 0; run(a, 11, () => { expect(Math.hypot(a.x - px, a.y - py)).toBeLessThan(0.5); px = a.x; py = a.y; if (a.walks) steps++; expect(a.h, `${from} ${id}`).toBeGreaterThan(elevation(a.x, a.y) - 0.3) }); expect(steps).toBeGreaterThan(10); const m = road(from, id).at(-1)!; expect(Math.hypot(a.x - m.x, a.y - m.y), id).toBeLessThan(4.5) } }, 20000)
  it('if it is far it arrives with a leap', () => { const a = new Trainer(); a.goTo('nuvema-town', up, true); a.goTo('opelucid-city', up, false); run(a, 1.5); const l = PLACES.find(x => x.id === 'opelucid-city')!; expect(Math.hypot(a.x - l.x, a.y - l.y)).toBeLessThan(0.2) })
  it('does not go through places still covered', () => { expect(walkPath('route-3', 'pinwheel-forest', id => id !== 'nacrene-city')).toBeNull() })
  it('if you change area several times in a row it ends up in the last one', () => { const a = new Trainer(); a.goTo('nuvema-town', up, true); for (const x of ['route-1', 'accumula-town', 'route-1', 'nuvema-town', 'route-1']) { a.goTo(x, up, false); run(a, 0.6) } run(a, 14); const l = PLACES.find(x => x.id === 'route-1')!; expect(Math.hypot(a.x - l.x, a.y - l.y)).toBeLessThan(4.5) })
})
describe('boy or girl trainer', () => {
  const p = (hero: 'm' | 'f' | null) => ({ hero, name: 'Zoè', tid: 1, badges: 0, team: [], bag: [], seen: [], caught: [], map: 0, events: new Uint8Array(0x3ec), album: [], whole: true, finished: false }) as unknown as SaveData
  it('the cartridge says so, but whoever picked by hand is right', () => { expect(merge(EMPTY, p('f')).hero).toBe('f'); expect(merge({ ...EMPTY, hero: 'm' }, p('f')).hero).toBe('m'); expect(whatsNew({ ...EMPTY, started: true }, p('f')).hero).toBe('f'); expect(whatsNew({ ...EMPTY, hero: 'f' }, p('f'))).not.toHaveProperty('hero') })
  it('an odd file breaks nothing', () => { expect(sanitize({ ...EMPTY, hero: 'x' }).hero).toBeNull(); expect(sanitize({ ...EMPTY, hero: 'f' }).hero).toBe('f') })
})
