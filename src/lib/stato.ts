import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { FERMATE, ULTIMA } from '../data/fermate'
import type { Sfida } from '../data/sfide'
import { FOGLI, LEGGENDE } from '../data/leggende'
import { SFIDE } from '../data/sfide'
import { DEX, MOSSE } from './dati'
import { NOMI_METEO, NOMI_MOMENTO, meteoDi, momentoDi, stagioneDi, type Meteo, type Momento } from './tempo'

export interface Membro { id: number; liv: number; mosse: number[] }
export type Sezione = 'viaggio' | 'luoghi' | 'pokedex' | 'squadra' | 'sfide' | 'leggende' | 'strumenti' | 'diretta' | 'salvataggi' | 'opzioni'
export interface Salvataggio {
  partita: string // distingue un viaggio dall'altro
  iniziato: boolean; nome: string; starter: 'erba' | 'fuoco' | 'acqua'; m: number; libero: boolean
  visti: Record<number, 1>; presi: Record<number, 1>; squadra: Membro[]; fatti: Record<string, 1>; trovati: string[]; letti: string[]; vinte: string[]
  immagini: boolean; audio: boolean; calmo: boolean; tema: 'auto' | 'chiaro' | 'scuro'; stagione: number | null; momento: Momento | null; meteo: Meteo | null; record: number; effetti: boolean
}
export const VUOTO: Salvataggio = {
  partita: '', iniziato: false, nome: '', starter: 'erba', m: 0, libero: false, visti: {}, presi: {}, squadra: [], fatti: {}, trovati: [], letti: [], vinte: [],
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
interface Vista { sez: Sezione; luogo: string | null; pkmn: number | null; sfida: string | null; cinema: { tipo: 'leggenda'; id: string } | { tipo: 'fermata'; m: number } | { tipo: 'foglio'; id: string } | null; ora: Date; vivo: Vivo | null; cielo: boolean; avviso: Avviso | null }
/** Messaggio breve in fondo allo schermo, con un'azione facoltativa per tornare indietro. */
export interface Avviso { testo: string; azione?: { nome: string; fai: () => void } }
/** Scene ad altezza d'occhi: incontro in natura, grandezza reale, foto di gruppo, prova di una lotta. */
export type Vivo = { modo: 'incontro'; loc: string } | { modo: 'gruppo'; loc: string } | { modo: 'vero'; id: number } | { modo: 'lotta'; sfida: Sfida['id'] }
export const useVista = create<Vista & { vai: (p: Partial<Vista>) => void }>(set => ({ sez: 'viaggio', luogo: null, pkmn: null, sfida: null, cinema: null, vivo: null, cielo: false, avviso: null, ora: new Date(), vai: p => set(p) }))
export interface Cielo { stagione: number; momento: Momento; meteo: Meteo }
export const cieloDi = (s: Pick<Salvataggio, 'stagione' | 'momento' | 'meteo' | 'm'>, ora: Date): Cielo => { const st = s.stagione ?? stagioneDi(ora); return { stagione: st, momento: s.momento ?? momentoDi(ora, st), meteo: s.meteo ?? meteoDi(FERMATE[s.m].luogo, st, ora) } }
export function useTempo() { const ora = useVista(v => v.ora), stagione = useStato(x => x.stagione), momento = useStato(x => x.momento), meteo = useStato(x => x.meteo), m = useStato(x => x.m); return { ...cieloDi({ stagione, momento, meteo, m }, ora), ora } }

/** Lo stato di adesso, senza le azioni. */
export const datiOra = (): Salvataggio => { const s = useStato.getState() as unknown as Record<string, unknown>; return structuredClone(Object.fromEntries(Object.keys(VUOTO).map(k => [k, s[k]]))) as unknown as Salvataggio }

// ── ciò che arriva da fuori ──
const oggetto = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {}), lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])
const SPECIE = new Set(DEX.map(d => d.id)), INCHIODA = (n: unknown, a: number, b: number, altrimenti: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(b, Math.max(a, Math.round(n))) : altrimenti)
const noti = (x: unknown, ids: Set<string>) => [...new Set(lista(x).filter((v): v is string => typeof v === 'string' && ids.has(v)))]
const FOGLI_ID = new Set(FOGLI.map(x => x.id)), LEGGENDE_ID = new Set(LEGGENDE.map(x => x.id)), SFIDE_ID = new Set<string>(SFIDE.map(x => x.id))
/** Ripulisce un salvataggio che viene da un file o da un codice: tiene solo campi noti e valori possibili. */
export function pulisci(x: unknown): Salvataggio {
  const d = oggetto(x); if (typeof d.m !== 'number' || !Number.isFinite(d.m)) throw Error('salvataggio non valido')
  const specie = (v: unknown) => Object.fromEntries(Object.keys(oggetto(v)).filter(k => SPECIE.has(+k)).map(k => [k, 1])) as Record<number, 1>, si = (k: 'libero' | 'immagini' | 'audio' | 'calmo' | 'effetti') => (typeof d[k] === 'boolean' ? (d[k] as boolean) : VUOTO[k])
  const presi = specie(d.presi)
  return {
    partita: typeof d.partita === 'string' ? d.partita.slice(0, 40) : '', iniziato: d.iniziato !== false, nome: (typeof d.nome === 'string' ? d.nome.trim().slice(0, 14) : '') || 'Viandante',
    starter: d.starter === 'fuoco' || d.starter === 'acqua' ? d.starter : 'erba', m: INCHIODA(d.m, 0, ULTIMA, 0), libero: si('libero'), presi, visti: { ...specie(d.visti), ...presi },
    squadra: lista(d.squadra).map(oggetto).filter(q => SPECIE.has(q.id as number)).slice(0, 6).map(q => ({ id: q.id as number, liv: INCHIODA(q.liv, 1, 100, 5), mosse: [...new Set(lista(q.mosse).filter((n): n is number => typeof n === 'number' && !!MOSSE[n]))].slice(0, 4) })),
    fatti: Object.fromEntries(Object.keys(oggetto(d.fatti)).filter(k => k.length < 80 && k !== '__proto__').slice(0, 2000).map(k => [k, 1])) as Record<string, 1>,
    trovati: noti(d.trovati, FOGLI_ID), letti: noti(d.letti, LEGGENDE_ID), vinte: noti(d.vinte, SFIDE_ID), immagini: si('immagini'), audio: si('audio'), calmo: si('calmo'), effetti: si('effetti'),
    tema: d.tema === 'chiaro' || d.tema === 'scuro' ? d.tema : 'auto', stagione: typeof d.stagione === 'number' ? INCHIODA(d.stagione, 0, 3, 0) : null,
    momento: typeof d.momento === 'string' && Object.hasOwn(NOMI_MOMENTO, d.momento) ? (d.momento as Momento) : null, meteo: typeof d.meteo === 'string' && Object.hasOwn(NOMI_METEO, d.meteo) ? (d.meteo as Meteo) : null, record: INCHIODA(d.record, 0, 1e6, 0),
  }
}
export const inCodice = (d: Salvataggio) => btoa(unescape(encodeURIComponent(JSON.stringify(d))))
export const daCodice = (t: string) => pulisci(JSON.parse(decodeURIComponent(escape(atob(t.replace(/\s+/g, ''))))))
export const esporta = () => inCodice(datiOra())
export const importa = (t: string) => useStato.setState(daCodice(t))
