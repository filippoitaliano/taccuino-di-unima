import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { apriSav, creatura, DIM, leggiPartita } from '../lib/gen5'
import { PEZZI } from '../lib/pezzi'
import { fermataDi, luogoDiMappa, quanteMedaglie } from '../lib/mappe'
import { FERMATE, medaglieA } from '../data/fermate'
import { LUOGHI, luogo } from '../data/luoghi'
// I due .sav sono partite finte generate da PKHeX.Core; i .json dicono che cosa ci legge PKHeX.
const qui = new URL('./campioni/', import.meta.url), sav = (n: string) => new Uint8Array(gunzipSync(readFileSync(new URL(n + '.sav.gz', qui)))), vero = (n: string) => JSON.parse(readFileSync(new URL(n + '.json', qui), 'utf8'))
const STATI: Record<number, string | null> = { 0: null, 8: 'veleno' }

describe('partite di Pokémon Bianco', () => {
  for (const n of ['bianco', 'finito']) it('legge le stesse cose di PKHeX: ' + n, () => {
    const p = leggiPartita(apriSav(sav(n))), v = vero(n); expect(v.valid).toBe(true)
    expect(p).toMatchObject({ gioco: 'bianco', nome: v.nome, tid: v.tid, lingua: v.lingua, ore: v.ore, minuti: v.minuti, soldi: v.soldi, medaglie: v.medaglie, mappa: v.mappa, x: v.x, y: v.y, finito: v.finito, visti: v.visti, presi: v.presi, intera: true })
    expect(p.squadra.map(c => [c.id, c.nome, c.liv, c.ps, c.psMax, c.mosse, c.uovo, c.cromatico, c.forma, c.sesso, c.stato])).toEqual(v.squadra.map((c: Record<string, never>) => [c.id, c.nome, c.liv, c.ps, c.psMax, c.mosse, c.uovo, c.cromatico, c.forma, ['m', 'f', null][c.sesso], STATI[c.stato]]))
    expect(p.squadra.map(c => [c.tiene, c.natura, ...c.pp])).toEqual(v.squadra.map((c: { tiene: number; natura: number; pp: number[]; mosse: number[] }) => [c.tiene, c.natura, ...c.pp.slice(0, c.mosse.length)])); expect(p.borsa).toEqual(v.borsa)
  })
  it('se la prima copia è rovinata usa la riserva, se lo sono tutte e due si ferma', () => {
    const d = sav('bianco'); d.copyWithin(DIM, 0, DIM); d[PEZZI.squadra.ini + 40] ^= 255; expect(leggiPartita(apriSav(d)).squadra).toHaveLength(6); d[DIM + PEZZI.persona.ini + 6] ^= 1; expect(() => apriSav(d)).toThrow(/rovinato/)
    expect(() => apriSav(new Uint8Array(100))).toThrow(/troppo piccolo/); expect(() => apriSav(new Uint8Array(524288).fill(255))).toThrow(/vuoto/); expect(() => apriSav(new Uint8Array(524288).fill(7))).toThrow(/non è un salvataggio/)
  })
  it('un Pokémon letto a metà di una scrittura viene scartato, non mostrato sbagliato', () => { const d = apriSav(sav('bianco')); d[PEZZI.squadra.ini + 8 + 220 + 60] ^= 4; expect(creatura(d, PEZZI.squadra.ini + 8 + 220)).toBeNull(); const p = leggiPartita(d); expect([p.squadra.length, p.intera]).toEqual([5, false]) })
})
describe('dalla partita alle fermate', () => {
  it('ogni luogo delle mappe esiste', () => { for (let i = -2; i < 500; i++) { const l = luogoDiMappa(i); if (l) expect(LUOGHI.some(x => x.id === l), l).toBe(true) } expect([luogoDiMappa(28), luogoDiMappa(40), luogoDiMappa(389), luogoDiMappa(0), luogoDiMappa(9999)]).toEqual(['castelia-city', 'castelia-city', 'nuvema-town', null, null]) })
  it('le medaglie contano sempre, un arrivo solo se torna con le medaglie', () => {
    const f = (n: number, mappa: number, finito = false) => fermataDi({ medaglie: (1 << n) - 1, mappa, finito }); expect(quanteMedaglie(255)).toBe(8)
    expect([f(0, 389), f(0, 397), f(0, 6), f(1, 6), f(1, 16), f(2, 28), f(3, 28), f(8, 136), f(8, 264), f(8, 389, true), f(8, 412, true)]).toEqual([0, 1, 2, 3, 6, 9, 10, 25, 26, 27, 28])
    expect([f(0, 28), f(1, 120), f(3, 412), f(8, 412)]).toEqual([0, 3, 10, 24])
    for (let n = 0; n <= 8; n++) for (let mappa = 0; mappa < 430; mappa++) { const m = f(n, mappa); expect(medaglieA(m)).toBe(n) }
  })
  it('una fermata dedotta apre il luogo in cui ci si trova', () => { for (const [mappa, n] of [[397, 0], [6, 0], [16, 1], [28, 2], [62, 3], [96, 4], [107, 5], [113, 6], [120, 7], [136, 8]] as const) { const m = fermataDi({ medaglie: (1 << n) - 1, mappa, finito: false }); expect(luogo(luogoDiMappa(mappa)!).m, FERMATE[m].nome).toBeLessThanOrEqual(m) } })
})
