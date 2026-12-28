// Quanto il taccuino può fare da solo mentre si gioca sul 3DS. Tutto acceso, finché non lo si spegne in Opzioni.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Auto { /** l'interruttore generale */ acceso: boolean; /** entra nelle lotte, nell'erba e negli edifici */ scene: boolean; /** mostra oggetti, catture, livelli */ annunci: boolean; /** la mappa segue chi gioca */ mappa: boolean; /** la Professoressa passa a raccontare qualcosa */ aralia: boolean; /** le lotte con primi piani, stacchi e parole a tessere */ anime: boolean }
export const useAuto = create<Auto>()(persist((): Auto => ({ acceso: true, scene: true, annunci: true, mappa: true, aralia: true, anime: true }), { name: 'taccuino-di-unima-auto', version: 1 }))
export const puo = (k: 'scene' | 'annunci' | 'mappa' | 'aralia') => { const a = useAuto.getState(); return a.acceso && a[k] }
