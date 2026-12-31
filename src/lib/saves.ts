// The saves: snapshots of the notebook, kept next to the current game and never on top of it.
import { tr } from '../i18n'
import { create } from 'zustand'
import { STOPS, LAST_STOP } from '../data/stops'
import { CHALLENGES } from '../data/challenges'
import { skyOf, fromCode, currentData, sanitize, useJournal, type Sky, type SaveState } from './state'
import { WEATHER_NAMES, DAYTIME_NAMES, type Weather, type Daytime } from './time'
import { fromStored, toStored } from './stored'

export const SLOT = 'taccuino-di-unima-salvataggi'
/** hand = you wanted it; stop = stop reached; before = copy made just before changing everything. */
export type Kind = 'hand' | 'stage' | 'before'
export interface Shot { id: string; kind: Kind; when: number; name: string; imported?: true; sky: Sky; data: SaveState }
const ROOF: Record<'stage' | 'before', number> = { stage: 150, before: 6 }
const CAPACITY = 3_500_000 // the browser offers about 5 million characters: the rest is for the current game
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const useSaves = create<{ list: Shot[] }>(() => ({ list: read() }))
function sanitizeShot(x: unknown): Shot | null {
  try {
    const o = x as Partial<Shot>, data = sanitize(o.data), when = typeof o.when === 'number' && o.when > 0 && o.when < 8e15 ? o.when : Date.now(), c = (o.sky ?? {}) as Partial<Sky>, base = skyOf(data, new Date(when))
    return { id: typeof o.id === 'string' && /^[a-z0-9]{4,40}$/.test(o.id) ? o.id : newId(), kind: o.kind === 'stage' || o.kind === 'before' ? o.kind : 'hand', when, name: typeof o.name === 'string' ? o.name.trim().slice(0, 40) : '', ...(o.imported ? { imported: true as const } : {}), data,
      sky: { season: [0, 1, 2, 3].includes(c.season!) ? c.season! : base.season, daytime: Object.hasOwn(DAYTIME_NAMES, c.daytime ?? '') ? (c.daytime as Daytime) : base.daytime, weather: Object.hasOwn(WEATHER_NAMES, c.weather ?? '') ? (c.weather as Weather) : base.weather } }
  } catch { return null }
}
function read(): Shot[] {
  let t: string | null = null; try { t = localStorage.getItem(SLOT) } catch { return [] } if (!t) return []
  try { return sortBy((fromStored(JSON.parse(t)) as { list: unknown[] }).list.map(sanitizeShot).filter(x => x !== null)) }
  catch { try { localStorage.setItem(SLOT + '-rotto', t) } catch { /* no room for the copy */ } return [] } // an unreadable list is not thrown away: it is set aside
}
function sortBy(l: Shot[]) { return l.sort((a, b) => b.when - a.when) }
export const reread = () => useSaves.setState({ list: read() })
/** Writes the list. If room runs out it lets go of the oldest automatic saves, never of those made by hand. */
function write(l: Shot[], protect: string[] = []): boolean {
  let x = sortBy([...l]); for (const g of ['stage', 'before'] as const) { const gone = new Set(x.filter(s => s.kind === g && !protect.includes(s.id)).slice(Math.max(0, ROOF[g] - x.filter(s => s.kind === g && protect.includes(s.id)).length)).map(s => s.id)); x = x.filter(s => !gone.has(s.id)) }
  for (;;) {
    try { const t = JSON.stringify(toStored({ format: 1, list: x })); if (t.length > CAPACITY) throw Object.assign(Error('full'), { name: 'QuotaExceededError' }); localStorage.setItem(SLOT, t); useSaves.setState({ list: x }); return true }
    catch (e) { const i = /quota/i.test((e as Error)?.name ?? '') ? x.findLastIndex(s => s.kind !== 'hand' && !protect.includes(s.id)) : -1; if (i < 0) return false; x = x.filter((_, k) => k !== i) }
  }
}
const equals = (a: SaveState, b: SaveState) => JSON.stringify(travel(a)) === JSON.stringify(travel(b))
/** Takes a picture of the current game. Returns the snapshot, or null if the browser does not allow writing. */
export function snap(kind: Kind, name = ''): Shot | null {
  const data = currentData(), now = new Date(), l = read(), twin = l.find(s => s.kind === kind && s.name === name.trim() && equals(s.data, data)) // the very same moment: the time is updated, no duplicate is made
  const s: Shot = { id: twin?.id ?? newId(), kind, when: now.getTime(), name: name.trim().slice(0, 40), sky: skyOf(data, now), data }
  return write([s, ...l.filter(x => x !== twin)], [s.id]) ? s : null
}
export const remove = (id: string) => write(read().filter(s => s.id !== id))
export const putBack = (s: Shot) => write([s, ...read().filter(x => x.id !== s.id)], [s.id])
export const rename = (id: string, name: string) => write(read().map(s => (s.id === id ? { ...s, name: name.trim().slice(0, 40) } : s)), [id])
export const emptyOut = () => write([])

