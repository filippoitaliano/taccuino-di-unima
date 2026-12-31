import { beforeEach, describe, expect, it } from 'vitest'
import { CURIOSITIES, FROM_AFAR, FAMILIES, TIMES_OF_DAY, IN_PLACES, AT_STAGES, SPECIES, HELD_ITEMS, type Said } from '../data/juniper'
import { ENTRIES } from '../data/encyclopedia'
import { LAST_STOP } from '../data/stops'
import { PLACES } from '../data/places'
import { ITEMS } from '../lib/bag'
import { UNOVA_DEX } from '../lib/gamedata'
import type { GameEvent } from '../lib/events'
import type { Creature } from '../lib/gen5'
import { useAuto } from '../lib/auto'
import { fieldNotes, arrival, listen, base, beatsFor, call, ofPlace, saidFor, sayingOf, destinationOf, speak, nextOne, forgetQueue, useJuniper, useMemory, quiet, type Beat } from '../lib/juniper'
import { useJournal, EMPTY } from '../lib/state'

const everyone: [string, Said][] = [...Object.entries(IN_PLACES).flatMap(([k, l]) => l.map((d, i): [string, Said] => [`l:${k}:${i}`, d])), ...Object.entries(AT_STAGES).map(([k, d]): [string, Said] => ['t:' + k, d]), ...Object.entries(HELD_ITEMS).map(([k, d]): [string, Said] => ['o:' + k, d]), ...FAMILIES.map((f): [string, Said] => ['f:' + f.k, f.d]), ...Object.keys(SPECIES).map((k): [string, Said] => ['s:' + k, sayingOf('s:' + k)!]), ...Object.entries(TIMES_OF_DAY).map(([k, d]): [string, Said] => ['k:' + k, d]), ...CURIOSITIES.map((d, i): [string, Said] => ['c:' + i, d]), ['k:fromAfar', FROM_AFAR]]
const c = (id: number, other: Partial<Creature> = {}) => ({ id, pid: id, shiny: false, level: 5, egg: false, ...other }) as unknown as Creature
const keyList = (l: Beat[]) => l.map(b => b.k)

