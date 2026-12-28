// Che cosa è appena successo nella partita vera: confronta due istanti e ne ricava le cose da mostrare.
// Il diario (diario.ts) scrive la storia; qui si decide che cosa merita di apparire sullo schermo, e subito.
import { create } from 'zustand'
import type { Borsa } from './borsa'
import type { Creatura } from './gen5'
import type { Momento } from './tempo'

export type Evento =
  | { k: 'oggetti'; cose: Cosa[]; /** quanto hai speso, se vengono da un negozio */ soldi: number }
  | { k: 'preso'; c: Creatura; /** prima volta di questa specie */ nuovo: boolean; /** il Box in cui è finito, se la squadra è piena */ box: string | null }
  | { k: 'nato'; c: Creatura }
  | { k: 'evolve'; c: Creatura; da: number }
  | { k: 'livello'; c: Creatura; da: number; /** di quanto sono salite le statistiche */ su: number[] }
  | { k: 'mossa'; c: Creatura; mossa: number }
  | { k: 'crescita'; v: Crescita[]; /** quanto si è vinto nella stessa lotta */ premio: number }
  | { k: 'ko'; c: Creatura }
  | { k: 'stremati' }
  | { k: 'cura' }
  | { k: 'premio'; n: number }
  | { k: 'dex'; id: number }
  | { k: 'ora'; momento: Momento }
  | { k: 'stagione'; stagione: number }
export interface Crescita { c: Creatura; da: number; su: number[]; mosse: number[] }
export interface Cosa { id: number; n: number; /** quanti ne hai adesso */ tot: number }
/** Un istante della partita, con ciò che serve al confronto. */
export interface Istantanea { tid: number; nome: string; /** minuti di gioco */ tempo: number; borsa: Borsa; soldi: number; squadra: Creatura[]; presi: number[]; /** tra questo istante e il precedente c'è stata una lotta */ lotta: boolean }

