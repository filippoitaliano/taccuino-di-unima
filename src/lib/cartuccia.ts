// Tutto quello che il taccuino sa della cartuccia vera: compagni, Box, Pensione, album. Si riempie dalla diretta o da un file .sav e resta sul dispositivo.
import { date, tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import tavole from '../data/gen/incontri.json'
import { LUOGHI } from '../data/luoghi'
import { MOSSE, evolveIn, livelloEvo, specie, IMPARA } from './dati'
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
export const nomePosto = (n: number) => (POSTI[n] ? tr(POSTI[n]) : null)
/** Dove e quando vi siete conosciuti, detto a parole. */
export function incontro(c: Creatura): string {
  const { luogo, liv, data } = c.incontro, q = data ? date(new Date(data + 'T12:00'), { day: 'numeric', month: 'long', year: 'numeric' }) : null
  if (luogo >= 60000 || luogo === 0) return q ? tr('With you since {0}.', q) : tr('Nobody knows where you two met.')
  if (luogo >= 30001 && luogo <= 30002) return tr('Arrived in a trade{0}.', q ? ', ' + q : '')
  const p = nomePosto(luogo), dove = p ? (/^Route /.test(POSTI[luogo]) ? tr('on {0}', p) : tr('at {0}@@met', p)) : null
  return `${luogo >= 30000 ? tr('Comes from far away: {0}', p ?? tr('who knows where')) : dove ? tr('You met {0}', dove) : tr('You met on the road')}${liv > 1 ? tr(', at level {0}', liv) : ''}${q ? `, il ${q}` : ''}.`
}
/** Esperienza dentro il livello di adesso: quanta ne ha fatta e quanta ne manca. */
export function crescita(c: { id: number; liv: number; exp: number }) { if (c.liv >= 100) return { fatta: 1, manca: 0 }; const a = espPer(c.id, c.liv), b = espPer(c.id, c.liv + 1); return { fatta: Math.min(1, Math.max(0, (c.exp - a) / (b - a))), manca: Math.max(0, b - c.exp) } }
/** Prossima mossa che impara da solo e prossima evoluzione per livello. */
export function prossime(c: { id: number; liv: number; mosse: number[] }) {
  const m = IMPARA[c.id]?.l.filter(x => x[0] > c.liv && !c.mosse.includes(x[1])).sort((a, b) => a[0] - b[0])[0], e = evolveIn(c.id).map(d => ({ d, l: livelloEvo(d) })).find(x => x.l)
  return { mossa: m && MOSSE[m[1]] ? { liv: m[0], id: m[1] } : null, evolve: e ? { id: e.d.id, liv: e.l! } : null }
}
const CARATTERE = [tr('Loves to eat'), tr('Proud of its power'), tr('Sturdy body'), tr('Highly curious'), tr('Strong willed'), tr('Likes to run')]
/** Il talento più evidente, dedotto dai valori nascosti. Le parole sono nostre. */
export const talento = (c: { iv: number[] }) => CARATTERE[c.iv.indexOf(Math.max(...c.iv))]
export function giudizio(iv: number[]) { const t = iv.reduce((a, x) => a + x, 0), top = iv.filter(x => x === 31).length; return { t, voto: t >= 151 ? tr('Extraordinary') : t >= 121 ? tr('Excellent') : t >= 91 ? tr('Above average') : tr('Average'), stelle: t >= 151 ? 4 : t >= 121 ? 3 : t >= 91 ? 2 : 1, top } }
export const naturaDi = (n: number) => { const [nome, su, giu] = NATURE[n] ?? NATURE[0]; return { nome, su: su === giu ? null : su, giu: su === giu ? null : giu } }
export function legameCon(a: number) { return a >= 255 ? tr('Couldn’t love you more') : a >= 220 ? tr('Adores you') : a >= 150 ? tr('Trusts you') : a >= 100 ? tr('Is happy with you') : a >= 50 ? tr('Is getting used to you') : tr('Still wary') }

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
export function giaFatti(eventi: Uint8Array): string[] { return PROVE.filter(p => p.si(eventi)).map(p => p.k).flatMap(k => { const [l, i] = k.split(':'), q = LUOGHI.find(x => x.id === l)!; if (i === 'uovo') { const j = q.p.findIndex(n => /\b(uovo|egg)\b/i.test(n[2])); return j < 0 ? [] : [l + ':' + j] } return q.p[+i] ? [k] : [] }) }
export interface Unico { nome: string; id?: number; m: number; loc: string; si: boolean }
/** Incontri e scambi che capitano una volta sola. */
export function unaVolta(k: Cartuccia): Unico[] {
  const e = daTesto(k.eventi), b = (n: number) => bandierina(e, n)
  return [
    { nome: tr('Trade for a Cottonee'), id: 546, m: 6, loc: 'nacrene-city', si: b(148) }, { nome: tr('A fossil from Relic Castle'), m: 10, loc: 'relic-castle', si: b(145) }, { nome: tr('Trade for a Basculin'), id: 550, m: 14, loc: 'driftveil-city', si: b(280) }, { nome: tr('Trade for an Emolga'), id: 587, m: 18, loc: 'route-7', si: b(347) },
    { nome: tr('The Larvesta egg'), id: 636, m: 19, loc: 'route-18', si: b(315) }, { nome: tr('Cobalion'), id: 638, m: 19, loc: 'mistralton-cave', si: b(166) }, { nome: tr('Virizion'), id: 640, m: 19, loc: 'rumination-field', si: b(168) }, { nome: tr('Terrakion'), id: 639, m: 25, loc: 'victory-road', si: b(167) }, { nome: tr('Zekrom'), id: 644, m: 27, loc: 'ns-castle', si: b(307) },
    { nome: tr('Volcarona'), id: 637, m: 27, loc: 'relic-castle', si: b(348) }, { nome: tr('Landorus'), id: 645, m: 27, loc: 'abundant-shrine', si: b(313) }, { nome: tr('The Magikarp on the bridge'), id: 129, m: 27, loc: 'marvelous-bridge', si: b(339) }, { nome: tr('Trade for a Rotom'), id: 479, m: 27, loc: 'route-15', si: b(360) }, { nome: tr('Kyurem'), id: 646, m: 28, loc: 'giant-chasm', si: b(338) },
  ]
}
