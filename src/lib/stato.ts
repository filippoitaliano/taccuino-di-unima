import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { FERMATE, ULTIMA } from '../data/fermate'
import type { Sfida } from '../data/sfide'
import { meteoDi, momentoDi, stagioneDi, type Meteo, type Momento } from './tempo'

export interface Membro { id: number; liv: number; mosse: number[] }
export type Sezione = 'viaggio' | 'luoghi' | 'pokedex' | 'squadra' | 'sfide' | 'leggende' | 'strumenti' | 'opzioni'
export interface Salvataggio {
  iniziato: boolean; nome: string; starter: 'erba' | 'fuoco' | 'acqua'; m: number; libero: boolean
  visti: Record<number, 1>; presi: Record<number, 1>; squadra: Membro[]; fatti: Record<string, 1>; trovati: string[]; letti: string[]; vinte: string[]
  immagini: boolean; audio: boolean; calmo: boolean; tema: 'auto' | 'chiaro' | 'scuro'; stagione: number | null; momento: Momento | null; meteo: Meteo | null; record: number; effetti: boolean
}
const VUOTO: Salvataggio = {
  iniziato: false, nome: '', starter: 'erba', m: 0, libero: false, visti: {}, presi: {}, squadra: [], fatti: {}, trovati: [], letti: [], vinte: [],
  immagini: false, audio: false, calmo: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, tema: 'auto', stagione: null, momento: null, meteo: null, record: 0, effetti: true,
}
export const CHIAVE = 'taccuino-di-unima'
interface Azioni { set: (p: Partial<Salvataggio>) => void; scambia: (k: 'visti' | 'presi' | 'fatti', id: number | string) => void; azzera: () => void }
export const useStato = create<Salvataggio & Azioni>()(persist((set) => ({
  ...VUOTO,
  set: p => set(p),
  scambia: (k, id) => set(s => { const o = { ...s[k] } as Record<string, 1>; if (o[id]) delete o[id]; else o[id] = 1; const out: Partial<Salvataggio> = { [k]: o }; if (k === 'presi' && o[id]) out.visti = { ...s.visti, [id]: 1 }; if (k === 'visti' && !o[id]) { const p = { ...s.presi }; delete p[+id]; out.presi = p } return out }),
  azzera: () => set(VUOTO),
}), { name: CHIAVE, version: 1 }))
/** Fermata effettiva: con gli spoiler liberi vale l'ultima. */
export const useM = () => useStato(s => (s.libero ? ULTIMA : s.m))

// navigazione (non salvata)
interface Vista { sez: Sezione; luogo: string | null; pkmn: number | null; sfida: string | null; cinema: { tipo: 'leggenda'; id: string } | { tipo: 'fermata'; m: number } | { tipo: 'foglio'; id: string } | null; ora: Date; vivo: Vivo | null; cielo: boolean }
/** Scene ad altezza d'occhi: incontro in natura, grandezza reale, foto di gruppo, prova di una lotta. */
export type Vivo = { modo: 'incontro'; loc: string } | { modo: 'gruppo'; loc: string } | { modo: 'vero'; id: number } | { modo: 'lotta'; sfida: Sfida['id'] }
export const useVista = create<Vista & { vai: (p: Partial<Vista>) => void }>(set => ({ sez: 'viaggio', luogo: null, pkmn: null, sfida: null, cinema: null, vivo: null, cielo: false, ora: new Date(), vai: p => set(p) }))
export function useTempo() { const ora = useVista(v => v.ora), s = useStato(x => x.stagione), m = useStato(x => x.momento), w = useStato(x => x.meteo), f = useStato(x => x.m); const st = s ?? stagioneDi(ora); return { stagione: st, momento: m ?? momentoDi(ora, st), meteo: w ?? meteoDi(FERMATE[f].luogo, st, ora), ora } }

export const esporta = () => { const { set: _a, scambia: _b, azzera: _c, ...d } = useStato.getState(); void _a; void _b; void _c; return btoa(unescape(encodeURIComponent(JSON.stringify(d)))) }
export function importa(t: string) { // accetta solo i campi noti, del tipo giusto
  const d = JSON.parse(decodeURIComponent(escape(atob(t.trim())))) as Record<string, unknown>, out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(VUOTO)) if (k in d && (v === null || (typeof d[k] === typeof v && Array.isArray(d[k]) === Array.isArray(v)))) out[k] = d[k]
  if (typeof out.m !== 'number') throw Error('salvataggio non valido')
  out.m = Math.min(ULTIMA, Math.max(0, Math.round(out.m as number))); useStato.setState(out as Partial<Salvataggio>)
}
