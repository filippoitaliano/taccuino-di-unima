import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PLACES } from '../data/places'
import { teamOf } from '../data/challenges'
import { whoToBring, growth, fromFile, duplicates, alreadyDone, verdict, encounter, upcoming, remember, everyone, once } from '../lib/cartridge'
import { jot, compare, NEW, tell, stages, type Moment } from '../lib/diary'
import { openSav, readGame, type Creature } from '../lib/gen5'
import { lang } from '../i18n'

const data = (n: string) => openSav(new Uint8Array(gunzipSync(readFileSync(new URL(`./samples/${n}.sav.gz`, import.meta.url))))), D = data('white'), P = readGame(D), K = remember(P, fromFile(D), 1)
describe('the memory of the cartridge', () => {
  it('puts team and Boxes together', () => { expect(everyone(K)).toHaveLength(P.team.filter(c => !c.egg).length + 9); expect(everyone(K).filter(x => x.where === 'Amici')).toHaveLength(5); expect(duplicates(K)[0]).toEqual([504, 2]) })
  it('does not lose the Boxes when only the quick things arrive', () => { expect(remember(P, { box: null, dayCare: null, beginning: null }, 2).box).toBeNull(); expect(K.box!.inside).toHaveLength(9) })
  it('suggests who to bring without repeating species', () => { const v = whoToBring(K, teamOf('camelia').map(([id, level, moves]) => ({ id, level, moves })), 6); expect(v.length).toBeGreaterThan(2); expect(new Set(v.map(x => x.x.c.id)).size).toBe(v.length); expect(v[0].wins).toBeGreaterThanOrEqual(v.at(-1)!.wins) })
  it('tells the identity card', () => {
    const c = P.team[0]; expect(encounter(c)).toMatch(lang === 'it' ? /livello 5, il 31 ottobre 2026/ : /at level 5, .*October 31, 2026/); const x = growth(c); expect(x.made).toBeGreaterThan(0); expect(x.made).toBeLessThan(1); expect(x.missing).toBeGreaterThan(0)
    expect(upcoming({ id: 499, level: 31, moves: c.moves }).evolve).toEqual({ id: 500, level: 36 }); expect(verdict([31, 31, 31, 31, 31, 31])).toMatchObject({ stars: 4, top: 6 })
  })
  it('the events read from the cartridge point to the right notes', () => {
    const everything = new Uint8Array(0x3ec).fill(0xff); everything[131 * 2] = 2; everything[131 * 2 + 1] = 0; everything[145 * 2] = 4; everything[145 * 2 + 1] = 0
    const n = alreadyDone(everything).map(k => { const [l, i] = k.split(':'); return PLACES.find(x => x.id === l)!.p[+i][2] }); expect(n).toHaveLength(7)
    for (const p of [/Cottonee/, /foss?il/, /Pansage/, /uovo|egg/, /Volcarona/, /Virizion/, /Victini/]) expect(n.some(t => p.test(t)), String(p)).toBe(true)
    expect(alreadyDone(new Uint8Array(0x3ec))).toEqual([]); const ids = new Set(PLACES.map(l => l.id)); for (const u of once(K)) { expect(ids).toContain(u.loc); expect(u.m).toBeGreaterThanOrEqual(PLACES.find(l => l.id === u.loc)!.m) }
  })
})
describe('diary', () => {
  const base = (): Moment => ({ tid: 1, name: 'Zoè', loc: 'route-1', team: structuredClone(P.team), badges: 1, caught: [499, 507], money: 100, foe: null, wild: false }), mutate = (i: Moment, k: number, v: Partial<Creature>) => { i.team[k] = { ...i.team[k], ...v }; return i }
  it('notes down only what changes', () => {
    const a = base(); expect(compare(a, base(), 1)).toEqual([]); expect(compare(null, a, 1)[0].k).toBe('beginning')
    const b = mutate(mutate(base(), 0, { id: 500, level: 36 }), 1, { level: a.team[1].level + 1 }); b.loc = 'accumula-town'; b.badges = 3; b.caught = [499, 507, 500, 504]
    expect(compare(a, b, 1).map(f => f.k)).toEqual(['place', 'evolve', 'levelUp', 'dex', 'badge']); expect(compare(a, b, 1).map(tell)).toEqual(lang === 'en' ? ['Arrived: Accumula Town.', 'Pignite evolved: now it’s Emboar.', `${a.team[1].name} grew to level ${a.team[1].level + 1}.`, 'Patrat has joined the Pokédex.', 'Basic Badge, won.'] : ['Arrivo: Quattroventi.', 'Pignite si è evoluto: ora è Emboar.', `${a.team[1].name} è salito al livello ${a.team[1].level + 1}.`, 'Patrat è entrato nel Pokédex.', 'Medaglia Base, conquistata.'])
  })
  it('recognises catches, shinies and faints', () => {
    const a = base(), b = base(); a.team = a.team.slice(0, 2); b.team = [...a.team, { ...a.team[0], pid: 77, id: 543, level: 9, name: 'Venipede', shiny: true }]; b.caught = [...a.caught, 543]; expect(compare(a, b, 1).map(f => [f.k, f.id])).toEqual([['shiny', 543]])
    const c = mutate(base(), 0, { hp: 0 }); expect(compare(base(), c, 1)[0]).toMatchObject({ k: 'ko', id: 499 })
  })
  it('whoever comes back from the Box is not a new catch', () => { const a = base(), b = base(); a.team = a.team.slice(1); expect(compare(a, b, 1)).toEqual([]) })
  it('counts encounters and splits the sessions', () => {
    let d = NEW(1, 'Zoè'), a: Moment | null = null; const goTo = (i: Moment, t: number) => { d = jot(d, compare(a, i, t), a, i, t); a = i }, withIt = (id: number, hpMax: number): Moment => ({ ...base(), foe: { id, level: 4, hpMax }, wild: true })
    goTo(base(), 0); goTo(withIt(504, 18), 1e3); goTo(withIt(504, 18), 2e3); goTo(base(), 3e3); goTo(withIt(504, 18), 4e3); goTo(base(), 5e3); goTo(withIt(506, 19), 6e3); expect(d.count).toEqual({ 504: 2, 506: 1 }); expect(d.sessions).toHaveLength(1); expect(d.sessions[0]).toMatchObject({ battles: 3, since: 0, al: 6e3 })
    a = null; goTo(base(), 1e8); expect(d.sessions).toHaveLength(2)
  })
  it('picks the legs that matter', () => { const d = NEW(1, 'Zoè'), v = PLACES.slice(0, 30); d.done = v.flatMap((l, i) => [{ t: i, k: 'place' as const, l: l.id }, ...(i === 17 ? [{ t: i, k: 'badge' as const, l: l.id, n: 0 }] : [])]); const t = stages(d, 8); expect(t).toHaveLength(8); expect(t.map(x => x.l)).toContain(v[17].id); expect(t[0].l).toBe(v[0].id); expect(t.at(-1)!.l).toBe(v[29].id) })
})
