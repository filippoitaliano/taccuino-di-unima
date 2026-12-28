import { describe, expect, it, vi } from 'vitest'
vi.hoisted(() => { const nulla = () => {}; Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: nulla, removeItem: nulla } }) })
import { battute, type Foto } from '../lib/battute'
import { gemelli, indaga, type Lotta } from '../lib/diretta'
import { cammino, chiaveP, faseDi, segna, usePalestre } from '../lib/palestra'

const c = (id: number, ps: number, liv = 20, psMax = 60) => ({ id, ps, liv, psMax }), f = (mio: ReturnType<typeof c> | null, suo: ReturnType<typeof c> | null, gemelli: number[] = []): Foto => ({ mio: [mio, null], suo: [suo, null], gemelli }), f2 = (mio: (ReturnType<typeof c> | null)[], suo: (ReturnType<typeof c> | null)[], gemelli: number[] = []): Foto => ({ mio, suo, gemelli })
const k = (p: Foto | null, o: Foto) => battute(p, o).map(b => b.k + ('mio' in b ? (b.mio ? ':mio' : ':suo') : '') + (b.k === 'colpo' && b.ko ? ':ko' : ''))
describe('il racconto di una lotta', () => {
  it('all’inizio entrano tutti e due', () => expect(k(null, f(c(499, 60), c(504, 24))).filter(x => x.startsWith('entra')).sort()).toEqual(['entra:mio', 'entra:suo']))
  it('se non cambia niente non succede niente', () => { const a = f(c(499, 60), c(504, 24)); expect(k(a, a)).toEqual([]) })
  it('un colpo mio, uno suo, e il KO', () => {
    expect(k(f(c(499, 60), c(504, 24)), f(c(499, 60), c(504, 10)))).toEqual(['colpo:mio']); expect(k(f(c(499, 60), c(504, 24)), f(c(499, 41), c(504, 24)))).toEqual(['colpo:suo'])
    expect(k(f(c(499, 60), c(504, 24)), f(c(499, 60), c(504, 0)))).toEqual(['colpo:mio:ko'])
  })
  it('chi cade viene colpito prima che entri il prossimo, anche se è identico', () => {
    const altro = k(f(c(499, 60), c(504, 24)), f(c(499, 60), c(509, 24))), uguale = k(f(c(499, 60), c(504, 0)), f(c(499, 60), c(504, 24), [0, 1])); expect(altro.at(-1)).toBe('entra:suo'); expect(uguale).toContain('entra:suo'); expect(uguale).not.toContain('cura:suo')
  })
  it('una cura e un livello non sono colpi', () => { expect(k(f(c(499, 20), c(504, 24)), f(c(499, 50), c(504, 24)))).toEqual(['cura:mio']); expect(k(f(c(499, 20), c(504, 24)), f(c(499, 23, 21, 63), c(504, 24)))).toContain('livello:mio') })
})
describe('due contro due', () => {
  const q = (p: Foto | null, o: Foto) => battute(p, o).map(b => `${b.k}:${b.mio ? 'mio' : 'suo'}:${b.posto}`), A = [c(499, 60), c(520, 50)], B = [c(504, 24), c(506, 20)]
  it('entrano in quattro', () => expect(q(null, f2(A, B)).sort()).toEqual(['entra:mio:0', 'entra:mio:1', 'entra:suo:0', 'entra:suo:1']))
  it('un colpo va a chi lo prende, anche se è il secondo, e chi cade lascia vuoto il suo posto', () => { expect(q(f2(A, B), f2(A, [B[0], c(506, 3)]))).toEqual(['colpo:mio:1']); expect(q(f2(A, B), f2([A[0], c(520, 0)], [c(504, 4), B[1]]))).toEqual(['colpo:mio:0', 'colpo:suo:1']); expect(q(f2(A, [B[0], c(506, 0)]), f2(A, [B[0], c(509, 30)]))).toEqual(['entra:suo:1']) })
  it('se ci si accorge dopo che è in doppio, entrano solo i due che mancano; chi è già a terra non entra', () => { expect(q(f(A[0], B[0]), f2(A, B))).toEqual(['entra:suo:1', 'entra:mio:1']); expect(q(f(A[0], B[0]), f2([A[0], c(520, 0)], B))).toEqual(['entra:suo:1']) })
})
describe('capire se la lotta è in doppio', () => {
  const l = (mio: ReturnType<typeof c>[], suo: ReturnType<typeof c>[]): Lotta => ({ mio: mio.slice(0, 1), suo: suo.slice(0, 1), solo: false, vivi: 2, tanti: false, forse: { mio: mio.slice(1), suo: suo.slice(1) } }), segui = (...v: Lotta[]) => v.reduce<Lotta | null>((p, o) => indaga(o, p), null)!, A = [c(499, 60), c(520, 50)], B = [c(504, 24), c(506, 20)]
  it('finché non c’è una prova non si svela la panchina', () => { const x = segui(l(A, B), l(A, [c(504, 9), B[1]]), l([c(499, 30), A[1]], [c(504, 0), B[1]])); expect([x.doppia, x.suo.length]).toEqual([undefined, 1]) })
  it('se il secondo perde PS e il primo non si è mosso, sono in quattro, e ci restano', () => { for (const dopo of [l(A, [B[0], c(506, 8)]), l([A[0], c(520, 31)], B)]) { const x = segui(l(A, B), dopo, l(A, B)); expect([x.doppia, x.incerta, x.mio.length, x.suo.length, x.forse]).toEqual([true, undefined, 2, 2, undefined]) } })
  it('se i due si scambiano è un cambio: in campo ce n’è uno', () => { const x = segui(l(A, B), l([A[1], c(499, 12)], B)); expect([x.doppia, x.suo.length, x.mio[0].id]).toEqual([false, 1, 520]) })
  it('due dell’erba scura escono insieme', () => { const x = indaga(l(A, B), null, true); expect([x.doppia, x.incerta, x.coppia, x.suo.length]).toEqual([true, true, true, 2]) })
  it('chi cade e ha un gemello si riconosce in ogni posto', () => { const d = (b: number): Lotta => ({ ...l(A, B), mio: A, suo: [B[0], c(506, b)], forse: undefined, doppia: true }); expect([d(20), d(0), d(20)].reduce<Lotta | null>((p, o) => gemelli(o, p), null)!.gemelli).toEqual([0, 0, 0, 1]) })
})
describe('il cammino in palestra', () => {
  it('avanza con le sfide vinte, con chi comanda e con la medaglia', () => {
    const q = chiaveP('mia', 'striaton-city'), ora = (v = false) => faseDi(cammino(usePalestre.getState().di, q), v); expect(ora()).toBe('sala'); segna(q, x => ({ ...x, vinti: x.vinti + 1 })); expect(ora()).toBe('allenatori'); segna(q, x => ({ ...x, capo: true })); expect(ora()).toBe('capo'); expect(ora(true)).toBe('vinta')
    expect(cammino(usePalestre.getState().di, chiaveP('altra', 'striaton-city'))).toEqual({ vinti: 0, capo: false })
  })
})
