// How much the notebook may do by itself while playing on the 3DS. Everything on, until it is switched off in Options.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stored } from './stored'

export interface Auto { /** the main switch */ on: boolean; /** steps into battles, tall grass and buildings */ scenes: boolean; /** shows items, catches, levels */ announcements: boolean; /** the map follows the player */ map: boolean; /** the Professor drops by to tell something */ juniper: boolean; /** battles with close-ups, cuts and tiled words */ anime: boolean }
export const useAuto = create<Auto>()(persist((): Auto => ({ on: true, scenes: true, announcements: true, map: true, juniper: true, anime: true }), { name: 'taccuino-di-unima-auto', version: 1, storage: stored() }))
export const can = (k: 'scenes' | 'announcements' | 'map' | 'juniper') => { const a = useAuto.getState(); return a.on && a[k] }
