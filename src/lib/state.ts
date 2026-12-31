import { tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { fromStored, stored, toStored } from './stored'
import { STOPS, LAST_STOP } from '../data/stops'
import type { Challenge } from '../data/challenges'
import type { Creature } from './gen5'
import { SHEETS, LEGENDS } from '../data/legends'
import { ENTRIES } from '../data/encyclopedia'
import { CHALLENGES } from '../data/challenges'
import { ITEMS, type Bag } from './bag'
import { DEX, MOVES } from './gamedata'
import { WEATHER_NAMES, DAYTIME_NAMES, weatherOf, daytimeOf, seasonOf, type Weather, type Daytime } from './time'

export interface Member { id: number; level: number; moves: number[]; /** held item, if the cartridge tells */ holds?: number }
export type Section = 'travel' | 'places' | 'pokedex' | 'team' | 'challenges' | 'legends' | 'encyclopedia' | 'tools' | 'live' | 'saves' | 'options'
export interface SaveState {
  journey: string // tells one journey from another
  started: boolean; name: string; /** who was picked at the start of the adventure; null if not known yet */ hero: 'm' | 'f' | null; starter: 'grass' | 'fire' | 'water'; m: number; spoilersOk: boolean
  seen: Record<number, 1>; caught: Record<number, 1>; team: Member[]; /** the cartridge's bag, if it has been read */ bag: Bag; done: Record<string, 1>; found: string[]; readLegends: string[]; /** encyclopedia entries already read */ entries: string[]; wins: string[]
  images: boolean; audio: boolean; calm: boolean; theme: 'auto' | 'light' | 'dark'; season: number | null; daytime: Daytime | null; weather: Weather | null; record: number; effects: boolean
}
export const EMPTY: SaveState = {
  journey: '', started: false, name: '', hero: null, starter: 'grass', m: 0, spoilersOk: false, seen: {}, caught: {}, team: [], bag: [], done: {}, found: [], readLegends: [], entries: [], wins: [],
  images: false, audio: false, calm: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, theme: 'auto', season: null, daytime: null, weather: null, record: 0, effects: true,
}
export const KEY = 'taccuino-di-unima'
interface Actions { set: (p: Partial<SaveState>) => void; toggle: (k: 'seen' | 'caught' | 'done', id: number | string) => void; reset: () => void }
export const useJournal = create<SaveState & Actions>()(persist((set) => ({
  ...EMPTY,
  set: p => set(p),
  toggle: (k, id) => set(s => { const o = { ...s[k] } as Record<string, 1>; if (o[id]) delete o[id]; else o[id] = 1; const out: Partial<SaveState> = { [k]: o }; if (k === 'caught' && o[id]) out.seen = { ...s.seen, [id]: 1 }; if (k === 'seen' && !o[id]) { const p = { ...s.caught }; delete p[+id]; out.caught = p } return out }),
  reset: () => set(EMPTY),
}), { name: KEY, version: 1, storage: stored() }))
/** Effective stop: with spoilers allowed, the last one holds. */
export const useM = () => useJournal(s => (s.spoilersOk ? LAST_STOP : s.m))

// navigation (not saved)
interface View { section: Section; /** the information card, above the map */ isOpen: boolean; place: string | null; pkmn: number | null; challenge: string | null; /** open page of the encyclopedia */ voice: string | null; /** the starry vault in full screen */ planetarium: boolean; cinema: { type: 'legend'; id: string } | { type: 'stop'; m: number } | { type: 'sheet'; id: string } | { type: 'diary' } | null; /** the card of a real partner, open above everything */ card: { c: Creature; where: string | null } | null; now: Date; /** where the player really is, if the 3DS says so */ where: string | null; /** the time follows the 3DS clock */ from3ds: boolean; liveScene: LiveScene | null; sky: boolean; notice: Notice | null }
/** Short message at the bottom of the screen, with an optional action to go back. */
export interface Notice { text: string; action?: { name: string; act: () => void } }
/** Scenes at eye level: encounter in the wild, real size, group photo, battle rehearsal. */
export type LiveScene = { mode: 'encounter'; loc: string } | { mode: 'group'; loc: string } | { mode: 'real'; id: number } | { mode: 'live'; /** opened by the notebook, which will then close it */ alone?: boolean } | { mode: 'interior'; /** the map number of the building */ map: number } | { mode: 'evolve'; from: number; id: number; name: string; shiny: boolean } | { mode: 'battle'; challenge: Challenge['id'] }
export const useView = create<View & { goTo: (p: Partial<View>) => void }>(set => ({ section: 'travel', isOpen: false, place: null, pkmn: null, challenge: null, voice: null, planetarium: false, cinema: null, card: null, liveScene: null, sky: false, notice: null, now: new Date(), where: null, from3ds: false, goTo: p => set(p.section && p.isOpen === undefined ? { ...p, isOpen: true } : p) })) // going to a section opens the card
/** The time in Unova: this device's, or the 3DS's when the notebook follows it. */
let offset = 0
export const nowInGame = () => new Date(Date.now() + offset)
export function setClock(ms: number | null, where: string | null) { const v = useView.getState(), change = offset !== (ms ?? 0); offset = ms ?? 0; if (change || v.where !== where || v.from3ds !== (ms !== null)) v.goTo({ where, from3ds: ms !== null, ...(change ? { now: nowInGame() } : {}) }) }
export interface Sky { season: number; daytime: Daytime; weather: Weather }
export const skyOf = (s: Pick<SaveState, 'season' | 'daytime' | 'weather' | 'm'>, now: Date, where: string | null = null): Sky => { const st = s.season ?? seasonOf(now); return { season: st, daytime: s.daytime ?? daytimeOf(now, st), weather: s.weather ?? weatherOf(where ?? STOPS[s.m].place, st, now, !!where) } }
export function useSky() { const now = useView(v => v.now), season = useJournal(x => x.season), daytime = useJournal(x => x.daytime), weather = useJournal(x => x.weather), m = useJournal(x => x.m), where = useView(v => v.where); return { ...skyOf({ season, daytime, weather, m }, now, where), now } }

/** The state right now, without the actions. */
export const currentData = (): SaveState => { const s = useJournal.getState() as unknown as Record<string, unknown>; return structuredClone(Object.fromEntries(Object.keys(EMPTY).map(k => [k, s[k]]))) as unknown as SaveState }

// ── what comes from outside ──
const item = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {}), list = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])
const SPECIES = new Set(DEX.map(d => d.id)), CLAMP = (n: unknown, a: number, b: number, fallback: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(b, Math.max(a, Math.round(n))) : fallback)
const knownIds = (x: unknown, ids: Set<string>) => [...new Set(list(x).filter((v): v is string => typeof v === 'string' && ids.has(v)))]
const SHEET_IDS = new Set(SHEETS.map(x => x.id)), LEGEND_IDS = new Set(LEGENDS.map(x => x.id)), CHALLENGE_IDS = new Set<string>(CHALLENGES.map(x => x.id)), ENTRY_IDS = new Set(ENTRIES.map(x => x.id))
/** Cleans up a save coming from a file or a code: keeps only known fields and possible values. */
export function sanitize(x: unknown): SaveState {
  const d = item(x); if (typeof d.m !== 'number' || !Number.isFinite(d.m)) throw Error(tr('invalid save'))
  const species = (v: unknown) => Object.fromEntries(Object.keys(item(v)).filter(k => SPECIES.has(+k)).map(k => [k, 1])) as Record<number, 1>, yes = (k: 'spoilersOk' | 'images' | 'audio' | 'calm' | 'effects') => (typeof d[k] === 'boolean' ? (d[k] as boolean) : EMPTY[k])
  const caught = species(d.caught)
  return {
    journey: typeof d.journey === 'string' ? d.journey.slice(0, 40) : '', started: d.started !== false, name: (typeof d.name === 'string' ? d.name.trim().slice(0, 14) : '') || tr('Wayfarer'), hero: d.hero === 'm' || d.hero === 'f' ? d.hero : null,
    starter: d.starter === 'fire' || d.starter === 'water' ? d.starter : 'grass', m: CLAMP(d.m, 0, LAST_STOP, 0), spoilersOk: yes('spoilersOk'), caught, seen: { ...species(d.seen), ...caught },
    team: list(d.team).map(item).filter(q => SPECIES.has(q.id as number)).slice(0, 6).map(q => ({ id: q.id as number, level: CLAMP(q.level, 1, 100, 5), moves: [...new Set(list(q.moves).filter((n): n is number => typeof n === 'number' && !!MOVES[n]))].slice(0, 4), ...(typeof q.holds === 'number' && Object.hasOwn(ITEMS, String(q.holds)) ? { holds: q.holds } : {}) })),
    bag: [...new Map(list(d.bag).filter((q): q is [number, number] => Array.isArray(q) && Object.hasOwn(ITEMS, String(q[0])) && typeof q[1] === 'number' && q[1] >= 1).map(q => [Number(q[0]), CLAMP(q[1], 1, 999, 1)] as [number, number]))].slice(0, 700),
    done: Object.fromEntries(Object.keys(item(d.done)).filter(k => k.length < 80 && k !== '__proto__').slice(0, 2000).map(k => [k, 1])) as Record<string, 1>,
    found: knownIds(d.found, SHEET_IDS), readLegends: knownIds(d.readLegends, LEGEND_IDS), entries: knownIds(d.entries, ENTRY_IDS), wins: knownIds(d.wins, CHALLENGE_IDS), images: yes('images'), audio: yes('audio'), calm: yes('calm'), effects: yes('effects'),
    theme: d.theme === 'light' || d.theme === 'dark' ? d.theme : 'auto', season: typeof d.season === 'number' ? CLAMP(d.season, 0, 3, 0) : null,
    daytime: typeof d.daytime === 'string' && Object.hasOwn(DAYTIME_NAMES, d.daytime) ? (d.daytime as Daytime) : null, weather: typeof d.weather === 'string' && Object.hasOwn(WEATHER_NAMES, d.weather) ? (d.weather as Weather) : null, record: CLAMP(d.record, 0, 1e6, 0),
  }
}
export const toCode = (d: SaveState) => btoa(unescape(encodeURIComponent(JSON.stringify(toStored(d)))))
export const fromCode = (t: string) => sanitize(fromStored(JSON.parse(decodeURIComponent(escape(atob(t.replace(/\s+/g, '')))))))
export const exportCode = () => toCode(currentData())
export const importCode = (t: string) => useJournal.setState(fromCode(t))
