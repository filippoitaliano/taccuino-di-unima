// How far along a gym is. The 3DS does not say where in the hall one is, nor how far the puzzle has got:
// it is worked out from who is in front, from how many challenges were won in there and from the badge.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stored } from './stored'

export type Phase = 'hall' | 'trainers' | 'leader' | 'won'
/** `winsCount`: the trainers beaten in that gym; `leader`: the one in charge has already been seen on the field. */
export interface GymProgress { winsCount: number; leader: boolean; /** beaten, but the badge is not in the pocket yet */ beaten?: boolean }
const NEW: GymProgress = { winsCount: 0, leader: false }
export const useGyms = create<{ byGym: Record<string, GymProgress> }>()(persist((): { byGym: Record<string, GymProgress> } => ({ byGym: {} }), { name: 'taccuino-di-unima-palestre', version: 1, storage: stored() }))
/** Every game has its own gyms. */
export const gymKey = (journey: string | null | undefined, loc: string) => (journey ?? '') + '|' + loc
export const progressOf = (byGym: Record<string, GymProgress>, k: string): GymProgress => (Object.hasOwn(byGym, k) ? byGym[k] : NEW)
export const mark = (k: string, f: (c: GymProgress) => GymProgress) => useGyms.setState(s => ({ byGym: { ...s.byGym, [k]: f(progressOf(s.byGym, k)) } }))
export const phaseOf = (c: GymProgress, won: boolean): Phase => (won ? 'won' : c.leader ? 'leader' : c.winsCount ? 'trainers' : 'hall')
