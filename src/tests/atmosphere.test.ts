import { describe, expect, it } from 'vitest'
import { contrast, palette } from '../lib/atmosphere'
import { WEATHER_NAMES, weatherOf, daytimeOf, seasonOf, type Weather, type Daytime } from '../lib/time'
import { simulate } from '../lib/duel'
import { CHALLENGES, teamOf } from '../data/challenges'
import { suggestedMoves } from '../lib/battle'
import { ENCOUNTER_ZONES, residents } from '../lib/gamedata'
import { PLACES } from '../data/places'

const HOURS: Daytime[] = ['morning', 'day', 'evening', 'night'], TIMINGS = Object.keys(WEATHER_NAMES) as Weather[]
describe('atmosphere', () => {
  it('in all 112 skies, and with forced pages, every text is readable', () => {
    const seen = new Set<string>()
    for (let s = 0; s < 4; s++) for (const o of HOURS) for (const w of TIMINGS) for (const t of ['auto', 'light', 'dark'] as const) {
      const { css: c } = palette(s, o, w, t), where = [s, o, w, t].join(' '); if (t === 'auto') seen.add(c['--paper'] + c['--action'])
      for (const [k, f, min] of [['--ink', '--paper', 7], ['--ink', '--paper2', 7], ['--faint', '--paper', 4.5], ['--faint', '--paper2', 4.5], ['--action', '--paper', 4.5], ['--action', '--paper2', 4.5], ['--on-action', '--action', 4.5], ['--well-t', '--well', 4.5], ['--bad-t', '--bad', 4.5], ['--thread', '--paper', 3]] as const) expect(contrast(c[k], c[f]), `${where}: ${k} su ${f}`).toBeGreaterThanOrEqual(min)
      for (const f of ['--signboard', '--season']) expect(contrast('#ffffff', c[f]), `${where}: bianco su ${f}`).toBeGreaterThanOrEqual(4.5)
    }
    expect(seen.size).toBeGreaterThan(105) // skies that are really different, not two themes in disguise
  })
  it('the weather is stable within three hours and it snows only in winter', () => {
    for (const l of PLACES) for (let month = 0; month < 12; month++) for (let h = 0; h < 24; h += 3) {
      const a = new Date(2026, month, 9, h, 5), b = new Date(2026, month, 9, h + 2, 50), s = seasonOf(a), w = weatherOf(l.id, s, a)
      expect(weatherOf(l.id, s, b)).toBe(w); if (w === 'snow') expect(s).toBe(3); if (w === 'sand') expect(['route-4', 'desert-resort']).toContain(l.id); expect(HOURS).toContain(daytimeOf(a))
    }
  })
})
describe('battle rehearsal', () => {
  it('always ends, respects HP and order, against every opponent', () => {
    for (const sf of CHALLENGES) for (const mine of [[495], [500, 521, 531], [530, 612, 637, 609, 598, 581]]) {
      const level = teamOf(sf.id)[0][1] + 2, me = mine.map(id => ({ id, level, moves: suggestedMoves(id, level) })), theirs = teamOf(sf.id).map(([id, l, moves]) => ({ id, level: l, moves, iv: 25 })), ev = simulate(me, theirs)
      expect(ev.at(-1)?.k, sf.id).toBe('end'); expect(ev.filter(e => e.k === 'end')).toHaveLength(1)
      const down = new Set<string>(); for (const e of ev) { if (e.k === 'hit') { expect(e.hp).toBeGreaterThanOrEqual(0); expect(down.has((e.mine ? 'm' : 's') + e.i)).toBe(false) } if (e.k === 'ko') down.add((e.mine ? 'm' : 's') + e.i) }
      const f = ev.at(-1)!; if (f.k === 'end' && f.wins) expect(down.has('s' + (theirs.length - 1))).toBe(true)
    }
  })
  it('a level 100 team beats Lenora, a level 2 one does not', () => {
    const theirs = teamOf('aloe').map(([id, level, moves]) => ({ id, level, moves })), withIt = (level: number) => simulate([500, 534].map(id => ({ id, level, moves: suggestedMoves(id, level) })), theirs).at(-1)
    expect(withIt(100)).toMatchObject({ wins: true }); expect(withIt(2)).not.toMatchObject({ wins: true })
  })
})
it('the wildlife on the model and the live encounters show only areas already open', () => {
  for (const l of PLACES) for (let m = 0; m <= 30; m += 3) for (let s = 0; s < 4; s++) for (const a of residents(l.id, m, s)) expect(ENCOUNTER_ZONES.some(z => z.loc === l.id && z.m <= m && z.rowsOf.some(r => r.p === a.id && r.r[s] > 0))).toBe(true)
})
