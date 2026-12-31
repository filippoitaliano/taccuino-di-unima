// La borsa della partita vera: che cosa c'è dentro e a che cosa può servire adesso.
import { tr } from '../i18n'
import nomi from '../data/gen/items.json'
import { FERMATE } from '../data/fermate'
import { luogo, LUOGHI, STRADE } from '../data/luoghi'
import { evolveIn, IMPARA, livelloEvo, MOSSE, MT, specie, visibile } from './dati'
import { cattura, colpi, migliore, type Combattente } from './lotta'

/** Coppie numero dell'oggetto (come nel gioco) e quantità. */
export type Borsa = [number, number][]
export const OGGETTI = Object.fromEntries(Object.entries(nomi).map(([k, n]) => [k, tr(n)])) as Record<string, string>
/** Strumenti importanti: quelli della loro tasca, dal numero 428 in su. */
const BASE = new Set(Object.keys(nomi).map(Number).filter(i => (i >= 428 && i <= 484) || (i >= 501 && i <= 536) || [574, 575, 577, 578, 616, 617, 621].includes(i) || (i >= 626 && i <= 638)))
const TASCHE = [[0, 0x4d8], [0x4d8, 0x624], [0x624, 0x7d8], [0x7d8, 0x898], [0x898, 0x998]]
export function leggiBorsa(d: Uint8Array): Borsa {
  const out: Borsa = [], visti = new Set<number>()
  for (const [a, b] of TASCHE) for (let o = a; o + 4 <= Math.min(b, d.length); o += 4) { const id = d[o] | (d[o + 1] << 8), n = d[o + 2] | (d[o + 3] << 8); if (!id || !n) continue; if (OGGETTI[id] && n <= 999 && !visti.has(id)) { visti.add(id); out.push([id, n]) } }
  return out
}
export const quanti = (b: Borsa, id: number) => b.find(x => x[0] === id)?.[1] ?? 0
/** Numero di MT (1-95) o di MN (101-106) di un oggetto. */
export const macchina = (id: number) => (id >= 328 && id <= 419 ? id - 327 : id >= 618 && id <= 620 ? id - 525 : id >= 420 && id <= 425 ? id - 319 : null)
export const impara = (id: number, mossa: number) => !!IMPARA[id]?.t.includes(mossa)

// ── catturare ──
export interface Lancio { id: number; n: number; p: number; primo: boolean }
/** Le Ball che hai, dalla più adatta. La Master Ball non si consiglia mai: quella la decidi tu. */
export function palline(b: Borsa, n: { id: number; ps: number; psMax: number; liv: number }, c: { preso: boolean; buio: boolean }): Lancio[] {
  const d = specie(n.id), forza: Record<number, number> = { 2: 2, 3: 1.5, 4: 1, 6: d.t.includes(10) || d.t.includes(6) ? 3 : 1, 7: 1, 8: Math.max(1, (41 - n.liv) / 10), 9: c.preso ? 3 : 1, 10: 1, 11: 1, 12: 1, 13: c.buio ? 3.5 : 1, 14: 1, 15: 5 }
  return b.filter(([id]) => forza[id]).map(([id, q]) => ({ id, n: q, p: cattura(d.c, n.psMax ? n.ps / n.psMax : 1, forza[id], 1), primo: id === 15 })).sort((x, y) => Math.min(y.p, 0.95) - Math.min(x.p, 0.95) || forza[x.id] - forza[y.id] || y.n - x.n) // a parità, o quasi sicure, la più semplice
}

// ── curare ──
const PS: [number, number][] = [[155, 10], [17, 20], [26, 50], [30, 50], [31, 60], [32, 80], [33, 100], [25, 200], [24, 999], [23, 999]]
const STATO: Record<string, number[]> = { sonno: [21, 150, 27, 157], veleno: [18, 151, 27, 157], iperveleno: [18, 151, 27, 157], scottatura: [19, 152, 27, 157], gelo: [20, 153, 27, 157], paralisi: [22, 149, 27, 157] }
export interface Cura { id: number; n: number; che: 'rianima' | 'ps' | 'stato'; ps?: number }
/** L'oggetto giusto per chi sta male: il più modesto che basta, per non sprecare quelli buoni. */
export function cura(b: Borsa, c: { ps: number; psMax: number; stato: string | null }): Cura | null {
  if (!c.ps) { const id = [28, 29].find(i => quanti(b, i)); return id ? { id, n: quanti(b, id), che: 'rianima' } : null }
  if (c.ps * 2 <= c.psMax) { const ho = PS.filter(([i]) => quanti(b, i)), manca = c.psMax - c.ps, x = ho.find(([, v]) => v >= manca * 0.7) ?? ho.at(-1); if (x) return { id: x[0], n: quanti(b, x[0]), che: 'ps', ps: Math.min(c.psMax, c.ps + x[1]) } }
  const id = c.stato ? STATO[c.stato]?.find(i => quanti(b, i)) : undefined; return id ? { id, n: quanti(b, id), che: 'stato' } : null
}

