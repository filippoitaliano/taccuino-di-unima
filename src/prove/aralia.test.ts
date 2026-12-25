import { beforeEach, describe, expect, it } from 'vitest'
import { CURIOSITA, DA_LONTANO, FAMIGLIE, MOMENTI, NEI_LUOGHI, NELLE_TAPPE, SPECIE, STRUMENTI, type Detto } from '../data/aralia'
import { VOCI } from '../data/enciclopedia'
import { ULTIMA } from '../data/fermate'
import { LUOGHI } from '../data/luoghi'
import { OGGETTI } from '../lib/borsa'
import { UNIMA } from '../lib/dati'
import type { Evento } from '../lib/eventi'
import type { Creatura } from '../lib/gen5'
import { useAuto } from '../lib/auto'
import { appunti, arrivo, ascolta, base, battutePer, chiama, delLuogo, dettePer, dettoDi, metaDi, parla, prossima, scordaCoda, useAralia, useMemoria, zitta, type Battuta } from '../lib/aralia'
import { useStato, VUOTO } from '../lib/stato'

const tutti: [string, Detto][] = [...Object.entries(NEI_LUOGHI).flatMap(([k, l]) => l.map((d, i): [string, Detto] => [`l:${k}:${i}`, d])), ...Object.entries(NELLE_TAPPE).map(([k, d]): [string, Detto] => ['t:' + k, d]), ...Object.entries(STRUMENTI).map(([k, d]): [string, Detto] => ['o:' + k, d]), ...FAMIGLIE.map((f): [string, Detto] => ['f:' + f.k, f.d]), ...Object.keys(SPECIE).map((k): [string, Detto] => ['s:' + k, dettoDi('s:' + k)!]), ...Object.entries(MOMENTI).map(([k, d]): [string, Detto] => ['k:' + k, d]), ...CURIOSITA.map((d, i): [string, Detto] => ['c:' + i, d]), ['k:lontano', DA_LONTANO]]
const c = (id: number, altro: Partial<Creatura> = {}) => ({ id, pid: id, cromatico: false, liv: 5, uovo: false, ...altro }) as unknown as Creatura
const chiavi = (l: Battuta[]) => l.map(b => b.k)

