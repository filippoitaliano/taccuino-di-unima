// Tutto quello che il taccuino sa della cartuccia vera: compagni, Box, Pensione, album. Si riempie dalla diretta o da un file .sav e resta sul dispositivo.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import tavole from '../data/gen/incontri.json'
import { LUOGHI } from '../data/luoghi'
import { MOSSE, evolveIn, specie, IMPARA } from './dati'
import { bandierina, contatore, espPer, leggiBox, leggiInizio, leggiPensione, NATURE, type Creatura, type Deposito, type InBox, type Partita5, type Pensione } from './gen5'
import { colpi, migliore, type Combattente } from './lotta'
import type { Lento } from './diretta'

export interface Cartuccia { tid: number; nome: string; ore: number; minuti: number; soldi: number; medaglie: number; squadra: Creatura[]; album: number[][]; eventi: string; box: Deposito | null; pensione: Pensione | null; inizio: string | null; quando: number }
const inTesto = (d: Uint8Array) => { let s = ''; for (const b of d) s += String.fromCharCode(b); return btoa(s) }, daTesto = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
export const useCartuccia = create<{ c: Cartuccia | null }>()(persist(() => ({ c: null as Cartuccia | null }), { name: 'taccuino-di-unima-cartuccia', version: 1 }))
/** Unisce ciò che è arrivato adesso a ciò che si sapeva già della stessa partita. */
export function ricorda(p: Partita5, l: Lento, quando = Date.now()): Cartuccia {
  const v = useCartuccia.getState().c, mia = v && v.tid === p.tid && v.nome === p.nome ? v : null
  return { tid: p.tid, nome: p.nome, ore: p.ore, minuti: p.minuti, soldi: p.soldi, medaglie: p.medaglie, squadra: p.intera || !mia ? p.squadra : mia.squadra, album: p.album, eventi: inTesto(p.eventi), box: l.box ?? mia?.box ?? null, pensione: l.pensione ?? mia?.pensione ?? null, inizio: l.inizio ?? mia?.inizio ?? null, quando }
}
export const daFile = (d: Uint8Array): Lento => ({ box: leggiBox(d), pensione: leggiPensione(d), inizio: leggiInizio(d) })
export function tieni(p: Partita5, l: Lento) { try { useCartuccia.setState({ c: ricorda(p, l) }) } catch { /* memoria del browser piena: si vede lo stesso, ma non resta */ } }

// ── carta d'identità ──
const POSTI = tavole as Record<string, string>
export const nomePosto = (n: number) => POSTI[n] ?? null
/** Dove e quando vi siete conosciuti, detto a parole. */
export function incontro(c: Creatura): string {
  const { luogo, liv, data } = c.incontro, q = data ? new Date(data + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : null
  if (luogo >= 60000 || luogo === 0) return q ? `Con te dal ${q}.` : 'Non si sa dove vi siete conosciuti.'
  if (luogo >= 30001 && luogo <= 30002) return `Arrivato con uno scambio${q ? ', ' + q : ''}.`
  const p = nomePosto(luogo), dove = p ? (/^Percorso/.test(p) ? 'sul ' + p : 'a ' + p) : null
  return `${luogo >= 30000 ? `Viene da lontano: ${p ?? 'chissà dove'}` : dove ? `Vi siete conosciuti ${dove}` : 'Vi siete conosciuti in viaggio'}${liv > 1 ? `, al livello ${liv}` : ''}${q ? `, il ${q}` : ''}.`
}
/** Esperienza dentro il livello di adesso: quanta ne ha fatta e quanta ne manca. */
export function crescita(c: { id: number; liv: number; exp: number }) { if (c.liv >= 100) return { fatta: 1, manca: 0 }; const a = espPer(c.id, c.liv), b = espPer(c.id, c.liv + 1); return { fatta: Math.min(1, Math.max(0, (c.exp - a) / (b - a))), manca: Math.max(0, b - c.exp) } }
/** Prossima mossa che impara da solo e prossima evoluzione per livello. */
export function prossime(c: { id: number; liv: number; mosse: number[] }) {
  const m = IMPARA[c.id]?.l.filter(x => x[0] > c.liv && !c.mosse.includes(x[1])).sort((a, b) => a[0] - b[0])[0], e = evolveIn(c.id).map(d => ({ d, l: /livello (\d+)/.exec(d.e ?? '') })).find(x => x.l)
  return { mossa: m && MOSSE[m[1]] ? { liv: m[0], id: m[1] } : null, evolve: e ? { id: e.d.id, liv: +e.l![1] } : null }
}
const CARATTERE = ['Ama mangiare', 'Fiero della sua forza', 'Dal corpo robusto', 'Molto curioso', 'Dalla grande forza di volontà', 'Ama correre']
/** Il talento più evidente, dedotto dai valori nascosti. Le parole sono nostre. */
export const talento = (c: { iv: number[] }) => CARATTERE[c.iv.indexOf(Math.max(...c.iv))]
export function giudizio(iv: number[]) { const t = iv.reduce((a, x) => a + x, 0), top = iv.filter(x => x === 31).length; return { t, voto: t >= 151 ? 'Straordinario' : t >= 121 ? 'Eccellente' : t >= 91 ? 'Sopra la media' : 'Nella media', stelle: t >= 151 ? 4 : t >= 121 ? 3 : t >= 91 ? 2 : 1, top } }
export const naturaDi = (n: number) => { const [nome, su, giu] = NATURE[n] ?? NATURE[0]; return { nome, su: su === giu ? null : su, giu: su === giu ? null : giu } }
export function legameCon(a: number) { return a >= 255 ? 'Non potrebbe volerti più bene' : a >= 220 ? 'Ti adora' : a >= 150 ? 'Si fida di te' : a >= 100 ? 'Sta bene con te' : a >= 50 ? 'Si sta abituando a te' : 'Ancora diffidente' }

// ── chi portare ──
export interface Mio { c: Creatura | InBox; dove: string | null }
/** Tutti i Pokémon che hai: prima la squadra, poi i Box. */
export function tutti(k: Cartuccia): Mio[] { return [...k.squadra.filter(c => !c.uovo).map(c => ({ c, dove: null })), ...(k.box?.dentro ?? []).filter(c => !c.uovo).map(c => ({ c, dove: k.box!.nomi[c.box] }))] }
export interface Scelta { x: Mio; vinte: number; voto: number; contro: { id: number; mossa: number; colpi: number } | null }
/** I migliori sei tra quelli che hai davvero, per una sfida. Usa le statistiche vere. */
export function chiPortare(k: Cartuccia, nemici: Combattente[], quanti = 6): Scelta[] {
  const v = tutti(k).filter(x => x.c.mosse.length).map(x => {
    const io: Combattente = { id: x.c.id, liv: x.c.liv, mosse: x.c.mosse, st: x.c.st }; let voto = 0, vinte = 0, top: Scelta['contro'] = null, q = 0
    for (const n of nemici) { const a = migliore(io, n), b = migliore({ ...n, iv: 25 }, io).d; voto += Math.min(a.d, 110) - Math.min(b, 110) * 0.8; if (colpi(a.d) < colpi(b) || (colpi(a.d) === colpi(b) && x.c.st[5] > specie(n.id).s[5])) vinte++; if (a.d > q) { q = a.d; top = { id: n.id, mossa: a.mossa, colpi: colpi(a.d) } } }
    return { x, vinte, voto: voto / nemici.length, contro: top }
  }).sort((a, b) => b.vinte - a.vinte || b.voto - a.voto)
  const out: Scelta[] = []; for (const s of v) if (out.length < quanti && !out.some(o => o.x.c.id === s.x.c.id)) out.push(s); return out
}
/** Specie di cui hai più di un esemplare: buone per gli scambi e le uova. */
export function doppioni(k: Cartuccia) { const n = new Map<number, number>(); for (const { c } of tutti(k)) n.set(c.id, (n.get(c.id) ?? 0) + 1); return [...n].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]) }

