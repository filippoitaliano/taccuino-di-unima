import { beforeEach, describe, expect, it, vi } from 'vitest'
vi.hoisted(() => { const nothing = () => {}; Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: nothing, removeItem: nothing }, document: { addEventListener: nothing, createElement: () => ({ getContext: () => null }) }, addEventListener: nothing, matchMedia: () => ({ matches: false, addEventListener: nothing }) }) })
import { SKITS, VITRINES } from '../data/skits'
import { place, PLACES } from '../data/places'
import { CHALLENGES } from '../data/challenges'
import { placeOfMap } from '../lib/maps'
import { fromHeal, fromBattle, whereIs, learns, SPOT_NAMES, SPOTS, forgetOne, useBuildings } from '../lib/buildings'
import { leaderOf } from '../ui/Interior'
import { footprints, isClear, plazas } from '../world/passersby'

describe('where the player is', () => {
  beforeEach(() => useBuildings.setState({ learned: {} }))
  const say = (n: number) => whereIs(n, useBuildings.getState().learned)
  it('every interior is in the town the map table says', () => { for (let n = 0; n < 430; n++) { const d = say(n); if (d) expect(placeOfMap(n), 'mappa ' + n).toBe(d.loc) } })
  it('the outdoors is never an interior', () => { for (const n of [6, 16, 28, 62, 96, 107, 113, 120, 389, 397, 406, 412, 418, 329, 9999, -1]) expect(say(n)).toBeNull() })
  it('the eight gyms are in the eight towns with a gym leader', () => { const c = [7, 19, 29, 63, 97, 108, 114, 121].map(n => say(n)!); expect(c.every(d => d.type === 'gym' && d.certain)).toBe(true); expect(new Set(c.map(d => d.loc)).size).toBe(8); for (const d of c) expect(leaderOf(d.loc, 'fire'), d.loc).toBeTruthy() })
  it('the Center is learned from the first healing, one per town', () => {
    expect(say(9)!.type).toBeNull(); expect(fromHeal(9, {})).toBe('center'); learns(9, 'center'); expect(say(9)).toMatchObject({ type: 'center', certain: false })
    expect(fromHeal(9, useBuildings.getState().learned)).toBeNull(); expect(fromHeal(12, useBuildings.getState().learned)).toBeNull(); expect(fromHeal(20, useBuildings.getState().learned)).toBe('center')
  })
  it('the school is recognised from the first battle in class', () => { expect(fromBattle(10, {})).toBe('school'); expect(fromBattle(10, { 10: 'house' })).toBe('school'); expect(fromBattle(10, { 10: 'school' })).toBeNull(); for (const n of [6, 7, 20, 390]) expect(fromBattle(n, {}), 'mappa ' + n).toBeNull() })
  it('a healing elsewhere does not fool it', () => { expect(fromHeal(7, {})).toBeNull(); expect(fromHeal(6, {})).toBeNull(); expect(fromHeal(390, {})).toBe('house'); expect(fromHeal(419, {})).toBeNull() })
  it('what is said by hand holds, and can be undone', () => { learns(35, 'outside'); expect(say(35)).toBeNull(); forgetOne(35); expect(say(35)).toMatchObject({ type: null, doubt: true }); learns(7, 'house'); expect(say(7)!.type).toBe('gym') })
})
describe('life in the buildings', () => {
  it('every place has a name and enough skits, even for those travelling with a single partner', () => { for (const p of SPOTS) { expect(SPOT_NAMES[p]).toBeTruthy(); expect(SKITS[p].filter(x => !x.includes('{b}')).length, p).toBeGreaterThanOrEqual(2) } expect(VITRINES).toHaveLength(3) })
  it('the skits do not mention characters, places or challenges', () => { const t = [...Object.values(SKITS).flat(), ...VITRINES.flatMap(x => [x.n, x.t])].join(' '); for (const n of [...PLACES.map(l => l.n), ...CHALLENGES.map(s => s.name).filter(n => n.length > 1)]) expect(new RegExp(`(^|[^\\p{L}])${n.replace(/[()]/g, '.')}(?!\\p{L})`, 'u').test(t), n).toBe(false) })
  it('rivals have no badge: they are challenged outside the gyms', () => { for (const s of CHALLENGES.filter(x => x.name === 'N')) expect(s.reward?.startsWith('Medaglia') ?? false, s.id).toBe(false) })
})
describe('the people strolling in town', () => {
  it('they find somewhere to walk in every town, always on dry land and away from the walls', () => { for (const l of PLACES.filter(l => l.k === 'city')) { const o = [{ x: l.x, y: l.y, r: 1 }], p = plazas(l.id, o); expect(p.length, l.id).toBeGreaterThan(5); for (const [x, y] of p) expect(isClear(x, y, x, y, o), l.id).toBe(true) } })
  it('they do not walk through houses', () => { const l = place('nacrene-city'); expect(isClear(l.x - 1, l.y, l.x + 1, l.y, [{ x: l.x, y: l.y, r: 0.6 }])).toBe(false); expect(footprints([], 0)).toEqual([]) })
})
