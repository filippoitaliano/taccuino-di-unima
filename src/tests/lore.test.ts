import { describe, expect, it } from 'vitest'
import { CATEGORIES, ENTRIES } from '../data/encyclopedia'
import { ABILITY_TEXTS } from '../data/abilities'
import { ITEM_TEXTS } from '../data/held-items'
import { PLACES } from '../data/places'
import { SKY, beside, search, complete, whereToTrain, light, crossRefs } from '../lib/lore'
import { DEX, sinceWhen, visible } from '../lib/gamedata'
import { ITEMS } from '../lib/bag'
import { sanitize } from '../lib/state'
import { extract } from '../lib/dex-voice'
import { lang, tr } from '../i18n'

describe('encyclopedia', () => {
  it('every entry has its star, all distinct and inside the figure', () => {
    expect(SKY.map(c => c.c).sort()).toEqual(Object.keys(CATEGORIES).sort()); expect(SKY.flatMap(c => c.stars.map(s => s.v.id)).sort()).toEqual(ENTRIES.map(v => v.id).sort())
    for (const c of SKY) {
      expect(new Set(c.stars.map(s => s.x + ',' + s.y)).size, c.c).toBe(c.stars.length)
      for (const s of c.stars) { expect(s.x).toBeGreaterThanOrEqual(0); expect(s.x).toBeLessThanOrEqual(100); expect(s.y).toBeGreaterThanOrEqual(0); expect(s.y).toBeLessThanOrEqual(100) }
      for (const [a, b] of c.lines) { expect(a).not.toBe(b); expect(c.stars[a] && c.stars[b]).toBeTruthy() }
      let closeOnes = 99; c.stars.forEach((s, i) => c.stars.slice(i + 1).forEach(q => { closeOnes = Math.min(closeOnes, Math.hypot(s.x - q.x, s.y - q.y)) })); expect(closeOnes, c.c).toBeGreaterThan(6.5) // big enough for a finger
    }
  })
  it('every Pokédex ability has a text, and every explained item really exists', () => {
    const a = new Set(DEX.flatMap(d => [...d.a, ...(d.h ? [d.h] : [])])); for (const x of a) expect(ABILITY_TEXTS[x], x).toBeTruthy(); expect(Object.keys(ABILITY_TEXTS).filter(x => !a.has(x))).toEqual([])
    const o = new Set(Object.values(ITEMS)); expect(Object.keys(ITEM_TEXTS).filter(x => !o.has(x))).toEqual([])
  })
  it('the search gives nothing away', () => {
    for (const m of [0, 3, 9, 16, 24]) for (const q of ['dra', 'pal', 'ghe', 'zek', 'lega', 'percorso', 'fuoco', 'league', 'route', 'fire', 'castle', 'ab', 'or']) for (const x of search(q, m, 50)) {
      if (x.t === 'voice') expect(ENTRIES.find(v => v.id === x.id)!.m).toBeLessThanOrEqual(m); if (x.t === 'pokemon') expect(visible(+x.id, m), x.n + '@' + m).toBe(true); if (x.t === 'place') expect(PLACES.find(l => l.id === x.id)!.m).toBeLessThanOrEqual(m) }
    expect(search('snivy', 0)[0]).toMatchObject({ t: 'pokemon', n: 'Snivy' }); expect(search(lang === 'it' ? 'PERCHE la' : 'WHY the', 20).some(x => x.id === 'cartuccia-nera')).toBe(true); expect(search('a', 30)).toEqual([])
  })
  it('the references in a text add up to the sentence again and touch only what is open', () => {
    for (const v of ENTRIES) for (const p of v.p) { const r = crossRefs(p, v.m); expect(r.map(x => (typeof x === 'string' ? x : x.n)).join('')).toBe(p); for (const x of r) if (typeof x !== 'string' && x.t === 'pk') expect(sinceWhen(x.id) <= v.m || v.m >= 27).toBe(true) }
    expect(crossRefs(lang === 'it' ? 'Sul Percorso 1 e sul Percorso 10 c’è Snivy.' : 'On Route 1 and on Route 10 there’s Snivy.', 5).filter(x => typeof x !== 'string').map(x => (x as { n: string }).n)).toEqual([tr('Route 1'), 'Snivy'])
  })
  it('previous and next only go round the open stars', () => {
    for (const v of ENTRIES) { const turn = new Set<string>(); let x: string | null = v.id; for (let i = 0; i < 30 && x; i++) { turn.add(x); x = beside(x, 1, v.m); if (x) expect(ENTRIES.find(q => q.id === x)!.m).toBeLessThanOrEqual(v.m) } const n = beside(v.id, 1, v.m); if (n) expect(beside(n, -1, v.m)).toBe(v.id) }
    expect(light(ENTRIES.find(v => v.id === 'ghecis')!, 5, ['ghecis'])).toBe('covered'); expect(complete('versions', ENTRIES.filter(v => v.c === 'versions').map(v => v.id))).toBe(true); expect(complete('versions', ['iris'])).toBe(false)
  })
  it('where to train suggests open areas, in order, with those that really give those points', () => {
    for (const m of [1, 8, 15, 30]) for (let s = 0; s < 6; s++) { const l = whereToTrain(s, m, 1); expect(new Set(l.map(x => x.loc)).size).toBe(l.length); for (const x of l) { expect(PLACES.find(q => q.id === x.loc)!.m).toBeLessThanOrEqual(m); expect(x.media).toBeGreaterThan(0); expect(x.media).toBeLessThanOrEqual(3); expect(x.pure).toBeLessThanOrEqual(1.0001); for (const c of x.who) { expect(DEX.find(d => d.id === c.id)!.y.some(([k, n]) => k === s && n === c.y)).toBe(true); expect(visible(c.id, m)).toBe(true) } } }
    expect(whereToTrain(5, 30, 0).length).toBe(6)
  })
  it('entries read stay in the save, made-up ones do not', () => { expect(sanitize({ m: 3, entries: ['natura', 'natura', 'boh', 7] }).entries).toEqual(['natura']); expect(sanitize({ m: 3 }).entries).toEqual([]) })
  it('the Pokédex entry: the Black and White Italian, without line breaks or duplicates', () => {
    const e = (t: string, l: string, v: string) => ({ flavor_text: t, language: { name: l }, version: { name: v } })
    expect(extract({ flavor_text_entries: [e('Red', 'en', 'white'), e('Si acco\u00ad\nvaccia\fqui.', 'it', 'white'), e('Si accovaccia qui.', 'it', 'black'), e('Altro', 'it', 'x')] })).toEqual(lang === 'it' ? ['Si accovaccia qui.'] : ['Red']); expect(extract(null)).toEqual([]); expect(extract({})).toEqual([])
  })
})
