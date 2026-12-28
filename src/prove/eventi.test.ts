import { describe, expect, it } from 'vitest'
import nomi from '../data/gen/items.json'
import slug from '../data/gen/itemslug.json'
import { confrontaEventi, nuoviNelBox, raduna, type Evento, type Istantanea } from '../lib/eventi'
import type { Creatura } from '../lib/gen5'
import { gemelli, type Lotta } from '../lib/diretta'
import { aCheServe, urlOggetto } from '../lib/oggetti'
import { macchina } from '../lib/borsa'

const cr = (pid: number, id: number, x: Partial<Creatura> = {}) => ({ pid, id, liv: 6, ps: 22, psMax: 22, mosse: [33, 39], tiene: 0, uovo: false, nome: '', cromatico: false, st: [22, 12, 11, 10, 11, 11], ...x }) as Creatura
const ist = (x: Partial<Istantanea> = {}): Istantanea => ({ tid: 7, nome: 'Prova', tempo: 60, borsa: [[17, 2], [4, 5]], soldi: 3000, squadra: [cr(1, 498)], presi: [498], lotta: false, ...x })
const chiavi = (e: Evento[]) => e.map(x => x.k), gia = new Set([1])

describe('che cosa è appena successo', () => {
  it('la prima volta, o con un’altra partita, non annuncia niente', () => { expect(confrontaEventi(null, ist(), gia)).toEqual([]); expect(confrontaEventi(ist(), ist({ tid: 8, borsa: [[1, 1]] }), gia)).toEqual([]) })
  it('un oggetto trovato', () => { expect(confrontaEventi(ist(), ist({ borsa: [[17, 3], [4, 5]] }), gia)).toEqual([{ k: 'oggetti', cose: [{ id: 17, n: 1, tot: 3 }], soldi: 0 }]) })
  it('la spesa al negozio, con il conto', () => { expect(confrontaEventi(ist(), ist({ borsa: [[17, 2], [4, 15], [12, 1]], soldi: 1000 }), gia)).toEqual([{ k: 'oggetti', cose: [{ id: 4, n: 10, tot: 15 }, { id: 12, n: 1, tot: 1 }], soldi: 2000 }]) })
  it('usare o vendere un oggetto non è una notizia', () => { expect(confrontaEventi(ist(), ist({ borsa: [[17, 1], [4, 5]] }), gia)).toEqual([]); expect(confrontaEventi(ist(), ist({ borsa: [[4, 5]], soldi: 3300 }), gia)).toEqual([]) })
  it('riprendere uno strumento a un compagno non è trovarlo', () => { const a = ist({ squadra: [cr(1, 498, { tiene: 155 })] }); expect(confrontaEventi(a, ist({ borsa: [[17, 2], [4, 5], [155, 1]] }), gia)).toEqual([]); expect(confrontaEventi(a, ist({ borsa: [[17, 2], [4, 5], [155, 2]] }), gia)).toEqual([{ k: 'oggetti', cose: [{ id: 155, n: 1, tot: 2 }], soldi: 0 }]) })
  it('un salvataggio ricaricato, o troppo tempo dopo: silenzio', () => { expect(confrontaEventi(ist(), ist({ tempo: 50, borsa: [[17, 9]] }), gia)).toEqual([]); expect(confrontaEventi(ist(), ist({ tempo: 200, borsa: [[17, 9]] }), gia)).toEqual([]) })
  it('una cattura, la prima della specie', () => { const e = confrontaEventi(ist(), ist({ squadra: [cr(1, 498), cr(2, 504)], presi: [498, 504] }), gia); expect(e).toMatchObject([{ k: 'preso', nuovo: true, box: null }]) })
  it('chi torna dal PC non è una cattura', () => { expect(confrontaEventi(ist(), ist({ squadra: [cr(1, 498), cr(2, 504)] }), new Set([1, 2]))).toEqual([]) })
  it('con la squadra piena: prima il Pokédex, poi il Box', () => { expect(confrontaEventi(ist(), ist({ presi: [498, 504] }), gia)).toEqual([{ k: 'dex', id: 504 }]); const c = { ...cr(9, 504), box: 0 }; expect(nuoviNelBox([c, { ...cr(1, 498), box: 0 }], ['Box 1'], gia, new Set([498]))).toMatchObject([{ k: 'preso', nuovo: true, box: 'Box 1' }]) })
  it('livello, statistiche e mossa nuova', () => { const e = confrontaEventi(ist(), ist({ lotta: true, soldi: 3100, squadra: [cr(1, 498, { liv: 7, mosse: [33, 39, 52], st: [24, 13, 12, 11, 12, 12], psMax: 24, ps: 20 })] }), gia); expect(chiavi(e)).toEqual(['livello', 'mossa', 'premio']); expect(e[0]).toMatchObject({ da: 6, su: [2, 1, 1, 1, 1, 1] }); expect(e[2]).toEqual({ k: 'premio', n: 100 }) })
  it('un’evoluzione non diventa anche livello, cattura o Pokédex', () => { expect(confrontaEventi(ist(), ist({ squadra: [cr(1, 499, { liv: 17, psMax: 60, ps: 60 })], presi: [498, 499] }), gia)).toMatchObject([{ k: 'evolve', da: 498 }]) })
  it('un uovo che si schiude', () => { expect(confrontaEventi(ist({ squadra: [cr(1, 498), cr(3, 511, { uovo: true })] }), ist({ squadra: [cr(1, 498), cr(3, 511, { liv: 1 })], presi: [498, 511] }), gia)).toMatchObject([{ k: 'nato' }]) })
  it('al tappeto uno, o tutti', () => { const due = [cr(1, 498), cr(2, 504)]; expect(chiavi(confrontaEventi(ist({ squadra: due }), ist({ squadra: [cr(1, 498, { ps: 0 }), cr(2, 504)] }), new Set([1, 2])))).toEqual(['ko']); expect(chiavi(confrontaEventi(ist(), ist({ squadra: [cr(1, 498, { ps: 0 })] }), gia))).toEqual(['stremati']) })
  it('le cure del Centro Pokémon, non quelle di una Pozione né quelle appena dopo una lotta', () => {
    const male = ist({ squadra: [cr(1, 498, { ps: 5 })] }); expect(chiavi(confrontaEventi(male, ist(), gia))).toEqual(['cura'])
    expect(confrontaEventi(male, ist({ borsa: [[17, 1], [4, 5]] }), gia)).toEqual([]); expect(confrontaEventi(male, ist({ lotta: true }), gia)).toEqual([])
  })
})
describe('il riepilogo dei livelli', () => {
  const c = (pid: number, liv: number) => ({ pid, id: 498, liv }) as unknown as Creatura
  it('raccoglie livelli, mosse di chi è salito e premio, e lascia il resto com’era', () => {
    const l: Evento[] = [{ k: 'mossa', c: c(1, 9), mossa: 52 }, { k: 'livello', c: c(1, 9), da: 8, su: [2, 1, 1, 1, 0, 1] }, { k: 'livello', c: c(2, 7), da: 6, su: [1, 0, 0, 0, 0, 1] }, { k: 'mossa', c: c(3, 5), mossa: 33 }, { k: 'ko', c: c(3, 5) }, { k: 'premio', n: 120 }], q = raduna(l)
    expect(q.map(e => e.k)).toEqual(['crescita', 'mossa', 'ko']); const g = q[0] as Extract<Evento, { k: 'crescita' }>; expect(g.v.map(x => [x.c.pid, x.da, x.mosse])).toEqual([[1, 8, [52]], [2, 6, []]]); expect(g.premio).toBe(120)
  })
  it('senza livelli non cambia niente', () => { const l: Evento[] = [{ k: 'premio', n: 80 }, { k: 'cura' }]; expect(raduna(l)).toBe(l) })
})
describe('due Pokémon identici di fila', () => {
  const x = (ps: number, liv = 12) => ({ id: 504, ps, psMax: 34, liv }), l = (suo: number, mio = 40): Lotta => ({ mio: [{ id: 498, ps: mio, psMax: 40, liv: 14 }], suo: [x(suo)], solo: false, vivi: 1, tanti: false })
  const segui = (...v: Lotta[]) => v.reduce<Lotta | null>((p, o) => gemelli(o, p), null)!
  it('se il primo cade e ne entra uno uguale, è un altro', () => { expect(segui(l(34), l(10), l(0), l(34)).gemelli).toEqual([0, 1]); expect(segui(l(34), l(0), l(34), l(5), l(0), l(0), l(34)).gemelli).toEqual([0, 2]); expect(segui(l(9), l(9, 0), l(9, 40)).gemelli).toEqual([1, 0]) })
  it('una Pozione non fa entrare nessuno', () => { expect(segui(l(34), l(4), l(24)).gemelli).toBeUndefined() })
})
describe('gli oggetti', () => {
  const ids = Object.keys(nomi).map(Number)
  it('ognuno ha un’immagine', () => { expect(ids.filter(i => !urlOggetto(i))).toEqual([]); expect(ids.filter(i => macchina(i) && (slug as Record<string, string>)[i])).toEqual([]) })
  it('ognuno sa a che cosa serve', () => { for (const i of ids) { const t = aCheServe(i); expect(t.length, nomi[i as unknown as keyof typeof nomi]).toBeGreaterThan(12); expect(t).toMatch(/[.!]$/) } })
})
