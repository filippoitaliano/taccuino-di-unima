import { describe, expect, it, vi } from 'vitest'
vi.hoisted(() => { const nothing = () => {}; Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: nothing, removeItem: nothing } }) })
import { beats, type Photo } from '../lib/narration'
import { twins, investigate, type Battle } from '../lib/live'
import { progressOf, gymKey, phaseOf, mark, useGyms } from '../lib/gym'

const c = (id: number, hp: number, level = 20, hpMax = 60) => ({ id, hp, level, hpMax }), f = (mine: ReturnType<typeof c> | null, foe: ReturnType<typeof c> | null, twins: number[] = []): Photo => ({ mine: [mine, null], foe: [foe, null], twins }), f2 = (mine: (ReturnType<typeof c> | null)[], foe: (ReturnType<typeof c> | null)[], twins: number[] = []): Photo => ({ mine, foe, twins })
const k = (p: Photo | null, o: Photo) => beats(p, o).map(b => b.k + ('mine' in b ? (b.mine ? ':mine' : ':foe') : '') + (b.k === 'hit' && b.ko ? ':ko' : ''))
describe('the telling of a battle', () => {
  it('at the start both come in', () => expect(k(null, f(c(499, 60), c(504, 24))).filter(x => x.startsWith('enter')).sort()).toEqual(['enter:foe', 'enter:mine']))
  it('if nothing changes nothing happens', () => { const a = f(c(499, 60), c(504, 24)); expect(k(a, a)).toEqual([]) })
  it('a hit from me, one from them, and the KO', () => {
    expect(k(f(c(499, 60), c(504, 24)), f(c(499, 60), c(504, 10)))).toEqual(['hit:mine']); expect(k(f(c(499, 60), c(504, 24)), f(c(499, 41), c(504, 24)))).toEqual(['hit:foe'])
    expect(k(f(c(499, 60), c(504, 24)), f(c(499, 60), c(504, 0)))).toEqual(['hit:mine:ko'])
  })
  it('whoever faints is hit before the next one comes in, even if it is identical', () => {
    const other = k(f(c(499, 60), c(504, 24)), f(c(499, 60), c(509, 24))), equal = k(f(c(499, 60), c(504, 0)), f(c(499, 60), c(504, 24), [0, 1])); expect(other.at(-1)).toBe('enter:foe'); expect(equal).toContain('enter:foe'); expect(equal).not.toContain('heal:foe')
  })
  it('healing and levels are not hits', () => { expect(k(f(c(499, 20), c(504, 24)), f(c(499, 50), c(504, 24)))).toEqual(['heal:mine']); expect(k(f(c(499, 20), c(504, 24)), f(c(499, 23, 21, 63), c(504, 24)))).toContain('levelUp:mine') })
})
describe('two against two', () => {
  const q = (p: Photo | null, o: Photo) => beats(p, o).map(b => `${b.k}:${b.mine ? 'mine' : 'foe'}:${b.spot}`), A = [c(499, 60), c(520, 50)], B = [c(504, 24), c(506, 20)]
  it('four of them come in', () => expect(q(null, f2(A, B)).sort()).toEqual(['enter:foe:0', 'enter:foe:1', 'enter:mine:0', 'enter:mine:1']))
  it('a hit goes to whoever takes it, even the second one, and whoever faints leaves its spot empty', () => { expect(q(f2(A, B), f2(A, [B[0], c(506, 3)]))).toEqual(['hit:mine:1']); expect(q(f2(A, B), f2([A[0], c(520, 0)], [c(504, 4), B[1]]))).toEqual(['hit:mine:0', 'hit:foe:1']); expect(q(f2(A, [B[0], c(506, 0)]), f2(A, [B[0], c(509, 30)]))).toEqual(['enter:foe:1']) })
  it('if the double battle is noticed later, only the two missing ones come in; whoever is already down does not', () => { expect(q(f(A[0], B[0]), f2(A, B))).toEqual(['enter:foe:1', 'enter:mine:1']); expect(q(f(A[0], B[0]), f2([A[0], c(520, 0)], B))).toEqual(['enter:foe:1']) })
})
describe('telling whether it is a double battle', () => {
  const l = (mine: ReturnType<typeof c>[], foe: ReturnType<typeof c>[]): Battle => ({ mine: mine.slice(0, 1), foe: foe.slice(0, 1), only: false, alive: 2, manyOf: false, maybe: { mine: mine.slice(1), foe: foe.slice(1) } }), follow = (...v: Battle[]) => v.reduce<Battle | null>((p, o) => investigate(o, p), null)!, A = [c(499, 60), c(520, 50)], B = [c(504, 24), c(506, 20)]
  it('until there is proof the bench is not revealed', () => { const x = follow(l(A, B), l(A, [c(504, 9), B[1]]), l([c(499, 30), A[1]], [c(504, 0), B[1]])); expect([x.isDouble, x.foe.length]).toEqual([undefined, 1]) })
  it('if the second loses HP and the first has not moved, there are four of them, and so it stays', () => { for (const after of [l(A, [B[0], c(506, 8)]), l([A[0], c(520, 31)], B)]) { const x = follow(l(A, B), after, l(A, B)); expect([x.isDouble, x.uncertain, x.mine.length, x.foe.length, x.maybe]).toEqual([true, undefined, 2, 2, undefined]) } })
  it('if the two swap places it is a switch: only one is on the field', () => { const x = follow(l(A, B), l([A[1], c(499, 12)], B)); expect([x.isDouble, x.foe.length, x.mine[0].id]).toEqual([false, 1, 520]) })
  it('two from the dark grass come out together', () => { const x = investigate(l(A, B), null, true); expect([x.isDouble, x.uncertain, x.couple, x.foe.length]).toEqual([true, true, true, 2]) })
  it('whoever faints and has a twin is recognised in every spot', () => { const d = (b: number): Battle => ({ ...l(A, B), mine: A, foe: [B[0], c(506, b)], maybe: undefined, isDouble: true }); expect([d(20), d(0), d(20)].reduce<Battle | null>((p, o) => twins(o, p), null)!.twins).toEqual([0, 0, 0, 1]) })
})
describe('the path through a gym', () => {
  it('moves on with the challenges won, with the leader and with the badge', () => {
    const q = gymKey('mine', 'striaton-city'), now = (v = false) => phaseOf(progressOf(useGyms.getState().byGym, q), v); expect(now()).toBe('hall'); mark(q, x => ({ ...x, winsCount: x.winsCount + 1 })); expect(now()).toBe('trainers'); mark(q, x => ({ ...x, leader: true })); expect(now()).toBe('leader'); expect(now(true)).toBe('won')
    expect(progressOf(useGyms.getState().byGym, gymKey('anotherOne', 'striaton-city'))).toEqual({ winsCount: 0, leader: false })
  })
})