const quanti = (b: Borsa) => { const m = new Map<number, number>(); for (const [id, n] of b) m.set(id, (m.get(id) ?? 0) + n); return m }
/** `gia`: tutti i compagni già visti, in squadra o nei Box. Chi torna dal PC non è una cattura. */
export function confrontaEventi(a: Istantanea | null, b: Istantanea, gia: ReadonlySet<number>): Evento[] {
  // Un'altra partita, un salvataggio ricaricato, o troppo tempo senza notizie: si riparte da qui, in silenzio.
  if (!a || a.tid !== b.tid || a.nome !== b.nome || b.tempo < a.tempo || b.tempo - a.tempo > 30) return []
  const out: Evento[] = [], prima = new Map(a.squadra.map(c => [c.pid, c])), nuovaSpecie = (id: number) => !a.presi.includes(id)
  for (const c of b.squadra) {
    const x = prima.get(c.pid); if (c.uovo) continue
    if (!x) { if (!gia.has(c.pid)) out.push({ k: 'preso', c, nuovo: nuovaSpecie(c.id), box: null }); continue }
    if (x.uovo) { out.push({ k: 'nato', c }); continue }
    if (x.id !== c.id) out.push({ k: 'evolve', c, da: x.id }); else if (c.liv > x.liv) out.push({ k: 'livello', c, da: x.liv, su: c.st.map((v, i) => v - x.st[i]) })
    for (const mossa of c.mosse) if (!x.mosse.includes(mossa)) out.push({ k: 'mossa', c, mossa })
  }
  const vivi = (s: Creatura[]) => s.filter(c => !c.uovo && c.ps > 0).length
  if (vivi(a.squadra) && !vivi(b.squadra) && b.squadra.length) out.push({ k: 'stremati' })
  else for (const c of b.squadra) { const x = prima.get(c.pid); if (x && !c.uovo && x.ps > 0 && c.ps === 0) out.push({ k: 'ko', c }) }
  // Al Centro Pokémon tornano tutti in forze senza consumare niente.
  const nuoviInMano = new Set(out.flatMap(x => (x.k === 'preso' || x.k === 'nato' || x.k === 'evolve' ? [x.c.id] : [])))
  for (const id of b.presi) if (nuovaSpecie(id) && !nuoviInMano.has(id)) out.push({ k: 'dex', id }) // con la squadra piena va nel Box, e il Box arriva con calma
  const qa = quanti(a.borsa), qb = quanti(b.borsa), manca = (s: Creatura[]) => s.reduce((t, c) => t + (c.uovo ? 0 : c.psMax - c.ps), 0), consuma = [...qa].some(([id, n]) => (qb.get(id) ?? 0) < n)
  if (!b.lotta && !consuma && manca(a.squadra) > 0 && manca(b.squadra) === 0 && !out.some(x => x.k === 'livello' || x.k === 'evolve') && a.squadra.length === b.squadra.length && b.squadra.every(c => prima.has(c.pid))) out.push({ k: 'cura' })
  // Oggetti: conta quanti ne sono arrivati, senza quelli ripresi dalle mani dei compagni.
  const tolti = new Map<number, number>(); for (const x of a.squadra) { const c = b.squadra.find(y => y.pid === x.pid); if (x.tiene && (!c || c.tiene !== x.tiene)) tolti.set(x.tiene, (tolti.get(x.tiene) ?? 0) + 1) }
  const cose: Cosa[] = []; for (const [id, tot] of qb) { const n = tot - (qa.get(id) ?? 0) - (tolti.get(id) ?? 0); if (n > 0) cose.push({ id, n, tot }) }
  if (cose.length && cose.length <= 8) out.push({ k: 'oggetti', cose, soldi: Math.max(0, a.soldi - b.soldi) })
  if (b.lotta && b.soldi > a.soldi) out.push({ k: 'premio', n: b.soldi - a.soldi })
  return out
}
/** Chi è salito di livello si festeggia insieme, con le mosse imparate e il premio: una schermata sola invece di una fila di avvisi. */
export function raduna(l: Evento[]): Evento[] {
  const su = l.flatMap(e => (e.k === 'livello' ? [e] : [])); if (!su.length) return l
  const chi = new Set(su.map(e => e.c.pid)), premio = l.reduce((t, e) => t + (e.k === 'premio' ? e.n : 0), 0)
  return [{ k: 'crescita', v: su.map(e => ({ c: e.c, da: e.da, su: e.su, mosse: l.flatMap(x => (x.k === 'mossa' && x.c.pid === e.c.pid ? [x.mossa] : [])) })), premio }, ...l.filter(e => e.k !== 'livello' && e.k !== 'premio' && !(e.k === 'mossa' && chi.has(e.c.pid)))]
}
/** Chi è comparso nei Box senza essere mai passato dalla squadra. */
export const nuoviNelBox = (dentro: (Creatura & { box: number })[], nomi: string[], gia: ReadonlySet<number>, presi: ReadonlySet<number>): Evento[] => dentro.filter(c => !c.uovo && !gia.has(c.pid)).map(c => ({ k: 'preso', c, nuovo: !presi.has(c.id), box: nomi[c.box] ?? null }))

/** Le cose grandi si guardano una alla volta; le piccole scorrono di lato. */
export const GRANDI = new Set<Evento['k']>(['oggetti', 'preso', 'nato', 'evolve', 'crescita'])
export interface Voce { n: number; e: Evento; t: number }
let conta = 0
export const useCoda = create<{ grandi: Voce[]; piccole: Voce[] }>(() => ({ grandi: [], piccole: [] }))
export function accoda(l: Evento[]) {
  if (!l.length) return; const v = l.map(e => ({ n: ++conta, e, t: Date.now() })), s = useCoda.getState()
  useCoda.setState({ grandi: [...s.grandi, ...v.filter(x => GRANDI.has(x.e.k))].slice(-8), piccole: [...s.piccole, ...v.filter(x => !GRANDI.has(x.e.k))].slice(-6) })
}
export const togliVoce = (n: number) => { const s = useCoda.getState(); useCoda.setState({ grandi: s.grandi.filter(x => x.n !== n), piccole: s.piccole.filter(x => x.n !== n) }) }
export const svuotaCoda = () => useCoda.setState({ grandi: [], piccole: [] })