// ── prepararsi ──
export interface IdeaMT { id: number; mossa: number; chi: number; contro: number[] }
/** MT che hai già e che migliorano davvero uno scontro: chi la impara colpisce prima di quanto faccia adesso. */
export function mtUtili(b: Borsa, squadra: Combattente[], nemici: Combattente[], max = 3): IdeaMT[] {
  const v: (IdeaMT & { g: number })[] = []
  for (const [id] of b) {
    const k = macchina(id), mossa = k && k < 100 ? MT[k] : 0; if (!mossa || !MOSSE[mossa] || MOSSE[mossa][2] === 1) continue
    squadra.forEach((x, chi) => { if (x.mosse.includes(mossa) || !impara(x.id, mossa)) return; let g = 0; const contro: number[] = []; for (const n of nemici) { const a = migliore(x, n).d, c = migliore({ ...x, mosse: [mossa] }, n).d; if (c > a) g += Math.min(100, c) - Math.min(100, a); if (colpi(c) < colpi(a)) contro.push(n.id) } if (contro.length && g / nemici.length >= 8) v.push({ id, mossa, chi, contro: [...new Set(contro)], g }) })
  }
  const out: IdeaMT[] = []; for (const { g: _, ...x } of v.sort((a, b2) => b2.g - a.g)) { void _; if (out.length < max && !out.some(o => o.id === x.id || o.chi === x.chi)) out.push(x) } return out
}
/** Strumenti che alzano del 20% le mosse di un tipo. */
const SPINTA: Record<number, number> = { 222: 6, 233: 8, 237: 4, 238: 5, 239: 11, 240: 16, 241: 1, 242: 12, 243: 10, 244: 2, 245: 3, 246: 14, 247: 7, 248: 13, 249: 9, 250: 15, 251: 0 }
export interface IdeaStrumento { id: number; chi: number; tipo: number }
export function strumentiUtili(b: Borsa, squadra: Combattente[], tengono: number[] = []): IdeaStrumento[] {
  const out: IdeaStrumento[] = []
  for (const [id] of b) { const tipo = SPINTA[id]; if (tipo === undefined) continue; const f = (x: Combattente) => Math.max(0, ...x.mosse.filter(m => MOSSE[m] && MOSSE[m][2] !== 1 && MOSSE[m][1] === tipo).map(m => MOSSE[m][3] * (specie(x.id).t.includes(tipo) ? 1.5 : 1))); const chi = squadra.map((x, i) => ({ i, f: tengono[i] || out.some(o => o.chi === i) ? 0 : f(x) })).sort((p, q) => q.f - p.f)[0]; if (chi?.f) out.push({ id, chi: chi.i, tipo }) }
  return out
}
export interface IdeaEvoluzione { chi: number; in: number; come: 'livello' | 'pietra'; manca?: number; id?: number }
/** Chi sta per evolversi. L'evoluzione ha un nome solo se il taccuino può già mostrarla. */
export function evoluzioni(b: Borsa, squadra: { id: number; liv: number }[], m: number): (IdeaEvoluzione & { nota: boolean })[] {
  return squadra.flatMap((x, chi) => evolveIn(x.id).flatMap((e): (IdeaEvoluzione & { nota: boolean })[] => {
    const l = livelloEvo(e), nota = visibile(e.id, m); if (l) { const manca = l - x.liv; return manca <= 3 ? [{ chi, in: e.id, come: 'livello', manca: Math.max(1, manca), nota }] : [] }
    const p = b.find(([id]) => ((id >= 80 && id <= 85) || (id >= 107 && id <= 109)) && OGGETTI[id] === e.e); return p ? [{ chi, in: e.id, come: 'pietra', id: p[0], nota }] : []
  }))
}

