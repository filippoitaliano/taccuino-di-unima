import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LUOGHI } from '../data/luoghi'
import { squadraDi } from '../data/sfide'
import { chiPortare, crescita, daFile, doppioni, giaFatti, giudizio, incontro, prossime, ricorda, tutti, unaVolta } from '../lib/cartuccia'
import { annota, confronta, NUOVO, racconta, tappe, type Istante } from '../lib/diario'
import { apriSav, leggiPartita, type Creatura } from '../lib/gen5'
import { lang } from '../i18n'

const dati = (n: string) => apriSav(new Uint8Array(gunzipSync(readFileSync(new URL(`./campioni/${n}.sav.gz`, import.meta.url))))), D = dati('bianco'), P = leggiPartita(D), K = ricorda(P, daFile(D), 1)
describe('memoria della cartuccia', () => {
  it('mette insieme squadra e Box', () => { expect(tutti(K)).toHaveLength(P.squadra.filter(c => !c.uovo).length + 9); expect(tutti(K).filter(x => x.dove === 'Amici')).toHaveLength(5); expect(doppioni(K)[0]).toEqual([504, 2]) })
  it('non perde i Box quando arrivano solo le cose veloci', () => { expect(ricorda(P, { box: null, pensione: null, inizio: null }, 2).box).toBeNull(); expect(K.box!.dentro).toHaveLength(9) })
  it('consiglia chi portare senza ripetere le specie', () => { const v = chiPortare(K, squadraDi('camelia').map(([id, liv, mosse]) => ({ id, liv, mosse })), 6); expect(v.length).toBeGreaterThan(2); expect(new Set(v.map(x => x.x.c.id)).size).toBe(v.length); expect(v[0].vinte).toBeGreaterThanOrEqual(v.at(-1)!.vinte) })
  it('racconta la carta d’identità', () => {
    const c = P.squadra[0]; expect(incontro(c)).toMatch(lang === 'it' ? /livello 5, il 31 ottobre 2026/ : /at level 5, .*October 31, 2026/); const x = crescita(c); expect(x.fatta).toBeGreaterThan(0); expect(x.fatta).toBeLessThan(1); expect(x.manca).toBeGreaterThan(0)
    expect(prossime({ id: 499, liv: 31, mosse: c.mosse }).evolve).toEqual({ id: 500, liv: 36 }); expect(giudizio([31, 31, 31, 31, 31, 31])).toMatchObject({ stelle: 4, top: 6 })
  })
  it('gli eventi letti dalla cartuccia puntano alle note giuste', () => {
    const tutto = new Uint8Array(0x3ec).fill(0xff); tutto[131 * 2] = 2; tutto[131 * 2 + 1] = 0; tutto[145 * 2] = 4; tutto[145 * 2 + 1] = 0
    const n = giaFatti(tutto).map(k => { const [l, i] = k.split(':'); return LUOGHI.find(x => x.id === l)!.p[+i][2] }); expect(n).toHaveLength(7)
    for (const p of [/Cottonee/, /foss?il/, /Pansage/, /uovo|egg/, /Volcarona/, /Virizion/, /Victini/]) expect(n.some(t => p.test(t)), String(p)).toBe(true)
    expect(giaFatti(new Uint8Array(0x3ec))).toEqual([]); const ids = new Set(LUOGHI.map(l => l.id)); for (const u of unaVolta(K)) { expect(ids).toContain(u.loc); expect(u.m).toBeGreaterThanOrEqual(LUOGHI.find(l => l.id === u.loc)!.m) }
  })
})
describe('diario', () => {
  const base = (): Istante => ({ tid: 1, nome: 'Zoè', loc: 'route-1', squadra: structuredClone(P.squadra), medaglie: 1, presi: [499, 507], soldi: 100, suo: null, selvatico: false }), muta = (i: Istante, k: number, v: Partial<Creatura>) => { i.squadra[k] = { ...i.squadra[k], ...v }; return i }
  it('annota solo ciò che cambia', () => {
    const a = base(); expect(confronta(a, base(), 1)).toEqual([]); expect(confronta(null, a, 1)[0].k).toBe('inizio')
    const b = muta(muta(base(), 0, { id: 500, liv: 36 }), 1, { liv: a.squadra[1].liv + 1 }); b.loc = 'accumula-town'; b.medaglie = 3; b.presi = [499, 507, 500, 504]
    expect(confronta(a, b, 1).map(f => f.k)).toEqual(['luogo', 'evolve', 'livello', 'dex', 'medaglia']); expect(confronta(a, b, 1).map(racconta)).toEqual(lang === 'en' ? ['Arrived: Accumula Town.', 'Pignite evolved: now it’s Emboar.', `${a.squadra[1].nome} grew to level ${a.squadra[1].liv + 1}.`, 'Patrat has joined the Pokédex.', 'Basic Badge, won.'] : ['Arrivo: Quattroventi.', 'Pignite si è evoluto: ora è Emboar.', `${a.squadra[1].nome} è salito al livello ${a.squadra[1].liv + 1}.`, 'Patrat è entrato nel Pokédex.', 'Medaglia Base, conquistata.'])
  })
  it('riconosce catture, cromatici e svenimenti', () => {
    const a = base(), b = base(); a.squadra = a.squadra.slice(0, 2); b.squadra = [...a.squadra, { ...a.squadra[0], pid: 77, id: 543, liv: 9, nome: 'Venipede', cromatico: true }]; b.presi = [...a.presi, 543]; expect(confronta(a, b, 1).map(f => [f.k, f.id])).toEqual([['cromatico', 543]])
    const c = muta(base(), 0, { ps: 0 }); expect(confronta(base(), c, 1)[0]).toMatchObject({ k: 'ko', id: 499 })
  })
  it('chi torna dal Box non è una nuova cattura', () => { const a = base(), b = base(); a.squadra = a.squadra.slice(1); expect(confronta(a, b, 1)).toEqual([]) })
  it('conta gli incontri e divide le sessioni', () => {
    let d = NUOVO(1, 'Zoè'), a: Istante | null = null; const vai = (i: Istante, t: number) => { d = annota(d, confronta(a, i, t), a, i, t); a = i }, con = (id: number, psMax: number): Istante => ({ ...base(), suo: { id, liv: 4, psMax }, selvatico: true })
    vai(base(), 0); vai(con(504, 18), 1e3); vai(con(504, 18), 2e3); vai(base(), 3e3); vai(con(504, 18), 4e3); vai(base(), 5e3); vai(con(506, 19), 6e3); expect(d.conta).toEqual({ 504: 2, 506: 1 }); expect(d.sessioni).toHaveLength(1); expect(d.sessioni[0]).toMatchObject({ lotte: 3, dal: 0, al: 6e3 })
    a = null; vai(base(), 1e8); expect(d.sessioni).toHaveLength(2)
  })
  it('sceglie le tappe che contano', () => { const d = NUOVO(1, 'Zoè'), v = LUOGHI.slice(0, 30); d.fatti = v.flatMap((l, i) => [{ t: i, k: 'luogo' as const, l: l.id }, ...(i === 17 ? [{ t: i, k: 'medaglia' as const, l: l.id, n: 0 }] : [])]); const t = tappe(d, 8); expect(t).toHaveLength(8); expect(t.map(x => x.l)).toContain(v[17].id); expect(t[0].l).toBe(v[0].id); expect(t.at(-1)!.l).toBe(v[29].id) })
})
