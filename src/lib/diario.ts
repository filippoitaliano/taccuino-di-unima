// Il diario che si scrive da solo: confronta due momenti della partita vera e annota che cosa è cambiato.
import { tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { luogo } from '../data/luoghi'
import { TIPO_MEDAGLIA_NOMI } from './nomi'
import { specie } from './dati'
import type { Diretta } from './diretta'
import type { Creatura } from './gen5'

export type Genere = 'inizio' | 'luogo' | 'compagno' | 'livello' | 'evolve' | 'ko' | 'medaglia' | 'incontro' | 'cromatico' | 'dex' | 'cura'
/** Un fatto: quando, che cosa, dove, chi. Le parole si scrivono al momento di mostrarlo. */
export interface Fatto { t: number; k: Genere; l?: string; id?: number; da?: number; n?: number; nome?: string }
export interface Sessione { dal: number; al: number; soldi0: number; soldi1: number; lotte: number; ko: number; livelli: number; presi: number; luoghi: number }
export interface Diario { tid: number; nome: string; fatti: Fatto[]; sessioni: Sessione[]; /** quante volte hai incontrato ogni specie in natura */ conta: Record<number, number> }
const MAX = 900, PAUSA = 25 * 60e3
export const NUOVO = (tid: number, nome: string): Diario => ({ tid, nome, fatti: [], sessioni: [], conta: {} })
export const useDiario = create<{ d: Diario | null }>()(persist(() => ({ d: null as Diario | null }), { name: 'taccuino-di-unima-diario', version: 1 }))
/** Un istante della partita: solo ciò che serve al confronto. */
export interface Istante { tid: number; nome: string; loc: string | null; squadra: Creatura[]; medaglie: number; presi: number[]; soldi: number; suo: { id: number; liv: number; psMax: number } | null; selvatico: boolean }
export const istante = (d: Diretta, selvatico: (id: number, loc: string | null) => boolean): Istante | null => { const p = d.partita; if (!p || d.stato !== 'gioco' || !p.intera) return null; const n = d.lotta?.suo.find(x => x.ps > 0) ?? d.lotta?.suo[0] ?? null; return { tid: p.tid, nome: p.nome, loc: d.luogo, squadra: p.squadra, medaglie: p.medaglie, presi: p.presi, soldi: p.soldi, suo: n && { id: n.id, liv: n.liv, psMax: n.psMax }, selvatico: !!(d.lotta?.solo || d.lotta?.coppia) && !!n && selvatico(n.id, d.luogo) } }

export function confronta(a: Istante | null, b: Istante, t: number): Fatto[] {
  if (!a || a.tid !== b.tid || a.nome !== b.nome) return [{ t, k: 'inizio', l: b.loc ?? undefined }]
  const out: Fatto[] = [], l = b.loc ?? undefined, prima = new Map(a.squadra.map(c => [c.pid, c])), nuovi = new Set(b.presi.filter(i => !a.presi.includes(i)))
  if (b.loc && b.loc !== a.loc) out.push({ t, k: 'luogo', l })
  for (const c of b.squadra) {
    const x = prima.get(c.pid); if (c.uovo) continue
    if (!x) { if (nuovi.has(c.id) || !a.presi.includes(c.id)) { out.push({ t, k: c.cromatico ? 'cromatico' : 'compagno', l, id: c.id, n: c.liv, nome: c.nome }); nuovi.delete(c.id) } continue }
    if (x.uovo) { out.push({ t, k: 'compagno', l, id: c.id, n: c.liv, nome: c.nome }); nuovi.delete(c.id); continue }
    if (x.id !== c.id) { out.push({ t, k: 'evolve', l, id: c.id, da: x.id, n: c.liv, nome: c.nome }); nuovi.delete(c.id) } else if (c.liv > x.liv) out.push({ t, k: 'livello', l, id: c.id, n: c.liv, nome: c.nome })
    if (x.ps > 0 && c.ps === 0) out.push({ t, k: 'ko', l, id: c.id, n: c.liv, nome: c.nome })
  }
  for (const id of nuovi) out.push({ t, k: 'dex', l, id })
  for (let i = 0; i < 8; i++) if ((b.medaglie >> i) & 1 && !((a.medaglie >> i) & 1)) out.push({ t, k: 'medaglia', l, n: i })
  // un incontro è nuovo quando compare qualcuno e prima non c'era nessuno, o c'era un altro
  if (b.suo && b.selvatico && (!a.suo || a.suo.id !== b.suo.id || a.suo.liv !== b.suo.liv || a.suo.psMax !== b.suo.psMax)) out.push({ t, k: 'incontro', l, id: b.suo.id, n: b.suo.liv })
  return out
}
/** Aggiunge i fatti al diario e tiene il conto della sessione. */
export function annota(d: Diario, f: Fatto[], a: Istante | null, b: Istante, t: number): Diario {
  const ult = d.sessioni.at(-1), viva = ult && t - ult.al < PAUSA && !!a, s: Sessione = viva ? { ...ult } : { dal: t, al: t, soldi0: b.soldi, soldi1: b.soldi, lotte: 0, ko: 0, livelli: 0, presi: 0, luoghi: 0 }, conta = { ...d.conta }
  s.al = t; s.soldi1 = b.soldi; if (b.suo && !a?.suo) s.lotte++
  for (const x of f) { if (x.k === 'ko') s.ko++; if (x.k === 'livello') s.livelli++; if (x.k === 'compagno' || x.k === 'cromatico' || x.k === 'dex') s.presi++; if (x.k === 'luogo') s.luoghi++; if (x.k === 'incontro') conta[x.id!] = (conta[x.id!] ?? 0) + 1 }
  const scritti = f.filter(x => x.k !== 'incontro' && !(x.k === 'inizio' && viva)) // gli incontri si contano e basta
  const fatti = [...d.fatti, ...scritti].slice(-MAX)
  return { ...d, fatti, conta, sessioni: [...(viva ? d.sessioni.slice(0, -1) : d.sessioni), s].slice(-120) }
}
let prima: Istante | null = null
/** Da chiamare a ogni notizia che arriva dal 3DS. Restituisce solo ciò che è successo adesso. */
export function osserva(i: Istante | null, t = Date.now()): Fatto[] {
  if (!i) return []; const s = useDiario.getState().d, d = s && s.tid === i.tid && s.nome === i.nome ? s : NUOVO(i.tid, i.nome), f = confronta(prima, i, t), a = prima; prima = i
  const ult = d.sessioni.at(-1); if (!f.length && ult && t - ult.al < 60e3 && !(i.suo && !a?.suo)) return []
  try { useDiario.setState({ d: annota(d, f, a, i, t) }) } catch { /* memoria piena */ } return f
}
export const dimentica = () => { prima = null }

const chi = (f: Fatto) => (f.nome && f.id && f.nome !== specie(f.id).n ? `${f.nome} (${specie(f.id).n})` : f.id ? specie(f.id).n : '')
export function racconta(f: Fatto): string {
  const dove = f.l ? luogo(f.l).n : null
  switch (f.k) {
    case 'inizio': return dove ? tr('You picked up the journey again from {0}.', dove) : tr('You picked up the journey again.')
    case 'luogo': return dove ? (luogo(f.l!).k === 'percorso' ? tr('On {0}.', dove) : tr('Arrived: {0}.', dove)) : tr('On the road.')
    case 'compagno': return tr('{0} travels with you, from level {1}.', chi(f), f.n)
    case 'cromatico': return tr('{0} is shiny. A color that turns up one time in eight thousand.', chi(f))
    case 'dex': return tr('{0} has joined the Pokédex.', chi(f))
    case 'livello': return tr('{0} grew to level {1}.', chi(f), f.n)
    case 'evolve': return tr('{0} evolved: now it’s {1}.', specie(f.da!).n, specie(f.id!).n)
    case 'ko': return tr('{0} fainted.', chi(f))
    case 'medaglia': return tr('{0} Badge, won.', TIPO_MEDAGLIA_NOMI[f.n!])
    case 'incontro': return tr('You met {0}.', chi(f))
    case 'cura': return tr('Team back in full strength.')
  }
}
export const minuti = (s: Pick<Sessione, 'dal' | 'al'>) => Math.max(1, Math.round((s.al - s.dal) / 60e3))
/** Le tappe del cammino, senza ripetizioni di fila, ciascuna con quello che è successo lì. */
export function tappe(d: Diario, max = 14): { l: string; t: number; f: Fatto[] }[] {
  const out: { l: string; t: number; f: Fatto[] }[] = []
  for (const x of d.fatti) { if (!x.l) continue; let u = out.at(-1); if (!u || u.l !== x.l) { u = { l: x.l, t: x.t, f: [] }; out.push(u) } if (x.k !== 'luogo' && x.k !== 'inizio') u.f.push(x) }
  if (out.length <= max) return out
  const peso = (q: (typeof out)[number]) => q.f.reduce((a, x) => a + ({ medaglia: 50, cromatico: 60, evolve: 20, compagno: 12, dex: 6, ko: 3, livello: 1 }[x.k as string] ?? 0), 0), scelte = new Set([out[0], out.at(-1)!, ...out.slice(1, -1).sort((a, b) => peso(b) - peso(a)).slice(0, max - 2)]); return out.filter(x => scelte.has(x))
}