describe('the Professor’s texts', () => {
  it('she has something to say in every place and about every Unova family', () => {
    for (const l of PLACES) expect(ofPlace(l.id, l.m, []), l.id).not.toBeNull()
    expect(Object.keys(IN_PLACES).filter(k => !PLACES.some(l => l.id === k))).toEqual([]); expect(UNOVA_DEX.filter(d => d.id < 647 && !SPECIES[base(d.id)]).map(d => d.n)).toEqual([])
  })
  it('she is brief, and addresses nobody in the masculine or feminine', () => {
    for (const [k, d] of everyone) { expect(d.t.length, k).toBeLessThanOrEqual(190); expect(d.t.length, k).toBeGreaterThan(40); expect(d.t, k).not.toMatch(/\b(sei (stat[oa]|arrivat[oa]|brav[oa]|pront[oa]|diventat[oa])|brav[oa] ?[!,]|benvenut[oa]|sei campion[ei]|allenator[ei] mio|car[oa] mi[oa])\b/i); expect(d.t.replaceAll('{name}', ''), k).not.toMatch(/[{}]|--|\s{2}/) }
  })
  it('every key can be found again, and the references lead to entries that exist', () => {
    expect(new Set(everyone.map(x => x[0])).size).toBe(everyone.length); for (const [k, d] of everyone) { expect(sayingOf(k), k).toEqual(d); if (d.v) expect(ENTRIES.some(v => v.id === d.v), `${k} → ${d.v}`).toBe(true) }
    for (const k of Object.keys(HELD_ITEMS)) expect(ITEMS[k], k).toBeTruthy()
  })
  it('the button never leads to a page still covered', () => {
    for (let m = 0; m <= LAST_STOP; m++) for (const [k, d] of everyone) { const x = destinationOf({ k, d }, m); if (x?.t === 'voice') expect(ENTRIES.find(v => v.id === x.id)!.m).toBeLessThanOrEqual(m) }
    expect(ofPlace('giant-chasm', 27, [])).toBeNull(); expect(ofPlace('pinwheel-forest', 6, ['l:pinwheel-forest:0'])).toBeNull(); expect(ofPlace('pinwheel-forest', 8, ['l:pinwheel-forest:0'])?.k).toBe('l:pinwheel-forest:1')
  })
})
describe('what she comments on', () => {
  const per = (e: GameEvent[], caught = 20, said: string[] = [], m = 12) => beatsFor(e, caught, m, said, 0)
  it('items: the special ones by name, the others once per family', () => {
    const o = (...ids: number[]): GameEvent => ({ k: 'items', things: ids.map(id => ({ id, n: 1, total: 1 })), money: 0 })
    expect(keyList(per([o(231)]))).toEqual(['o:231']); expect(keyList(per([o(231)], 20, ['o:231']))).toEqual([]); expect(keyList(per([o(17, 26)]))).toEqual(['f:pozioni']); expect(keyList(per([o(330)]))).toEqual(['f:mt']); expect(keyList(per([o(4)], 20, ['f:ball']))).toEqual([])
  })
  it('catches: the first one, new species, shinies and evolved forms', () => {
    expect(keyList(per([{ k: 'caughtIt', c: c(504), fresh: true, box: null }], 2, [], 0))).toEqual(['k:caughtFirst', 's:504']); expect(keyList(per([{ k: 'caughtIt', c: c(504), fresh: false, box: null }]))).toEqual([])
    expect(keyList(per([{ k: 'caughtIt', c: c(505), fresh: true, box: null }]))).toEqual(['s:504']); expect(keyList(per([{ k: 'caughtIt', c: c(504, { shiny: true }), fresh: false, box: null }]))).toEqual(['k:shiny'])
    expect(keyList(per([{ k: 'caughtIt', c: c(25), fresh: true, box: null }]))).toEqual(['k:fromAfar']); expect(keyList(per([{ k: 'dex', id: 506 }], 10))).toEqual(['s:506', 'k:dex10'])
  })
  it('evolutions, defeats and hours: the first time one way, the second another, then no more', () => {
    const e: GameEvent[] = [{ k: 'evolve', c: c(507), from: 506 }], k: GameEvent[] = [{ k: 'fainted' }]
    expect(keyList(per(e))).toEqual(['k:evolve']); expect(keyList(per(e, 20, ['k:evolve']))).toEqual(['k:evolvesOnly']); expect(keyList(per(e, 20, ['k:evolve', 'k:evolvesOnly']))).toEqual([])
    expect(keyList(per(k, 20, ['k:fainted']))).toEqual(['k:fainted2']); expect(keyList(per([{ k: 'now', daytime: 'night' }]))).toEqual(['k:night']); expect(keyList(per([{ k: 'now', daytime: 'evening' }]))).toEqual([]); expect(keyList(per([{ k: 'levelUp', c: c(504), from: 4, up: [] }, { k: 'heal' }]))).toEqual([])
  })
})
describe('when she speaks', () => {
  beforeEach(() => { useMemory.setState({ said: {} }); forgetQueue(); useAuto.setState({ on: true, juniper: true }); useJournal.setState({ ...EMPTY, journey: 'p1', started: true, name: 'Bianca', m: 5 }) })
  const b = (k: string, weight: number, when = 1000, loc?: string): Beat => ({ k, d: CURIOSITIES[0], weight, when, loc })
  it('important things first; silent on what is old or far away, and she respects the pause', () => {
    expect(nextOne([b('a', 1), b('b', 4)], null, 2000, 0)?.k).toBe('b'); expect(nextOne([b('a', 4)], null, 200000, 0)).toBeNull(); expect(nextOne([b('a', 3, 1000, 'route-1')], 'route-2', 2000, 0)).toBeNull()
    expect(nextOne([b('a', 4)], null, 2000, 9000)).toBeNull(); expect(nextOne([b('a', 6)], null, 2000, 9000)?.k).toBe('a')
  })
  it('she introduces herself only once, then tells about the place, and does not repeat herself', () => {
    speak(); expect(useJuniper.getState().now?.k).toBe('t:0'); arrival('route-3'); speak(); expect(useJuniper.getState().now?.k).toBe('t:0'); quiet(false); speak(); expect(useJuniper.getState().now).toBeNull()
    useJuniper.setState({ mutate: 0 }); speak(); expect(useJuniper.getState().now?.k).toBe('l:route-3:0'); quiet(false); useJuniper.setState({ mutate: 0 }); arrival('route-2'); arrival('route-3'); speak(); expect(useJuniper.getState().now?.k).not.toBe('l:route-3:0')
    expect(saidFor('p1').slice(0, 2)).toEqual(['t:0', 'l:route-3:0']); expect(fieldNotes(saidFor('p1')).at(-1)!.k).toBe('t:0')
  })
  it('comments on the stop just reached, not on a loaded save', () => {
    useMemory.setState({ said: { p1: ['t:0'] } }); useJournal.setState({ m: 6 }); useJournal.setState({ m: 7 }); speak(); expect(useJuniper.getState().now?.k).toBe('t:7'); forgetQueue(); useJournal.setState({ m: 15 }); speak(); expect(useJuniper.getState().now).toBeNull()
  })
  it('switched off she says nothing by herself, but answers if called', () => {
    for (const off of [{ on: true, juniper: false }, { on: false, juniper: true }]) { useAuto.setState(off); arrival('route-3'); listen([{ k: 'fainted' }], 5); speak(); expect(useJuniper.getState().now).toBeNull(); forgetQueue() }
    call('route-3'); expect(useJuniper.getState().now?.k).toBe('l:route-3:0'); const heardOnes = new Set<string>(); for (let i = 0; i < 40; i++) { const before = useJuniper.getState().now!.k; call('route-3'); const k = useJuniper.getState().now!.k; expect(k).not.toBe(before); heardOnes.add(k) } expect(heardOnes.size).toBeGreaterThanOrEqual(CURIOSITIES.length)
  })
  it('remembers different games, without piling them up forever', () => { for (const p of ['a', 'b', 'c', 'd', 'e', 'f']) { useJournal.setState({ journey: p }); call('route-1') } expect(Object.keys(useMemory.getState().said)).toEqual(['c', 'd', 'e', 'f']) })
})
