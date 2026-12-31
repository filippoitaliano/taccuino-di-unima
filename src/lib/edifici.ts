// In che edificio si trova chi gioca. Il 3DS manda il numero della mappa: la prima di ogni città è l'aperto, le altre sono interni.
// Di alcuni interni si sa che cosa sono (tabelle pubbliche della comunità); gli altri si imparano giocando: dove la squadra torna in forze, è il Centro Pokémon.
import { tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const POSTI = ['centro', 'palestra', 'museo', 'metro', 'musical', 'laboratorio', 'scuola', 'negozio', 'ufficio', 'casa'] as const
export type Posto = (typeof POSTI)[number]
export const NOMI_POSTO: Record<Posto, string> = { centro: tr('Pokémon Center'), palestra: tr('Gym'), museo: tr('Museum'), metro: tr('Subway station'), musical: tr('Musical Theater'), laboratorio: tr('Laboratory'), scuola: tr('Trainers’ School'), negozio: tr('Shop'), ufficio: tr('Office building'), casa: tr('House') }

/** Ultima mappa di ogni città; la prima, quella all'aperto, fa da chiave. */
const CITTA: [number, number, string][] = [[6, 15, 'striaton-city'], [16, 27, 'nacrene-city'], [28, 61, 'castelia-city'], [62, 95, 'nimbasa-city'], [96, 106, 'driftveil-city'], [107, 112, 'mistralton-city'], [113, 119, 'icirrus-city'], [120, 135, 'opelucid-city'], [389, 396, 'nuvema-town'], [397, 405, 'accumula-town'], [406, 411, 'lacunosa-town'], [412, 417, 'undella-town'], [418, 421, 'anville-town']]
/** Gli interni conosciuti con certezza. `null`: varchi e passaggi, dove ci si ferma un attimo soltanto. */
const NOTI = new Map<number, Posto | null>([
  ...[7, 19, 29, 63, 97, 108, 114, 121].map(n => [n, 'palestra'] as const), [18, 'museo'], ...[66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76].map(n => [n, 'metro'] as const), [77, 'musical'], [78, 'musical'], [391, 'laboratorio'],
  ...[27, 51, 52, 90, 91, 92, 131, 132, 133].map(n => [n, null] as const),
])
/** Qui più mappe sono strade e moli: finché non si sa che cosa sono, si chiede. */
const GRANDI = new Set(['castelia-city', 'nimbasa-city']), SENZA_CENTRO = new Set(['nuvema-town', 'anville-town'])

/** `fuori` si impara anche lui: una mappa che sembrava un interno ed era una strada. */
export type Imparati = Record<number, Posto | 'fuori'>
export const useEdifici = create<{ imparati: Imparati }>()(persist((): { imparati: Imparati } => ({ imparati: {} }), { name: 'taccuino-di-unima-edifici', version: 1 }))

export interface Dove { mappa: number; loc: string; /** null: è un interno, ma non si sa ancora quale */ tipo: Posto | null; /** lo dice la tabella, non c'è niente da correggere */ certo: boolean; /** potrebbe essere anche una strada */ dubbio: boolean }
export function doveE(mappa: number, imparati: Imparati): Dove | null {
  const c = CITTA.find(([a, b]) => mappa > a && mappa <= b), noto = NOTI.get(mappa), base = { mappa, certo: false, dubbio: false }
  if (mappa === 350 || mappa === 351) return { ...base, loc: 'route-9', tipo: 'negozio', certo: true }
  if (!c || noto === null) return null
  const loc = c[2]; if (noto) return { ...base, loc, tipo: noto, certo: true }
  const x = Object.hasOwn(imparati, mappa) ? imparati[mappa] : undefined; if (x === 'fuori') return null
  return x ? { ...base, loc, tipo: x } : { ...base, loc, tipo: null, dubbio: GRANDI.has(loc) }
}
export const impara = (mappa: number, tipo: Posto | 'fuori') => useEdifici.setState(s => ({ imparati: { ...s.imparati, [mappa]: tipo } }))
export const scorda = (mappa: number) => useEdifici.setState(s => { const { [mappa]: _, ...altri } = s.imparati; void _; return { imparati: altri } })
/** Una sola città ha una scuola, ed è l'unico posto al chiuso, palestra a parte, dove lì qualcuno ti sfida: se si lotta dentro, siamo in classe. */
export const SCUOLA = 'striaton-city'
export function daLotta(mappa: number, imparati: Imparati): Posto | null { const d = doveE(mappa, imparati); return d && d.loc === SCUOLA && !d.certo && d.tipo !== 'scuola' ? 'scuola' : null }
/** La squadra è appena tornata in forze qui dentro: che posto è? null se non se ne ricava niente. */
export function daCura(mappa: number, imparati: Imparati): Posto | null {
  const d = doveE(mappa, imparati); if (!d || d.tipo) return null
  if (d.loc === 'nuvema-town') return 'casa' // a casa ci pensa la mamma
  if (SENZA_CENTRO.has(d.loc)) return null
  const [a, b] = CITTA.find(c => c[2] === d.loc)!; for (const [k, v] of Object.entries(imparati)) if (v === 'centro' && +k > a && +k <= b) return null // di Centri ce n'è uno per città
  return 'centro'
}
