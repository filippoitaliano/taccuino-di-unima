import { beforeEach, describe, expect, it, vi } from 'vitest'
vi.hoisted(() => { const nulla = () => {}; Object.assign(globalThis, { localStorage: { getItem: () => null, setItem: nulla, removeItem: nulla }, document: { addEventListener: nulla, createElement: () => ({ getContext: () => null }) }, addEventListener: nulla, matchMedia: () => ({ matches: false, addEventListener: nulla }) }) })
import { SCENETTE, TECHE } from '../data/scenette'
import { luogo, LUOGHI } from '../data/luoghi'
import { SFIDE } from '../data/sfide'
import { luogoDiMappa } from '../lib/mappe'
import { daCura, daLotta, doveE, impara, NOMI_POSTO, POSTI, scorda, useEdifici } from '../lib/edifici'
import { capoDi } from '../ui/Interno'
import { ingombri, libero, piazze } from '../world/passanti'

describe('dove si trova chi gioca', () => {
  beforeEach(() => useEdifici.setState({ imparati: {} }))
  const di = (n: number) => doveE(n, useEdifici.getState().imparati)
  it('ogni interno sta nella città che dice la tabella delle mappe', () => { for (let n = 0; n < 430; n++) { const d = di(n); if (d) expect(luogoDiMappa(n), 'mappa ' + n).toBe(d.loc) } })
  it('l’aperto non è mai un interno', () => { for (const n of [6, 16, 28, 62, 96, 107, 113, 120, 389, 397, 406, 412, 418, 329, 9999, -1]) expect(di(n)).toBeNull() })
  it('le otto palestre stanno nelle otto città con un capopalestra', () => { const c = [7, 19, 29, 63, 97, 108, 114, 121].map(n => di(n)!); expect(c.every(d => d.tipo === 'palestra' && d.certo)).toBe(true); expect(new Set(c.map(d => d.loc)).size).toBe(8); for (const d of c) expect(capoDi(d.loc, 'fuoco'), d.loc).toBeTruthy() })
  it('il Centro si impara dalla prima cura, uno per città', () => {
    expect(di(9)!.tipo).toBeNull(); expect(daCura(9, {})).toBe('centro'); impara(9, 'centro'); expect(di(9)).toMatchObject({ tipo: 'centro', certo: false })
    expect(daCura(9, useEdifici.getState().imparati)).toBeNull(); expect(daCura(12, useEdifici.getState().imparati)).toBeNull(); expect(daCura(20, useEdifici.getState().imparati)).toBe('centro')
  })
  it('la scuola si riconosce dalla prima lotta in classe', () => { expect(daLotta(10, {})).toBe('scuola'); expect(daLotta(10, { 10: 'casa' })).toBe('scuola'); expect(daLotta(10, { 10: 'scuola' })).toBeNull(); for (const n of [6, 7, 20, 390]) expect(daLotta(n, {}), 'mappa ' + n).toBeNull() })
  it('una cura altrove non inganna', () => { expect(daCura(7, {})).toBeNull(); expect(daCura(6, {})).toBeNull(); expect(daCura(390, {})).toBe('casa'); expect(daCura(419, {})).toBeNull() })
  it('quello che si dice a mano vale, e si può disfare', () => { impara(35, 'fuori'); expect(di(35)).toBeNull(); scorda(35); expect(di(35)).toMatchObject({ tipo: null, dubbio: true }); impara(7, 'casa'); expect(di(7)!.tipo).toBe('palestra') })
})
describe('la vita negli edifici', () => {
  it('ogni posto ha un nome e abbastanza scenette, anche per chi viaggia con un solo compagno', () => { for (const p of POSTI) { expect(NOMI_POSTO[p]).toBeTruthy(); expect(SCENETTE[p].filter(x => !x.includes('{b}')).length, p).toBeGreaterThanOrEqual(2) } expect(TECHE).toHaveLength(3) })
  it('le scenette non citano personaggi, luoghi o sfide', () => { const t = [...Object.values(SCENETTE).flat(), ...TECHE.flatMap(x => [x.n, x.t])].join(' '); for (const n of [...LUOGHI.map(l => l.n), ...SFIDE.map(s => s.nome).filter(n => n.length > 1)]) expect(new RegExp(`(^|[^\\p{L}])${n.replace(/[()]/g, '.')}(?!\\p{L})`, 'u').test(t), n).toBe(false) })
  it('i rivali non hanno una medaglia: si sfidano fuori dalle palestre', () => { for (const s of SFIDE.filter(x => x.nome === 'N')) expect(s.premio?.startsWith('Medaglia') ?? false, s.id).toBe(false) })
})
describe('chi passeggia in città', () => {
  it('trova dove camminare in ogni città, sempre all’asciutto e lontano dai muri', () => { for (const l of LUOGHI.filter(l => l.k === 'citta')) { const o = [{ x: l.x, y: l.y, r: 1 }], p = piazze(l.id, o); expect(p.length, l.id).toBeGreaterThan(5); for (const [x, y] of p) expect(libero(x, y, x, y, o), l.id).toBe(true) } })
  it('non attraversa le case', () => { const l = luogo('nacrene-city'); expect(libero(l.x - 1, l.y, l.x + 1, l.y, [{ x: l.x, y: l.y, r: 0.6 }])).toBe(false); expect(ingombri([], 0, 1, 1)).toEqual([]) })
})
