import { describe, expect, it } from 'vitest'
import { FERMATE, ULTIMA } from '../data/fermate'
import { LUOGHI } from '../data/luoghi'
import { SFIDE, squadraDi } from '../data/sfide'
import { FOGLI, LEGGENDE } from '../data/leggende'
import { ISPIRAZIONI } from '../data/ispirazioni'
import { CATEGORIE, VOCI } from '../data/enciclopedia'
import { CURIOSITA, FAMIGLIE, MOMENTI, NEI_LUOGHI, NELLE_TAPPE, SPECIE, STRUMENTI } from '../data/aralia'
import { CONSIGLI } from '../data/squadre'
import { catturabili, DEX, UNICI, UNIMA, ZONE_INCONTRO, daQuando, doveSi, specie, visibile } from '../lib/dati'
import { PERMESSI } from './permessi'

const m_ = (id: string) => LUOGHI.find(l => l.id === id)!.m
// ogni testo dell'app, con la fermata da cui si può leggere
const testi: { dove: string; m: number; t: string; squadra?: number[] }[] = [
  ...FERMATE.flatMap((f, i) => [{ dove: `fermata ${i} fare`, m: i, t: f.fare }, { dove: `fermata ${i} eco`, m: i, t: f.eco }, { dove: `fermata ${i} chiedi`, m: i - 1 < 0 ? 0 : i, t: f.chiedi }]),
  ...LUOGHI.flatMap(l => [{ dove: l.id, m: l.m, t: l.d }, ...l.p.map(p => ({ dove: l.id, m: Math.max(l.m, p[0]), t: p[2] }))]),
  ...SFIDE.map(s => ({ dove: 'sfida ' + s.id, m: s.m, t: [s.ruolo, s.sala, ...s.piano, s.sefuoco, s.seerba, s.seacqua].join(' '), squadra: squadraDi(s.id).map(x => x[0]) })),
  ...LEGGENDE.flatMap(l => [{ dove: 'leggenda ' + l.id, m: l.m, t: l.titolo + ' ' + l.sotto }, ...l.passi.map(p => ({ dove: 'leggenda ' + l.id, m: l.m, t: p.t }))]),
  ...VOCI.map(v => ({ dove: 'voce ' + v.id, m: v.m, t: [v.t, v.s, ...v.p, ...(v.f ?? []).flat()].join(' ') })),
  ...Object.entries(ISPIRAZIONI).map(([id, x]) => ({ dove: 'ispirazione ' + id, m: Math.min(27, daQuando(+id)), t: x.join(' ') })),
  ...Object.entries(NEI_LUOGHI).flatMap(([id, l]) => l.map(x => ({ dove: 'aralia ' + id, m: Math.max(m_(id), x.m ?? 0), t: x.t }))), ...Object.entries(NELLE_TAPPE).map(([m, x]) => ({ dove: 'aralia tappa ' + m, m: +m, t: x.t })),
  ...Object.entries(SPECIE).map(([id, t]) => ({ dove: 'aralia specie ' + id, m: Math.min(27, daQuando(+id)), t, squadra: [+id] })), ...[...Object.values(MOMENTI), ...CURIOSITA, ...FAMIGLIE.filter(f => f.k !== 'fossili').map(f => f.d)].map(x => ({ dove: 'aralia', m: x.m ?? 0, t: x.t })),
  ...Object.entries(STRUMENTI).map(([id, x]) => ({ dove: 'aralia strumento ' + id, m: 8, t: x.t })), // si sentono solo con lo strumento già in borsa
  ...FOGLI.map(f => ({ dove: 'foglio ' + f.id, m: m_(f.l), t: f.t })),
]
const cita = (t: string, n: string) => new RegExp(`(^|[^\\p{L}\\d])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u').test(t)

describe('niente spoiler', () => {
  it('ogni riferimento punta a qualcosa che esiste', () => {
    const ids = new Set(LUOGHI.map(l => l.id)); expect(ids.size).toBe(LUOGHI.length)
    for (const f of FERMATE) expect(ids).toContain(f.luogo)
    for (const l of LEGGENDE) for (const p of l.passi) expect(ids).toContain(p.l)
    for (const f of FOGLI) expect(ids).toContain(f.l)
    for (const s of SFIDE) { expect(ids).toContain(s.luogo); for (const [p] of squadraDi(s.id)) expect(specie(p)).toBeTruthy() }
    for (const z of ZONE_INCONTRO) expect(ids).toContain(z.loc)
    for (const u of UNICI) expect(ids).toContain(u[1])
  })
  it('l’enciclopedia sta in piedi: voci uniche, rimandi veri, stelle raggiungibili', () => {
    const v = new Map(VOCI.map(x => [x.id, x])), luoghi = new Set(LUOGHI.map(l => l.id)); expect(v.size).toBe(VOCI.length)
    for (const x of VOCI) { for (const r of x.v ?? []) expect(v.has(r) && r !== x.id, `${x.id} → ${r}`).toBe(true); if (x.l) { expect(luoghi, x.id).toContain(x.l); expect(m_(x.l), x.id).toBeLessThanOrEqual(x.m) } }
    expect(VOCI.flatMap(x => (x.pk ?? []).filter(p => !visibile(p, x.m)).map(p => `${x.id}@${x.m}: ${specie(p).n}@${daQuando(p)}`)).filter(x => !PERMESSI.includes(x))).toEqual([])
    for (const c of Object.keys(CATEGORIE)) expect(VOCI.filter(x => x.c === c).length).toBeGreaterThanOrEqual(5); expect(Object.keys(ISPIRAZIONI)).toHaveLength(156); for (const d of UNIMA) expect(ISPIRAZIONI[d.id], d.n).toHaveLength(2)
  })
  it('nessun testo nomina un luogo non ancora raggiunto', () => {
    const colpe = testi.flatMap(x => LUOGHI.filter(l => l.m > x.m + 1 && !/^Percorso/.test(l.n) && cita(x.t, l.n)).map(l => `${x.dove}@${x.m}: ${l.n}@${l.m}`))
    expect(colpe.filter(c => !PERMESSI.includes(c))).toEqual([])
  })
  it('nessun testo nomina un Pokémon di Unima non ancora visibile', () => {
    const colpe = testi.flatMap(x => UNIMA.filter(d => !visibile(d.id, x.m) && !(x.squadra ?? []).includes(d.id) && cita(x.t, d.n)).map(d => `${x.dove}@${x.m}: ${d.n}@${daQuando(d.id)}`))
    expect(colpe.filter(c => !PERMESSI.includes(c))).toEqual([])
  })
  it('gli incontri mostrati non arrivano mai da una zona coperta', () => {
    for (let m = 0; m <= ULTIMA; m++) for (const d of DEX) { const x = doveSi(d.id, m); expect(x.zone.every(z => z.m <= m && m_(z.loc) <= m)).toBe(true); expect(x.unici.every(u => u[2] <= m)).toBe(true) }
  })
  it('le leggende volano solo su luoghi già scoperti', () => {
    expect(LEGGENDE.flatMap(l => l.passi.filter(p => m_(p.l) > l.m).map(p => `${l.id}@${l.m}: ${p.l}@${m_(p.l)}`))).toEqual([])
  })
  it('una specie visibile resta visibile e a fine gioco si vedono tutte', () => {
    for (const d of DEX) { let v = false; for (let m = 0; m <= ULTIMA; m++) { const q = visibile(d.id, m); expect(v && !q).toBe(false); v = q } expect(v).toBe(true) }
  })
  it('le squadre consigliate si possono mettere insieme quando dicono', () => {
    for (const l of Object.values(CONSIGLI)) for (const c of l) { expect(c.membri).toHaveLength(6); for (const [id, q] of c.membri) { let r = specie(id); while (r.f) r = specie(r.f); expect(daQuando(r.id), specie(id).n).toBeLessThanOrEqual(q) } }
  })
})
describe('catture', () => {
  it('il Castello Sepolto profondo non si apre alla prima visita', () => { expect(daQuando(563)).toBeGreaterThanOrEqual(16) })
  it('la calcolatrice elenca solo ciò che si affronta davvero', () => { const n = catturabili(12).map(d => d.n); expect(n).toContain('Sandile'); for (const x of ['Conkeldurr', 'Gigalith', 'Snivy', 'Cofagrigus', 'Archen']) expect(n).not.toContain(x) })
})
