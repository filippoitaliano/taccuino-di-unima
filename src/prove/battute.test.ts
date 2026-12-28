import { describe, expect, it, vi } from 'vitest'
vi.hoisted(() => { const nulla = () => {}; Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: nulla, removeItem: nulla } }) })
import { battute, type Foto } from '../lib/battute'
import { cammino, chiaveP, faseDi, segna, usePalestre } from '../lib/palestra'

const c = (id: number, ps: number, liv = 20, psMax = 60) => ({ id, ps, liv, psMax }), f = (mio: ReturnType<typeof c> | null, suo: ReturnType<typeof c> | null, gemelli: [number, number] = [0, 0]) => ({ mio, suo, gemelli }) as unknown as Foto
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
describe('il cammino in palestra', () => {
  it('avanza con le sfide vinte, con chi comanda e con la medaglia', () => {
    const q = chiaveP('mia', 'striaton-city'), ora = (v = false) => faseDi(cammino(usePalestre.getState().di, q), v); expect(ora()).toBe('sala'); segna(q, x => ({ ...x, vinti: x.vinti + 1 })); expect(ora()).toBe('allenatori'); segna(q, x => ({ ...x, capo: true })); expect(ora()).toBe('capo'); expect(ora(true)).toBe('vinta')
    expect(cammino(usePalestre.getState().di, chiaveP('altra', 'striaton-city'))).toEqual({ vinti: 0, capo: false })
  })
})