// ── the journey and the preferences are two different things: loading brings back the former and leaves the latter alone ──
const TRAVEL = ['journey', 'name', 'hero', 'starter', 'm', 'seen', 'caught', 'team', 'done', 'found', 'readLegends', 'wins'] as const
function travel(d: SaveState) { return Object.fromEntries(TRAVEL.map(k => [k, d[k] ?? null])) as Pick<SaveState, (typeof TRAVEL)[number]> }
/** Loads a snapshot. Returns how to go back to exactly the way it was. */
export function load(s: Shot): () => void {
  const before = currentData(), copy = before.started && !read().some(x => equals(x.data, before)) ? snap('before', tr('Before loading')) : null, d = structuredClone(s.data)
  useJournal.setState(before.started ? { ...travel(d), record: Math.max(before.record, d.record) } : { ...d, started: true, calm: before.calm || d.calm }) // on a new notebook the preferences come along too
  return () => { useJournal.setState(before.started ? { ...travel(before), record: before.record } : before); if (copy) remove(copy.id) }
}
/** Moves on to a stop and leaves an automatic save. */
export function advance(m: number): Shot | null {
  const s = useJournal.getState(); if (m <= s.m || m > LAST_STOP) return null
  s.set({ m, wins: [...new Set([...s.wins, ...CHALLENGES.filter(x => x.end <= m).map(x => x.id)])] }); return snap('stage')
}
/** A save that came from outside may mention places not seen yet: until it is loaded, it stays covered. */
export const hiddenPart = (s: Shot, m: number, started: boolean) => !!s.imported && started && s.data.m > m
export const titleOf = (s: Shot) => s.name || STOPS[s.data.m].name

// ── files ──
export const fileName = (l: Shot[]) => 'taccuino-unima-' + (l.length === 1 ? `${titleOf(l[0])}-${new Date(l[0].when).toISOString().slice(0, 10)}` : 'tutto-' + new Date().toISOString().slice(0, 10)).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-') + '.json'
export const pack = (l: Shot[], images?: Record<string, string>) => JSON.stringify(toStored({ app: 'taccuino-di-unima', format: 1, created: new Date().toISOString(), saves: l.map(({ imported: _, ...s }) => { void _; return s }), ...(images && Object.keys(images).length ? { images } : {}) }))
/** Reads a notebook file or a copied code. Throws an error with a sentence to show. */
export function unpack(t: string): { shots: Shot[]; images: Record<string, string> } {
  const x = t.trim().replace(/^\uFEFF/, '')
  if (!x.startsWith('{')) { try { const data = fromCode(x); return { shots: [{ id: newId(), kind: 'hand', when: Date.now(), name: '', sky: skyOf(data, new Date()), data }], images: {} } } catch { throw Error(tr('This code isn’t valid. Copy all of it again.')) } }
  let o: { app?: unknown; format?: unknown; saves?: unknown; images?: unknown }; try { o = fromStored(JSON.parse(x)) as typeof o } catch { throw Error(tr('The file is damaged or incomplete. Try downloading it again.')) }
  if (o.app !== 'taccuino-di-unima' || !Array.isArray(o.saves)) throw Error(tr('This file doesn’t come from the Unova Notebook.'))
  if (typeof o.format === 'number' && o.format > 1) throw Error(tr('This file comes from a newer version of the notebook. Update the app and try again.'))
  const shots = o.saves.slice(0, 500).map(sanitizeShot).filter(s => s !== null); if (!shots.length) throw Error(tr('There’s no readable save in this file.'))
  return { shots, images: Object.fromEntries(Object.entries((o.images ?? {}) as Record<string, unknown>).filter((e): e is [string, string] => /^[ps]-?[a-z0-9-]{1,30}$/.test(e[0]) && typeof e[1] === 'string' && /^data:image\/(png|jpeg|gif|webp|avif|svg\+xml|bmp);base64,/.test(e[1]))) }
}
/** Adds saves that came from outside, without touching those already there. */
export function welcome(shots: Shot[]): { arrivals: Shot[]; already: number; ok: boolean } {
  const l = read(), arrivals: Shot[] = []; for (const s of shots) { const same = l.find(x => x.id === s.id); if (same && equals(same.data, s.data)) continue; arrivals.push({ ...s, id: same ? newId() : s.id, imported: true }) }
  return { arrivals: sortBy(arrivals), already: shots.length - arrivals.length, ok: !arrivals.length || write([...arrivals, ...l], arrivals.map(s => s.id)) }
}
if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === SLOT) reread() }) // another tab has saved
