import { describe, expect, it } from 'vitest'
import nomi from '../data/gen/items.json'
import slug from '../data/gen/itemslug.json'
import { compareEvents, newInBox, gather, type GameEvent, type Snapshot } from '../lib/events'
import type { Creature } from '../lib/gen5'
import { twins, type Battle } from '../lib/live'
import { purposeOf, urlItem } from '../lib/items'
import { machine } from '../lib/bag'

const cr = (pid: number, id: number, x: Partial<Creature> = {}) => ({ pid, id, level: 6, hp: 22, hpMax: 22, moves: [33, 39], holds: 0, egg: false, name: '', shiny: false, st: [22, 12, 11, 10, 11, 11], ...x }) as Creature
const inst = (x: Partial<Snapshot> = {}): Snapshot => ({ tid: 7, name: 'Prova', time: 60, bag: [[17, 2], [4, 5]], money: 3000, team: [cr(1, 498)], caught: [498], battle: false, ...x })
const keyList = (e: GameEvent[]) => e.map(x => x.k), already = new Set([1])

describe('what has just happened', () => {
  it('the first time, or with another game, it announces nothing', () => { expect(compareEvents(null, inst(), already)).toEqual([]); expect(compareEvents(inst(), inst({ tid: 8, bag: [[1, 1]] }), already)).toEqual([]) })
  it('an item found', () => { expect(compareEvents(inst(), inst({ bag: [[17, 3], [4, 5]] }), already)).toEqual([{ k: 'items', things: [{ id: 17, n: 1, total: 3 }], money: 0 }]) })
  it('shopping at the store, with the bill', () => { expect(compareEvents(inst(), inst({ bag: [[17, 2], [4, 15], [12, 1]], money: 1000 }), already)).toEqual([{ k: 'items', things: [{ id: 4, n: 10, total: 15 }, { id: 12, n: 1, total: 1 }], money: 2000 }]) })
  it('using or selling an item is not news', () => { expect(compareEvents(inst(), inst({ bag: [[17, 1], [4, 5]] }), already)).toEqual([]); expect(compareEvents(inst(), inst({ bag: [[4, 5]], money: 3300 }), already)).toEqual([]) })
  it('taking an item back from a partner is not finding it', () => { const a = inst({ team: [cr(1, 498, { holds: 155 })] }); expect(compareEvents(a, inst({ bag: [[17, 2], [4, 5], [155, 1]] }), already)).toEqual([]); expect(compareEvents(a, inst({ bag: [[17, 2], [4, 5], [155, 2]] }), already)).toEqual([{ k: 'items', things: [{ id: 155, n: 1, total: 2 }], money: 0 }]) })
  it('a reloaded save, or too much time later: silence', () => { expect(compareEvents(inst(), inst({ time: 50, bag: [[17, 9]] }), already)).toEqual([]); expect(compareEvents(inst(), inst({ time: 200, bag: [[17, 9]] }), already)).toEqual([]) })
  it('a catch, the first of its species', () => { const e = compareEvents(inst(), inst({ team: [cr(1, 498), cr(2, 504)], caught: [498, 504] }), already); expect(e).toMatchObject([{ k: 'caughtIt', fresh: true, box: null }]) })
  it('whoever comes back from the PC is not a catch', () => { expect(compareEvents(inst(), inst({ team: [cr(1, 498), cr(2, 504)] }), new Set([1, 2]))).toEqual([]) })
  it('with a full team: the Pokédex first, then the Box', () => { expect(compareEvents(inst(), inst({ caught: [498, 504] }), already)).toEqual([{ k: 'dex', id: 504 }]); const c = { ...cr(9, 504), box: 0 }; expect(newInBox([c, { ...cr(1, 498), box: 0 }], ['Box 1'], already, new Set([498]))).toMatchObject([{ k: 'caughtIt', fresh: true, box: 'Box 1' }]) })
  it('level, stats and new move', () => { const e = compareEvents(inst(), inst({ battle: true, money: 3100, team: [cr(1, 498, { level: 7, moves: [33, 39, 52], st: [24, 13, 12, 11, 12, 12], hpMax: 24, hp: 20 })] }), already); expect(keyList(e)).toEqual(['levelUp', 'move', 'reward']); expect(e[0]).toMatchObject({ from: 6, up: [2, 1, 1, 1, 1, 1] }); expect(e[2]).toEqual({ k: 'reward', n: 100 }) })
  it('an evolution does not also become a level, a catch or a Pokédex entry', () => { expect(compareEvents(inst(), inst({ team: [cr(1, 499, { level: 17, hpMax: 60, hp: 60 })], caught: [498, 499] }), already)).toMatchObject([{ k: 'evolve', from: 498 }]) })
  it('an egg that hatches', () => { expect(compareEvents(inst({ team: [cr(1, 498), cr(3, 511, { egg: true })] }), inst({ team: [cr(1, 498), cr(3, 511, { level: 1 })], caught: [498, 511] }), already)).toMatchObject([{ k: 'hatched' }]) })
  it('one down, or all of them', () => { const two = [cr(1, 498), cr(2, 504)]; expect(keyList(compareEvents(inst({ team: two }), inst({ team: [cr(1, 498, { hp: 0 }), cr(2, 504)] }), new Set([1, 2])))).toEqual(['ko']); expect(keyList(compareEvents(inst(), inst({ team: [cr(1, 498, { hp: 0 })] }), already))).toEqual(['fainted']) })
  it('the healing at the Pokémon Center, not that of a Potion nor that right after a battle', () => {
    const bad = inst({ team: [cr(1, 498, { hp: 5 })] }); expect(keyList(compareEvents(bad, inst(), already))).toEqual(['heal'])
    expect(compareEvents(bad, inst({ bag: [[17, 1], [4, 5]] }), already)).toEqual([]); expect(compareEvents(bad, inst({ battle: true }), already)).toEqual([])
  })
})
describe('the level-up recap', () => {
  const c = (pid: number, level: number) => ({ pid, id: 498, level }) as unknown as Creature
  it('gathers levels, moves of whoever levelled up and the prize, and leaves the rest as it was', () => {
    const l: GameEvent[] = [{ k: 'move', c: c(1, 9), move: 52 }, { k: 'levelUp', c: c(1, 9), from: 8, up: [2, 1, 1, 1, 0, 1] }, { k: 'levelUp', c: c(2, 7), from: 6, up: [1, 0, 0, 0, 0, 1] }, { k: 'move', c: c(3, 5), move: 33 }, { k: 'ko', c: c(3, 5) }, { k: 'reward', n: 120 }], q = gather(l)
    expect(q.map(e => e.k)).toEqual(['growth', 'move', 'ko']); const g = q[0] as Extract<GameEvent, { k: 'growth' }>; expect(g.v.map(x => [x.c.pid, x.from, x.moves])).toEqual([[1, 8, [52]], [2, 6, []]]); expect(g.reward).toBe(120)
  })
  it('without levels nothing changes', () => { const l: GameEvent[] = [{ k: 'reward', n: 80 }, { k: 'heal' }]; expect(gather(l)).toBe(l) })
})
describe('two identical Pokémon in a row', () => {
  const x = (hp: number, level = 12) => ({ id: 504, hp, hpMax: 34, level }), l = (foe: number, mine = 40): Battle => ({ mine: [{ id: 498, hp: mine, hpMax: 40, level: 14 }], foe: [x(foe)], only: false, alive: 1, manyOf: false })
  const follow = (...v: Battle[]) => v.reduce<Battle | null>((p, o) => twins(o, p), null)!
  it('if the first one faints and an identical one comes in, it is another one', () => { expect(follow(l(34), l(10), l(0), l(34)).twins).toEqual([0, 1]); expect(follow(l(34), l(0), l(34), l(5), l(0), l(0), l(34)).twins).toEqual([0, 2]); expect(follow(l(9), l(9, 0), l(9, 40)).twins).toEqual([1, 0]) })
  it('a Potion does not bring anyone in', () => { expect(follow(l(34), l(4), l(24)).twins).toBeUndefined() })
})
describe('the items', () => {
  const ids = Object.keys(nomi).map(Number)
  it('each has a picture', () => { expect(ids.filter(i => !urlItem(i))).toEqual([]); expect(ids.filter(i => machine(i) && (slug as Record<string, string>)[i])).toEqual([]) })
  it('each knows what it is for', () => { for (const i of ids) { const t = purposeOf(i); expect(t.length, nomi[i as unknown as keyof typeof nomi]).toBeGreaterThan(10); expect(t).toMatch(/[.!]$/) } })
})
