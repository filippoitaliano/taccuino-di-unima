import { beforeEach, describe, expect, it } from 'vitest'
import { TYPE_NAMES, MOVES, species } from '../lib/gamedata'
import { captureScene, hits, damage, effectiveness, bestMove } from '../lib/battle'
import { exportCode, importCode, useJournal } from '../lib/state'
import { daytimeOf, seasonOf } from '../lib/time'
import { lang, tr } from '../i18n'
const t = (n: string) => TYPE_NAMES.indexOf(n)

describe('fifth-generation battle', () => {
  it('type chart', () => {
    expect(TYPE_NAMES).not.toContain(lang === 'it' ? 'Folletto' : 'Fairy')
    expect(effectiveness(t(tr('Ground')), [t(tr('Electric'))])).toBe(2)
    expect(effectiveness(t(tr('Ground')), [t(tr('Electric')), t(tr('Flying'))])).toBe(0)
    expect(effectiveness(t(tr('Ghost')), [t(tr('Steel'))])).toBe(0.5) // up to the fifth it resisted
    expect(effectiveness(t(tr('Dark')), [t(tr('Steel'))])).toBe(0.5)
    expect(effectiveness(t(tr('Grass')), [t(tr('Water')), t(tr('Ground'))])).toBe(4)
  })
  it('values from back then, not from today', () => {
    expect(species(35).t).toEqual([t(tr('Normal'))]) // Clefairy
    expect(MOVES[53][3]).toBe(95) // Flamethrower
    expect(MOVES[57][3]).toBe(95) // Surf
  })
  it('damage grows with the level and respects immunities', () => {
    const a = (level: number) => damage({ id: 498, level, moves: [52] }, { id: 495, level: 10, moves: [] }, 52)
    expect(a(15)).toBeGreaterThan(a(8)); expect(a(8)).toBeGreaterThan(0)
    expect(damage({ id: 551, level: 25, moves: [89] }, { id: 587, level: 25, moves: [] }, 89)).toBe(0) // Earthquake on Emolga
    expect(hits(0)).toBe(Infinity); expect(hits(100)).toBe(1)
    expect(bestMove({ id: 498, level: 20, moves: [33, 52] }, { id: 495, level: 20, moves: [] })).toBeTruthy()
  })
  it('catching stays between 0 and 1 and improves with sleep and low HP', () => {
    const p = captureScene(45, 1, 1, 1), b = captureScene(45, 0.1, 1.5, 2.5)
    expect(p).toBeGreaterThan(0); expect(b).toBeGreaterThan(p); expect(captureScene(255, 0.01, 255, 1)).toBe(1)
  })
})
describe('clock', () => {
  it('the seasons turn every month', () => { expect([0, 1, 2, 3, 4, 11].map(m => seasonOf(new Date(2026, m, 10)))).toEqual([0, 1, 2, 3, 0, 3]) })
  it('at night it is night in every season', () => { for (let s = 0; s < 4; s++) { expect(daytimeOf(new Date(2026, 0, 1, 2), s)).toBe('night'); expect(daytimeOf(new Date(2026, 0, 1, 13), s)).toBe('day') } })
})
describe('save', () => {
  beforeEach(() => useJournal.getState().reset())
  it('there and back, accents included', () => {
    useJournal.getState().set({ started: true, name: 'Zoè ✦', m: 14, starter: 'fire' }); useJournal.getState().toggle('caught', 498)
    const c = exportCode(); useJournal.getState().reset(); expect(useJournal.getState().m).toBe(0)
    importCode(c); const s = useJournal.getState(); expect([s.name, s.m, s.starter, s.caught[498], s.seen[498]]).toEqual(['Zoè ✦', 14, 'fire', 1, 1])
  })
  it('refuses broken codes and brings odd ones back within limits', () => {
    expect(() => importCode('ciao')).toThrow(); expect(() => importCode(btoa('{"nome":"x"}'))).toThrow()
    importCode(btoa(JSON.stringify({ m: 999, team: 'boh', other: 1 }))); expect(useJournal.getState().m).toBe(30); expect(useJournal.getState().team).toEqual([]); expect('other' in useJournal.getState()).toBe(false)
  })
  it('removing “seen” removes “caught” too', () => { const s = useJournal.getState(); s.toggle('caught', 501); s.toggle('seen', 501); expect(useJournal.getState().caught[501]).toBeUndefined() })
})
