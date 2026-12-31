import { describe, expect, it } from 'vitest'
import { STOPS, LAST_STOP } from '../data/stops'
import { PLACES } from '../data/places'
import { CHALLENGES, teamOf } from '../data/challenges'
import { SHEETS, LEGENDS } from '../data/legends'
import { INSPIRATIONS } from '../data/inspirations'
import { CATEGORIES, ENTRIES } from '../data/encyclopedia'
import { CURIOSITIES, FAMILIES, TIMES_OF_DAY, IN_PLACES, AT_STAGES, SPECIES, HELD_ITEMS } from '../data/juniper'
import { ADVICE } from '../data/teams'
import { catchable, DEX, SINGLES, UNOVA_DEX, ENCOUNTER_ZONES, sinceWhen, whereYou, species, visible } from '../lib/gamedata'
import { ALLOWED } from './allowed'

const m_ = (id: string) => PLACES.find(l => l.id === id)!.m
// every text in the app, with the stop from which it may be read
const texts: { where: string; m: number; t: string; team?: number[] }[] = [
  ...STOPS.flatMap((f, i) => [{ where: `fermata ${i} fare`, m: i, t: f.doIt }, { where: `fermata ${i} eco`, m: i, t: f.echo }, { where: `fermata ${i} chiedi`, m: i - 1 < 0 ? 0 : i, t: f.ask }]),
  ...PLACES.flatMap(l => [{ where: l.id, m: l.m, t: l.d }, ...l.p.map(p => ({ where: l.id, m: Math.max(l.m, p[0]), t: p[2] }))]),
  ...CHALLENGES.map(s => ({ where: 'sfida ' + s.id, m: s.m, t: [s.role, s.hall, ...s.plan, s.ifFire, s.ifGrass, s.ifWater].join(' '), team: teamOf(s.id).map(x => x[0]) })),
  ...LEGENDS.flatMap(l => [{ where: 'leggenda ' + l.id, m: l.m, t: l.title + ' ' + l.below }, ...l.steps.map(p => ({ where: 'leggenda ' + l.id, m: l.m, t: p.t }))]),
  ...ENTRIES.map(v => ({ where: 'voce ' + v.id, m: v.m, t: [v.t, v.s, ...v.p, ...(v.f ?? []).flat()].join(' ') })),
  ...Object.entries(INSPIRATIONS).map(([id, x]) => ({ where: 'ispirazione ' + id, m: Math.min(27, sinceWhen(+id)), t: x.join(' ') })),
  ...Object.entries(IN_PLACES).flatMap(([id, l]) => l.map(x => ({ where: 'aralia ' + id, m: Math.max(m_(id), x.m ?? 0), t: x.t }))), ...Object.entries(AT_STAGES).map(([m, x]) => ({ where: 'aralia tappa ' + m, m: +m, t: x.t })),
  ...Object.entries(SPECIES).map(([id, t]) => ({ where: 'aralia specie ' + id, m: Math.min(27, sinceWhen(+id)), t, team: [+id] })), ...[...Object.values(TIMES_OF_DAY), ...CURIOSITIES, ...FAMILIES.filter(f => f.k !== 'fossili').map(f => f.d)].map(x => ({ where: 'juniper', m: x.m ?? 0, t: x.t })),
  ...Object.entries(HELD_ITEMS).map(([id, x]) => ({ where: 'aralia strumento ' + id, m: 8, t: x.t })), // heard only with the item already in the bag
  ...SHEETS.map(f => ({ where: 'foglio ' + f.id, m: m_(f.l), t: f.t })),
]
const quote = (t: string, n: string) => new RegExp(`(^|[^\\p{L}\\d])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u').test(t)

describe('no spoilers', () => {
  it('every reference points to something that exists', () => {
    const ids = new Set(PLACES.map(l => l.id)); expect(ids.size).toBe(PLACES.length)
    for (const f of STOPS) expect(ids).toContain(f.place)
    for (const l of LEGENDS) for (const p of l.steps) expect(ids).toContain(p.l)
    for (const f of SHEETS) expect(ids).toContain(f.l)
    for (const s of CHALLENGES) { expect(ids).toContain(s.place); for (const [p] of teamOf(s.id)) expect(species(p)).toBeTruthy() }
    for (const z of ENCOUNTER_ZONES) expect(ids).toContain(z.loc)
    for (const u of SINGLES) expect(ids).toContain(u[1])
  })
  it('the encyclopedia stands up: unique entries, true references, reachable stars', () => {
    const v = new Map(ENTRIES.map(x => [x.id, x])), places = new Set(PLACES.map(l => l.id)); expect(v.size).toBe(ENTRIES.length)
    for (const x of ENTRIES) { for (const r of x.v ?? []) expect(v.has(r) && r !== x.id, `${x.id} → ${r}`).toBe(true); if (x.l) { expect(places, x.id).toContain(x.l); expect(m_(x.l), x.id).toBeLessThanOrEqual(x.m) } }
    expect(ENTRIES.flatMap(x => (x.pk ?? []).filter(p => !visible(p, x.m)).map(p => `${x.id}@${x.m}: ${species(p).n}@${sinceWhen(p)}`)).filter(x => !ALLOWED.includes(x))).toEqual([])
    for (const c of Object.keys(CATEGORIES)) expect(ENTRIES.filter(x => x.c === c).length).toBeGreaterThanOrEqual(5); expect(Object.keys(INSPIRATIONS)).toHaveLength(156); for (const d of UNOVA_DEX) expect(INSPIRATIONS[d.id], d.n).toHaveLength(2)
  })
  it('no text names a place not reached yet', () => {
    const offences = texts.flatMap(x => PLACES.filter(l => l.m > x.m + 1 && !/^Percorso/.test(l.n) && quote(x.t, l.n)).map(l => `${x.where}@${x.m}: ${l.n}@${l.m}`))
    expect(offences.filter(c => !ALLOWED.includes(c))).toEqual([])
  })
  it('no text names a Unova Pokémon not visible yet', () => {
    const offences = texts.flatMap(x => UNOVA_DEX.filter(d => !visible(d.id, x.m) && !(x.team ?? []).includes(d.id) && quote(x.t, d.n)).map(d => `${x.where}@${x.m}: ${d.n}@${sinceWhen(d.id)}`))
    expect(offences.filter(c => !ALLOWED.includes(c))).toEqual([])
  })
  it('the encounters shown never come from a covered area', () => {
    for (let m = 0; m <= LAST_STOP; m++) for (const d of DEX) { const x = whereYou(d.id, m); expect(x.zones.every(z => z.m <= m && m_(z.loc) <= m)).toBe(true); expect(x.singles.every(u => u[2] <= m)).toBe(true) }
  })
  it('the legends fly only over places already discovered', () => {
    expect(LEGENDS.flatMap(l => l.steps.filter(p => m_(p.l) > l.m).map(p => `${l.id}@${l.m}: ${p.l}@${m_(p.l)}`))).toEqual([])
  })
  it('a visible species stays visible, and by the end of the game they are all there', () => {
    for (const d of DEX) { let v = false; for (let m = 0; m <= LAST_STOP; m++) { const q = visible(d.id, m); expect(v && !q).toBe(false); v = q } expect(v).toBe(true) }
  })
  it('the recommended teams can be put together when they say so', () => {
    for (const l of Object.values(ADVICE)) for (const c of l) { expect(c.members).toHaveLength(6); for (const [id, q] of c.members) { let r = species(id); while (r.f) r = species(r.f); expect(sinceWhen(r.id), species(id).n).toBeLessThanOrEqual(q) } }
  })
})
describe('catches', () => {
  it('the deep Relic Castle does not open on the first visit', () => { expect(sinceWhen(563)).toBeGreaterThanOrEqual(16) })
  it('the calculator lists only what is really met', () => { const n = catchable(12).map(d => d.n); expect(n).toContain('Sandile'); for (const x of ['Conkeldurr', 'Gigalith', 'Snivy', 'Cofagrigus', 'Archen']) expect(n).not.toContain(x) })
})
