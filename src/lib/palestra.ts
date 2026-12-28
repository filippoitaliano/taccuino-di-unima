// A che punto è una palestra. Il 3DS non dice dove si è nella sala né a che punto è l'enigma:
// lo si ricava da chi si ha davanti, da quante sfide si sono vinte lì dentro e dalla medaglia.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Fase = 'sala' | 'allenatori' | 'capo' | 'vinta'
/** `vinti`: gli allenatori battuti in quella palestra; `capo`: chi comanda si è già visto in campo. */
export interface Cammino { vinti: number; capo: boolean; /** battuto, ma la medaglia non è ancora in tasca */ battuto?: boolean }
const NUOVO: Cammino = { vinti: 0, capo: false }
export const usePalestre = create<{ di: Record<string, Cammino> }>()(persist((): { di: Record<string, Cammino> } => ({ di: {} }), { name: 'taccuino-di-unima-palestre', version: 1 }))
/** Ogni partita ha le sue palestre. */
export const chiaveP = (partita: string | null | undefined, loc: string) => (partita ?? '') + '|' + loc
export const cammino = (di: Record<string, Cammino>, k: string): Cammino => (Object.hasOwn(di, k) ? di[k] : NUOVO)
export const segna = (k: string, f: (c: Cammino) => Cammino) => usePalestre.setState(s => ({ di: { ...s.di, [k]: f(cammino(s.di, k)) } }))
export const faseDi = (c: Cammino, vinta: boolean): Fase => (vinta ? 'vinta' : c.capo ? 'capo' : c.vinti ? 'allenatori' : 'sala')
