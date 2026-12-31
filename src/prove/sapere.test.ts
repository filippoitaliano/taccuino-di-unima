import { describe, expect, it } from 'vitest'
import { CATEGORIE, VOCI } from '../data/enciclopedia'
import { ABILITA_TESTI } from '../data/abilita'
import { STRUMENTI_TESTI } from '../data/strumenti'
import { LUOGHI } from '../data/luoghi'
import { CIELO, accanto, cerca, completa, doveAllenarsi, luce, rimandi } from '../lib/sapere'
import { DEX, daQuando, visibile } from '../lib/dati'
import { OGGETTI } from '../lib/borsa'
import { pulisci } from '../lib/stato'
import { estrai } from '../lib/vocedex'
import { lang, tr } from '../i18n'

describe('enciclopedia', () => {
  it('ogni voce ha la sua stella, tutte distinte e dentro alla figura', () => {
    expect(CIELO.map(c => c.c).sort()).toEqual(Object.keys(CATEGORIE).sort()); expect(CIELO.flatMap(c => c.stelle.map(s => s.v.id)).sort()).toEqual(VOCI.map(v => v.id).sort())
    for (const c of CIELO) {
      expect(new Set(c.stelle.map(s => s.x + ',' + s.y)).size, c.c).toBe(c.stelle.length)
      for (const s of c.stelle) { expect(s.x).toBeGreaterThanOrEqual(0); expect(s.x).toBeLessThanOrEqual(100); expect(s.y).toBeGreaterThanOrEqual(0); expect(s.y).toBeLessThanOrEqual(100) }
      for (const [a, b] of c.linee) { expect(a).not.toBe(b); expect(c.stelle[a] && c.stelle[b]).toBeTruthy() }
      let vicine = 99; c.stelle.forEach((s, i) => c.stelle.slice(i + 1).forEach(q => { vicine = Math.min(vicine, Math.hypot(s.x - q.x, s.y - q.y)) })); expect(vicine, c.c).toBeGreaterThan(6.5) // toccabili col dito
    }
  })
  it('ogni abilità del Pokédex ha un testo, e ogni strumento spiegato esiste davvero', () => {
    const a = new Set(DEX.flatMap(d => [...d.a, ...(d.h ? [d.h] : [])])); for (const x of a) expect(ABILITA_TESTI[x], x).toBeTruthy(); expect(Object.keys(ABILITA_TESTI).filter(x => !a.has(x))).toEqual([])
    const o = new Set(Object.values(OGGETTI)); expect(Object.keys(STRUMENTI_TESTI).filter(x => !o.has(x))).toEqual([])
  })
  it('la ricerca non anticipa nulla', () => {
    for (const m of [0, 3, 9, 16, 24]) for (const q of ['dra', 'pal', 'ghe', 'zek', 'lega', 'percorso', 'fuoco', 'league', 'route', 'fire', 'castle', 'ab', 'or']) for (const x of cerca(q, m, 50)) {
      if (x.t === 'voce') expect(VOCI.find(v => v.id === x.id)!.m).toBeLessThanOrEqual(m); if (x.t === 'pokemon') expect(visibile(+x.id, m), x.n + '@' + m).toBe(true); if (x.t === 'luogo') expect(LUOGHI.find(l => l.id === x.id)!.m).toBeLessThanOrEqual(m) }
    expect(cerca('snivy', 0)[0]).toMatchObject({ t: 'pokemon', n: 'Snivy' }); expect(cerca(lang === 'it' ? 'PERCHE la' : 'WHY the', 20).some(x => x.id === 'cartuccia-nera')).toBe(true); expect(cerca('a', 30)).toEqual([])
  })
  it('i rimandi nel testo ricompongono la frase e toccano solo ciò che è aperto', () => {
    for (const v of VOCI) for (const p of v.p) { const r = rimandi(p, v.m); expect(r.map(x => (typeof x === 'string' ? x : x.n)).join('')).toBe(p); for (const x of r) if (typeof x !== 'string' && x.t === 'pk') expect(daQuando(x.id) <= v.m || v.m >= 27).toBe(true) }
    expect(rimandi(lang === 'it' ? 'Sul Percorso 1 e sul Percorso 10 c’è Snivy.' : 'On Route 1 and on Route 10 there’s Snivy.', 5).filter(x => typeof x !== 'string').map(x => (x as { n: string }).n)).toEqual([tr('Route 1'), 'Snivy'])
  })
  it('precedente e successiva girano solo tra le stelle aperte', () => {
    for (const v of VOCI) { const giro = new Set<string>(); let x: string | null = v.id; for (let i = 0; i < 30 && x; i++) { giro.add(x); x = accanto(x, 1, v.m); if (x) expect(VOCI.find(q => q.id === x)!.m).toBeLessThanOrEqual(v.m) } const n = accanto(v.id, 1, v.m); if (n) expect(accanto(n, -1, v.m)).toBe(v.id) }
    expect(luce(VOCI.find(v => v.id === 'ghecis')!, 5, ['ghecis'])).toBe('coperta'); expect(completa('versioni', VOCI.filter(v => v.c === 'versioni').map(v => v.id))).toBe(true); expect(completa('versioni', ['iris'])).toBe(false)
  })
  it('dove allenarsi propone zone aperte, in ordine, con chi dà davvero quei punti', () => {
    for (const m of [1, 8, 15, 30]) for (let s = 0; s < 6; s++) { const l = doveAllenarsi(s, m, 1); expect(new Set(l.map(x => x.loc)).size).toBe(l.length); for (const x of l) { expect(LUOGHI.find(q => q.id === x.loc)!.m).toBeLessThanOrEqual(m); expect(x.media).toBeGreaterThan(0); expect(x.media).toBeLessThanOrEqual(3); expect(x.pura).toBeLessThanOrEqual(1.0001); for (const c of x.chi) { expect(DEX.find(d => d.id === c.id)!.y.some(([k, n]) => k === s && n === c.y)).toBe(true); expect(visibile(c.id, m)).toBe(true) } } }
    expect(doveAllenarsi(5, 30, 0).length).toBe(6)
  })
  it('le voci lette restano nel salvataggio, quelle inventate no', () => { expect(pulisci({ m: 3, voci: ['natura', 'natura', 'boh', 7] }).voci).toEqual(['natura']); expect(pulisci({ m: 3 }).voci).toEqual([]) })
  it('la voce del Pokédex: italiano di Bianco e Nero, senza a capo né doppioni', () => {
    const e = (t: string, l: string, v: string) => ({ flavor_text: t, language: { name: l }, version: { name: v } })
    expect(estrai({ flavor_text_entries: [e('Red', 'en', 'white'), e('Si acco\u00ad\nvaccia\fqui.', 'it', 'white'), e('Si accovaccia qui.', 'it', 'black'), e('Altro', 'it', 'x')] })).toEqual(lang === 'it' ? ['Si accovaccia qui.'] : ['Red']); expect(estrai(null)).toEqual([]); expect(estrai({})).toEqual([])
  })
})