// ── che cosa è già successo ──
/** Bandierine e contatori del gioco di cui si conosce il significato, legati alle note del taccuino. */
const PROVE: { k: string; si: (e: Uint8Array) => boolean }[] = [
  { k: 'nacrene-city:0', si: e => bandierina(e, 148) }, { k: 'relic-castle:0', si: e => bandierina(e, 145) }, { k: 'dreamyard:0', si: e => contatore(e, 131) === 2 }, { k: 'route-18:uovo', si: e => bandierina(e, 315) },
  { k: 'relic-castle:3', si: e => bandierina(e, 348) }, { k: 'rumination-field:0', si: e => bandierina(e, 168) }, { k: 'liberty-garden:0', si: e => contatore(e, 145) === 4 },
]
/** Note del taccuino che la cartuccia dà per fatte. */
export function giaFatti(eventi: Uint8Array): string[] { return PROVE.filter(p => p.si(eventi)).map(p => p.k).flatMap(k => { const [l, i] = k.split(':'), q = LUOGHI.find(x => x.id === l)!; if (i === 'uovo') { const j = q.p.findIndex(n => /uovo/i.test(n[2])); return j < 0 ? [] : [l + ':' + j] } return q.p[+i] ? [k] : [] }) }
export interface Unico { nome: string; id?: number; m: number; loc: string; si: boolean }
/** Incontri e scambi che capitano una volta sola. */
export function unaVolta(k: Cartuccia): Unico[] {
  const e = daTesto(k.eventi), b = (n: number) => bandierina(e, n)
  return [
    { nome: 'Scambio per un Cottonee', id: 546, m: 6, loc: 'nacrene-city', si: b(148) }, { nome: 'Un fossile dal Castello Sepolto', m: 10, loc: 'relic-castle', si: b(145) }, { nome: 'Scambio per un Basculin', id: 550, m: 14, loc: 'driftveil-city', si: b(280) }, { nome: 'Scambio per un Emolga', id: 587, m: 18, loc: 'route-7', si: b(347) },
    { nome: 'L’uovo di Larvesta', id: 636, m: 19, loc: 'route-18', si: b(315) }, { nome: 'Cobalion', id: 638, m: 19, loc: 'mistralton-cave', si: b(166) }, { nome: 'Virizion', id: 640, m: 19, loc: 'rumination-field', si: b(168) }, { nome: 'Terrakion', id: 639, m: 25, loc: 'victory-road', si: b(167) }, { nome: 'Zekrom', id: 644, m: 27, loc: 'ns-castle', si: b(307) },
    { nome: 'Volcarona', id: 637, m: 27, loc: 'relic-castle', si: b(348) }, { nome: 'Landorus', id: 645, m: 27, loc: 'abundant-shrine', si: b(313) }, { nome: 'Il Magikarp del ponte', id: 129, m: 27, loc: 'marvelous-bridge', si: b(339) }, { nome: 'Scambio per un Rotom', id: 479, m: 27, loc: 'route-15', si: b(360) }, { nome: 'Kyurem', id: 646, m: 28, loc: 'giant-chasm', si: b(338) },
  ]
}
