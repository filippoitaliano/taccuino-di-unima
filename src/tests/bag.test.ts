import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { withHM, heal, evolutions, hmList, readBag, machine, usefulTMs, ITEMS, smallBalls, routeLine, road, usefulItems, type Bag } from '../lib/bag'
import { MOVES, TM } from '../lib/gamedata'
import { openSav, readGame } from '../lib/gen5'
import { STOPS } from '../data/stops'
import { PLACES, place } from '../data/places'
import { whatsNew } from '../lib/live'
import { sanitize, EMPTY } from '../lib/state'
import { seasonOf, weatherOf } from '../lib/time'
import { tr } from '../i18n'

const p = readGame(openSav(new Uint8Array(gunzipSync(readFileSync(new URL('./samples/white.sav.gz', import.meta.url)))))), b = p.bag, sq = p.team.filter(x => !x.egg)
describe('the bag', () => {
  it('discards what cannot be true', () => { const d = new Uint8Array(0x9c0), m = (o: number, id: number, n: number) => { d[o] = id & 255; d[o + 1] = id >> 8; d[o + 2] = n & 255; d[o + 3] = n >> 8 }; m(0, 4, 3); m(4, 60000, 1); m(8, 17, 5000); m(12, 4, 9); m(0x4d8, 450, 1); m(0x998, 17, 1); expect(readBag(d)).toEqual([[4, 3], [450, 1]]) })
  it('every TM and HM has its item', () => { const n = Object.keys(ITEMS).map(x => machine(+x)).filter(x => x !== null).sort((a, z) => a - z); expect(n).toEqual([...Array.from({ length: 95 }, (_, i) => i + 1), 101, 102, 103, 104, 105, 106]); expect(n.every(x => MOVES[TM[x]])).toBe(true); expect([ITEMS[328], ITEMS[420], ITEMS[618]]).toEqual([tr('TM{0}', '01'), tr('HM0{0}', 1), tr('TM{0}', 93)]) })
  it('goes into the notebook and stays valid in saves', () => { const n = whatsNew(EMPTY, p); expect(n.bag).toEqual(b); expect(whatsNew({ ...EMPTY, ...n }, p).bag).toBeUndefined(); expect(whatsNew({ ...EMPTY, ...n }, { ...p, bag: [[4, 11]] }).bag).toEqual([[4, 11]]); expect(sanitize({ ...EMPTY, bag: [[4, 5], [4, 2], [99999, 1], [17, 0], 'x', [17, 2000]] as never })?.bag).toEqual([[4, 2], [17, 999]]) })
})
describe('the tips', () => {
  it('the Balls: the Dusk at night, the Net on the right types, the Master never', () => {
    const allOnes: Bag = [[1, 1], [4, 5], [3, 5], [13, 3], [6, 2]], n = (id: number, dark: boolean) => smallBalls(allOnes, { id, hp: 60, hpMax: 60, level: 20 }, { caughtIt: false, dark }).map(x => x.id)
    expect(n(519, false)[0]).toBe(3); expect(n(519, true)[0]).toBe(13); expect(n(535, false)[0]).toBe(6); expect(n(519, true)).not.toContain(1); expect(smallBalls(allOnes, { id: 519, hp: 1, hpMax: 60, level: 20 }, { caughtIt: false, dark: false })[0].id).toBe(4); expect(smallBalls(allOnes, { id: 570, hp: 1, hpMax: 60, level: 20 }, { caughtIt: false, dark: true })[0].p).toBeGreaterThan(smallBalls(allOnes, { id: 570, hp: 60, hpMax: 60, level: 20 }, { caughtIt: false, dark: true })[0].p)
  })
  it('the humblest healing that will do', () => {
    expect(heal(b, { hp: 0, hpMax: 78, state: null })).toMatchObject({ id: 28, whatKind: 'rianima' }); expect(heal(b, { hp: 11, hpMax: 103, state: null })).toMatchObject({ id: 26, whatKind: 'hp', hp: 61 }); expect(heal(b, { hp: 10, hpMax: 28, state: null })).toMatchObject({ id: 17 }); expect(heal(b, { hp: 82, hpMax: 82, state: 'poison' })).toMatchObject({ id: 18, whatKind: 'state' })
    expect(heal(b, { hp: 82, hpMax: 82, state: null })).toBeNull(); expect(heal([], { hp: 1, hpMax: 82, state: 'frost' })).toBeNull()
  })
  it('TMs, items, evolutions and HMs talk about the real team', () => {
    const tm = usefulTMs([[355, 1], [420, 1]], sq, [{ id: 523, level: 27, moves: [] }, { id: 587, level: 25, moves: [] }]); for (const x of tm) { expect(x.id).toBe(355); expect(sq[x.who].moves).not.toContain(x.move); expect(x.versus.length).toBeGreaterThan(0) }
    expect(usefulItems([[249, 1]], sq)).toEqual([{ id: 249, who: 0, type: 9 }]); expect(usefulItems([[249, 1]], sq, sq.map(x => x.holds))).toEqual([]) // whoever already holds something stays as it is
    const ev = evolutions([], sq, 10); expect(ev.map(x => [sq[x.who].id, x.how, x.missing])).toEqual(expect.arrayContaining([[551, 'levelUp', 1]])); expect(evolutions([[82, 1]], [{ id: 513, level: 10 }], 30)).toEqual([{ who: 0, in: 514, how: 'stone', id: 82, note: true }])
    const hm = hmList(b, sq); expect(hm.map(x => x.have)).toEqual([true, true, false, true, false, false]); expect(hm[1].can.map(i => sq[i].id)).toContain(520)
  })
})
describe('the way', () => {
  it('is always there, and on foot goes only through places already open', () => {
    for (let m = 1; m < STOPS.length; m++) { const a = STOPS[m].place, x = routeLine(STOPS[m - 1].place, a, m, false); expect(x, `${m} ${a}`).not.toBeNull(); for (const l of x!.steps) expect(place(l).m, l).toBeLessThanOrEqual(m) }
    expect(road('nuvema-town', 'nuvema-town', 0)).toEqual(['nuvema-town'])
  })
  it('flying lands only in towns already open and only if it is worth it', () => {
    for (let m = 0; m < STOPS.length; m++) for (const l of PLACES.filter(x => x.m <= m)) { const v = routeLine('nuvema-town', l.id, m, true), a = routeLine('nuvema-town', l.id, m, false); if (v?.flight) { expect(place(v.flight).k).toBe('city'); expect(place(v.flight).m).toBeLessThanOrEqual(m); if (a) expect(v.steps.length + 1).toBeLessThan(a.steps.length) } }
    expect(routeLine('nuvema-town', 'castelia-city', 10, true)).toEqual({ flight: 'castelia-city', steps: ['castelia-city'] })
  })
  it('the notes with an HM stay within the stops reached', () => { for (let m = 0; m < STOPS.length; m++) for (let n = 1; n <= 6; n++) for (const x of withHM(n, m)) { expect(x.m).toBeLessThanOrEqual(m); expect(place(x.l).m).toBeLessThanOrEqual(m) } expect(withHM(3, 30).length).toBeGreaterThan(0) })
})
it('in the real desert there is always the storm, and the seasons follow the month', () => { for (let h = 0; h < 24; h++) expect(weatherOf('desert-resort', 1, new Date(2026, 5, 3, h), true)).toBe('sand'); expect([0, 1, 2, 3, 11].map(x => seasonOf(new Date(2026, x, 5)))).toEqual([0, 1, 2, 3, 3]) })