// ── muoversi ──
export interface MN { n: number; mossa: number; ho: boolean; sa: number | null; puo: number[] }
/** Le sei MN: se le hai, chi in squadra le conosce e chi potrebbe impararle. */
export const leMN = (b: Borsa, squadra: { id: number; mosse: number[] }[]): MN[] => [1, 2, 3, 4, 5, 6].map(n => { const mossa = MT[100 + n], sa = squadra.findIndex(x => x.mosse.includes(mossa)); return { n, mossa, ho: quanti(b, 419 + n) > 0, sa: sa < 0 ? null : sa, puo: squadra.map((x, i) => (impara(x.id, mossa) ? i : -1)).filter(i => i >= 0) } })

const VICINI = (() => { const m = new Map<string, string[]>(); for (const [a, b] of STRADE) { m.set(a, [...(m.get(a) ?? []), b]); m.set(b, [...(m.get(b) ?? []), a]) } return m })()
/** La strada più corta tra due luoghi, passando solo da quelli già aperti. Comprende partenza e arrivo. */
export function strada(da: string, a: string, m: number): string[] | null {
  const prima = new Map<string, string | null>([[da, null]]), coda = [da]
  for (let i = 0; i < coda.length; i++) { const x = coda[i]; if (x === a) { const out = [a]; let p = prima.get(a); while (p) { out.unshift(p); p = prima.get(p) } return out } for (const v of VICINI.get(x) ?? []) if (!prima.has(v) && (v === a || luogo(v).m <= m)) { prima.set(v, x); coda.push(v) } }
  return null
}
export interface Rotta { /** città su cui atterrare, se conviene volare */ volo: string | null; passi: string[] }
/** Come arrivare. Il volo si propone solo se fa risparmiare almeno due tappe. */
/** Una città in cui si è già stati di certo: con Volo si atterra solo lì. */
export const raggiunta = (id: string, m: number) => { const i = FERMATE.findIndex(f => f.luogo === id); return i < 0 ? luogo(id).m < m : i <= m }
export function rotta(da: string, a: string, m: number, vola: boolean): Rotta | null {
  const piedi = strada(da, a, m); if (!vola) return piedi && { volo: null, passi: piedi }
  let best: { c: string; p: string[] } | null = null; for (const l of LUOGHI) { if (l.k !== 'citta' || l.id === da || !raggiunta(l.id, m)) continue; const p = strada(l.id, a, m); if (p && (!best || p.length < best.p.length)) best = { c: l.id, p } }
  return best && (!piedi || best.p.length + 1 < piedi.length) ? { volo: best.c, passi: best.p } : piedi && { volo: null, passi: piedi }
}
const PAROLE: Record<number, RegExp> = { 1: /\bTaglio\b/, 2: /\bVolo\b/, 3: /\bSurf\b/, 4: /\bForza\b/, 5: /\bCascata\b/, 6: /\bSub\b/ }
/** Appunti dei luoghi già aperti che chiedono una MN. */
export const conMN = (n: number, m: number) => LUOGHI.filter(l => l.m <= m).flatMap(l => l.p.map((p, i) => ({ l: l.id, i, t: p[2], m: p[0] })).filter(p => p.m <= m && PAROLE[n].test(p.t) && !/MN0/.test(p.t)))
/** Le voci «da raccogliere» che la borsa dimostra già prese: MT e MN non si consumano, la Bicicletta è una sola. */
export function raccolti(b: Borsa): string[] {
  const ho = new Set(b.map(([id]) => OGGETTI[id])); if (!ho.size) return []
  return LUOGHI.flatMap(l => l.p.flatMap((p, i) => { if (p[1] !== 'oggetto') return []; const cose = p[2].match(/\b(?:M[TN]|[TH]M)\d\d\b|\bBic(?:icletta|ycle)\b/g); return cose?.every(c => ho.has(c)) ? [l.id + ':' + i] : [] }))
}
/** Le tasche come le mostra il taccuino. */
export function tasche(b: Borsa) {
  const t = { ball: [] as Borsa, cure: [] as Borsa, bacche: [] as Borsa, mt: [] as Borsa, mn: [] as Borsa, base: [] as Borsa, altro: [] as Borsa }
  for (const x of b) { const [id] = x, k = macchina(id); (id <= 16 ? t.ball : id <= 54 ? t.cure : id >= 149 && id <= 212 ? t.bacche : k ? (k > 100 ? t.mn : t.mt) : BASE.has(id) ? t.base : t.altro).push(x) }
  t.mt.sort((x, y) => macchina(x[0])! - macchina(y[0])!); return t
}