describe('i testi della Professoressa', () => {
  it('ha qualcosa da dire in ogni luogo e su ogni famiglia di Unima', () => {
    for (const l of LUOGHI) expect(delLuogo(l.id, l.m, []), l.id).not.toBeNull()
    expect(Object.keys(NEI_LUOGHI).filter(k => !LUOGHI.some(l => l.id === k))).toEqual([]); expect(UNIMA.filter(d => d.id < 647 && !SPECIE[base(d.id)]).map(d => d.n)).toEqual([])
  })
  it('è breve, e non si rivolge a nessuno al maschile o al femminile', () => {
    for (const [k, d] of tutti) { expect(d.t.length, k).toBeLessThanOrEqual(190); expect(d.t.length, k).toBeGreaterThan(40); expect(d.t, k).not.toMatch(/\b(sei (stat[oa]|arrivat[oa]|brav[oa]|pront[oa]|diventat[oa])|brav[oa] ?[!,]|benvenut[oa]|sei campion[ei]|allenator[ei] mio|car[oa] mi[oa])\b/i); expect(d.t.replaceAll('{nome}', ''), k).not.toMatch(/[{}]|--|\s{2}/) }
  })
  it('ogni chiave si ritrova, e i rimandi portano a voci che esistono', () => {
    expect(new Set(tutti.map(x => x[0])).size).toBe(tutti.length); for (const [k, d] of tutti) { expect(dettoDi(k), k).toEqual(d); if (d.v) expect(VOCI.some(v => v.id === d.v), `${k} → ${d.v}`).toBe(true) }
    for (const k of Object.keys(STRUMENTI)) expect(OGGETTI[k], k).toBeTruthy()
  })
  it('il bottone non porta mai a una pagina ancora coperta', () => {
    for (let m = 0; m <= ULTIMA; m++) for (const [k, d] of tutti) { const x = metaDi({ k, d }, m); if (x?.t === 'voce') expect(VOCI.find(v => v.id === x.id)!.m).toBeLessThanOrEqual(m) }
    expect(delLuogo('giant-chasm', 27, [])).toBeNull(); expect(delLuogo('pinwheel-forest', 6, ['l:pinwheel-forest:0'])).toBeNull(); expect(delLuogo('pinwheel-forest', 8, ['l:pinwheel-forest:0'])?.k).toBe('l:pinwheel-forest:1')
  })
})
describe('che cosa commenta', () => {
  const per = (e: Evento[], presi = 20, dette: string[] = [], m = 12) => battutePer(e, presi, m, dette, 0)
  it('strumenti: quelli speciali per nome, gli altri una volta per famiglia', () => {
    const o = (...ids: number[]): Evento => ({ k: 'oggetti', cose: ids.map(id => ({ id, n: 1, tot: 1 })), soldi: 0 })
    expect(chiavi(per([o(231)]))).toEqual(['o:231']); expect(chiavi(per([o(231)], 20, ['o:231']))).toEqual([]); expect(chiavi(per([o(17, 26)]))).toEqual(['f:pozioni']); expect(chiavi(per([o(330)]))).toEqual(['f:mt']); expect(chiavi(per([o(4)], 20, ['f:ball']))).toEqual([])
  })
  it('catture: la prima, le specie nuove, i cromatici e le forme evolute', () => {
    expect(chiavi(per([{ k: 'preso', c: c(504), nuovo: true, box: null }], 2, [], 0))).toEqual(['k:presoPrimo', 's:504']); expect(chiavi(per([{ k: 'preso', c: c(504), nuovo: false, box: null }]))).toEqual([])
    expect(chiavi(per([{ k: 'preso', c: c(505), nuovo: true, box: null }]))).toEqual(['s:504']); expect(chiavi(per([{ k: 'preso', c: c(504, { cromatico: true }), nuovo: false, box: null }]))).toEqual(['k:cromatico'])
    expect(chiavi(per([{ k: 'preso', c: c(25), nuovo: true, box: null }]))).toEqual(['k:lontano']); expect(chiavi(per([{ k: 'dex', id: 506 }], 10))).toEqual(['s:506', 'k:dex10'])
  })
  it('evoluzioni, sconfitte e ore: la prima volta in un modo, la seconda in un altro, poi basta', () => {
    const e: Evento[] = [{ k: 'evolve', c: c(507), da: 506 }], k: Evento[] = [{ k: 'stremati' }]
    expect(chiavi(per(e))).toEqual(['k:evolve']); expect(chiavi(per(e, 20, ['k:evolve']))).toEqual(['k:evolveSolo']); expect(chiavi(per(e, 20, ['k:evolve', 'k:evolveSolo']))).toEqual([])
    expect(chiavi(per(k, 20, ['k:stremati']))).toEqual(['k:stremati2']); expect(chiavi(per([{ k: 'ora', momento: 'notte' }]))).toEqual(['k:notte']); expect(chiavi(per([{ k: 'ora', momento: 'sera' }]))).toEqual([]); expect(chiavi(per([{ k: 'livello', c: c(504), da: 4, su: [] }, { k: 'cura' }]))).toEqual([])
  })
})
describe('quando parla', () => {
  beforeEach(() => { useMemoria.setState({ dette: {} }); scordaCoda(); useAuto.setState({ acceso: true, aralia: true }); useStato.setState({ ...VUOTO, partita: 'p1', iniziato: true, nome: 'Bianca', m: 5 }) })
  const b = (k: string, peso: number, quando = 1000, loc?: string): Battuta => ({ k, d: CURIOSITA[0], peso, quando, loc })
  it('prima le cose importanti; tace su ciò che è vecchio o lontano, e rispetta la pausa', () => {
    expect(prossima([b('a', 1), b('b', 4)], null, 2000, 0)?.k).toBe('b'); expect(prossima([b('a', 4)], null, 200000, 0)).toBeNull(); expect(prossima([b('a', 3, 1000, 'route-1')], 'route-2', 2000, 0)).toBeNull()
    expect(prossima([b('a', 4)], null, 2000, 9000)).toBeNull(); expect(prossima([b('a', 6)], null, 2000, 9000)?.k).toBe('a')
  })
  it('si presenta una volta sola, poi racconta il posto, e non si ripete', () => {
    parla(); expect(useAralia.getState().ora?.k).toBe('t:0'); arrivo('route-3'); parla(); expect(useAralia.getState().ora?.k).toBe('t:0'); zitta(false); parla(); expect(useAralia.getState().ora).toBeNull()
    useAralia.setState({ muta: 0 }); parla(); expect(useAralia.getState().ora?.k).toBe('l:route-3:0'); zitta(false); useAralia.setState({ muta: 0 }); arrivo('route-2'); arrivo('route-3'); parla(); expect(useAralia.getState().ora?.k).not.toBe('l:route-3:0')
    expect(dettePer('p1').slice(0, 2)).toEqual(['t:0', 'l:route-3:0']); expect(appunti(dettePer('p1')).at(-1)!.k).toBe('t:0')
  })
  it('commenta la tappa appena raggiunta, non un salvataggio caricato', () => {
    useMemoria.setState({ dette: { p1: ['t:0'] } }); useStato.setState({ m: 6 }); useStato.setState({ m: 7 }); parla(); expect(useAralia.getState().ora?.k).toBe('t:7'); scordaCoda(); useStato.setState({ m: 15 }); parla(); expect(useAralia.getState().ora).toBeNull()
  })
  it('spenta non dice niente da sola, ma risponde se la si chiama', () => {
    for (const spento of [{ acceso: true, aralia: false }, { acceso: false, aralia: true }]) { useAuto.setState(spento); arrivo('route-3'); ascolta([{ k: 'stremati' }], 5); parla(); expect(useAralia.getState().ora).toBeNull(); scordaCoda() }
    chiama('route-3'); expect(useAralia.getState().ora?.k).toBe('l:route-3:0'); const sentite = new Set<string>(); for (let i = 0; i < 40; i++) { const prima = useAralia.getState().ora!.k; chiama('route-3'); const k = useAralia.getState().ora!.k; expect(k).not.toBe(prima); sentite.add(k) } expect(sentite.size).toBeGreaterThanOrEqual(CURIOSITA.length)
  })
  it('ricorda partite diverse, senza accumularne all’infinito', () => { for (const p of ['a', 'b', 'c', 'd', 'e', 'f']) { useStato.setState({ partita: p }); chiama('route-1') } expect(Object.keys(useMemoria.getState().dette)).toEqual(['c', 'd', 'e', 'f']) })
})
