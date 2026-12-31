// When Professor Juniper speaks, and what she says. Rules: nothing that gets ahead of the story, nothing twice, never one right after the other.
import { tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stored } from './stored'
import { CURIOSITIES, FROM_AFAR, FAMILIES, TIMES_OF_DAY, IN_PLACES, AT_STAGES, SPECIES, HELD_ITEMS, type Said } from '../data/juniper'
import { voice } from '../data/encyclopedia'
import { place, PLACES } from '../data/places'
import { can } from './auto'
import { species, visible } from './gamedata'
import type { GameEvent } from './events'
import { useJournal } from './state'

/** The button at the bottom of the balloon: leads to the page that talks about it. */
export type Destination = { t: 'voice'; id: string } | { t: 'place'; id: string } | { t: 'pokemon'; id: number }
export interface Beat { /** so it is not repeated */ k: string; d: Said; /** the higher, the sooner she says it */ weight: number; /** when it happened */ when: number; /** it is about this place: if you have left it, she says nothing */ loc?: string; pk?: number; /** you called her: she answers right away */ requested?: boolean }

/** The things already said, game by game, oldest first. The last four games are kept. */
export const useMemory = create<{ said: Record<string, string[]> }>()(persist((): { said: Record<string, string[]> } => ({ said: {} }), { name: 'taccuino-di-unima-aralia', version: 1, storage: stored() }))
const NONE_YET: string[] = []
export const saidFor = (journey: string) => useMemory.getState().said[journey] ?? NONE_YET
const mark = (k: string) => { const p = useJournal.getState().journey, d = useMemory.getState().said, l = d[p] ?? []; if (l.includes(k)) return; const { [p]: _, ...others } = d; void _; useMemory.setState({ said: Object.fromEntries([...Object.entries(others).slice(-3), [p, [...l, k]]]) }) }

// ── the lines, found again from their key ──
export const base = (id: number) => { let s = species(id); while (s.f) s = species(s.f); return s.id }
export function sayingOf(k: string): Said | undefined {
  const [t, a, b] = k.split(':')
  return t === 'l' ? IN_PLACES[a]?.[+b] : t === 't' ? AT_STAGES[+a] : t === 'o' ? HELD_ITEMS[+a] : t === 'f' ? FAMILIES.find(f => f.k === a)?.d : t === 's' ? (SPECIES[+a] ? { t: SPECIES[+a], u: 'happy' } : undefined) : t === 'c' ? CURIOSITIES[+a] : k === 'k:fromAfar' ? FROM_AFAR : t === 'k' ? TIMES_OF_DAY[a] : undefined
}
/** Where the button leads, if the stop already allows opening that page. */
export function destinationOf(b: Pick<Beat, 'k' | 'd' | 'loc' | 'pk'>, m: number): Destination | null {
  const v = b.d.v ? voice(b.d.v) : undefined; if (b.pk && visible(b.pk, m)) return { t: 'pokemon', id: b.pk }
  return v && v.m <= m ? { t: 'voice', id: v.id } : b.loc && place(b.loc).m <= m ? { t: 'place', id: b.loc } : null
}
export const withName = (t: string, name: string) => t.replaceAll('{name}', name || tr('Wayfarer'))

/** The next thing to say about a place, among those that may already be known. */
export function ofPlace(loc: string, m: number, said: string[]): { k: string; d: Said } | null {
  if (!PLACES.some(l => l.id === loc) || place(loc).m > m) return null
  const l = (IN_PLACES[loc] ?? []).map((d, i) => ({ k: `l:${loc}:${i}`, d })).filter(x => (x.d.m ?? 0) <= m); return l.find(x => !said.includes(x.k)) ?? null
}
/** From what has just happened to the possible lines, without those already heard. `caught`: how many species are in the Pokédex now. */
export function beatsFor(e: GameEvent[], caught: number, m: number, said: string[], when: number): Beat[] {
  const out: Beat[] = [], yes = (k: string, weight: number, other: Partial<Beat> = {}) => { const d = sayingOf(k); if (!d || (d.m ?? 0) > m || said.includes(k) || out.some(x => x.k === k)) return false; out.push({ k, d, weight, when, ...other }); return true }
  const youKnow = (id: number, weight: number) => { const b = base(id); if (SPECIES[b]) { if (visible(b, m)) yes('s:' + b, weight, { pk: id }) } else yes('k:fromAfar', 2, { pk: id }) }
  let newOnes = 0
  for (const x of e) {
    if (x.k === 'items') { for (const c of x.things) if (!yes('o:' + c.id, x.money ? 2 : 4)) { const f = !Object.hasOwn(HELD_ITEMS, c.id) && FAMILIES.find(q => q.v(c.id)); if (f) yes('f:' + f.k, x.money ? 1 : 2) } }
    else if (x.k === 'caughtIt') { if (x.c.shiny) yes('k:shiny', 6, { pk: x.c.id }); if (x.fresh) { newOnes++; if (caught <= 2) yes('k:caughtFirst', 5); youKnow(x.c.id, 4) } }
    else if (x.k === 'hatched') { if (x.c.shiny) yes('k:shiny', 6, { pk: x.c.id }); yes('k:bornAt', 5); youKnow(x.c.id, 3) }
    else if (x.k === 'dex') { newOnes++; youKnow(x.id, 4) }
    else if (x.k === 'evolve') { if (!yes('k:evolve', 5)) yes('k:evolvesOnly', 3) }
    else if (x.k === 'ko') yes('k:ko', 2)
    else if (x.k === 'fainted') { if (!yes('k:fainted', 5)) yes('k:fainted2', 4) }
    else if (x.k === 'now') { if (x.daytime === 'night' || x.daytime === 'morning') yes('k:' + x.daytime, 1) }
    else if (x.k === 'season') yes('k:season' + x.season, 3)
  }
  for (const n of [150, 100, 50, 25, 10]) if (newOnes && caught >= n && caught - newOnes < n) { yes('k:dex' + n, 5); break }
  return out
}

// ── the queue ──
/** `now`: what she is saying. `mute`: until when she does not disturb. */
export const useJuniper = create<{ now: Beat | null; tail: Beat[]; mutate: number }>(() => ({ now: null, tail: [], mutate: 0 }))
const OLD = 100000, PAUSE = 22000, QUIET = 90000
/** What to say now: the most important thing, among those still fresh and still true. */
export function nextOne(tail: Beat[], here: string | null, now: number, mutate: number): Beat | null {
  const l = tail.filter(b => now - b.when < OLD && (!b.loc || b.loc === here) && (now >= mutate || b.weight >= 5)); return l.sort((a, b) => b.weight - a.weight || b.when - a.when)[0] ?? null
}
let here: string | null = null
function put(l: Beat[]) { if (!l.length || !can('juniper')) return; const { tail, now } = useJuniper.getState(); useJuniper.setState({ tail: [...tail, ...l.filter(b => now?.k !== b.k && !tail.some(x => x.k === b.k))].slice(-12) }) }
const things = () => { const s = useJournal.getState(); return { m: s.m, said: saidFor(s.journey) } }
/** News from the real game. */
export const listen = (e: GameEvent[], caught: number) => { const { m, said } = things(); put(beatsFor(e, caught, m, said, Date.now())) }
let isDone = ''
/** Where the player is. Called at every piece of news: she speaks only if the place has changed, or if the story has just brought us there. */
export function arrival(loc: string | null) {
  const { m, said } = things(), k = loc + '@' + (loc && place(loc).m <= m); here = loc; if (!loc || k === isDone) return; isDone = k
  const x = ofPlace(loc, m, said); if (x) put([{ ...x, weight: 3, when: Date.now(), loc }])
}
export const forgetQueue = () => { isDone = ''; here = null; useJuniper.setState({ now: null, tail: [], mutate: 0 }) }
/** Tries to make her speak. To be called only when the screen is free. */
export function speak() {
  const { now, tail, mutate } = useJuniper.getState(); if (now || !can('juniper')) return; const t = Date.now(), s = useJournal.getState(), b: Beat | null = s.started && !saidFor(s.journey).includes('t:0') ? { k: 't:0', d: AT_STAGES[0], weight: 7, when: t } : nextOne(tail, here, t, mutate); if (!b) return
  mark(b.k); useJuniper.setState({ now: b, tail: tail.filter(x => x !== b && t - x.when < OLD) })
}
/** She has finished, or was dismissed: in that case she stays quiet for longer. */
export const quiet = (dismissed: boolean) => useJuniper.setState({ now: null, mutate: Date.now() + (dismissed ? QUIET : PAUSE) })
/** The player called her: first the place they are in, then one curiosity at a time. */
export function call(where: string) {
  const { m, said } = things(), l = ofPlace(where, m, said), freeOnes = CURIOSITIES.map((d, i) => ({ k: 'c:' + i, d })).filter(x => (x.d.m ?? 0) <= m), last = useJuniper.getState().now?.k
  const newOnes = freeOnes.filter(x => !said.includes(x.k)), turn = (newOnes.length ? newOnes : [...freeOnes, ...(IN_PLACES[where] ?? []).map((d, i) => ({ k: `l:${where}:${i}`, d })).filter(x => place(where).m <= m && (x.d.m ?? 0) <= m)]).filter(x => x.k !== last), x = l ?? (newOnes.length ? turn[0] : turn[Math.floor(Math.random() * turn.length)])
  mark(x.k); useJuniper.setState(s => ({ now: { ...x, weight: 9, when: Date.now(), requested: true, ...(x.k.startsWith('l:') ? { loc: where } : {}) }, tail: s.tail.filter(b => b.k !== x.k) }))
}
/** What she has already told in this game, most recent first. */
export const fieldNotes = (said: string[]) => said.map(k => ({ k, d: sayingOf(k), ...(k.startsWith('l:') ? { loc: k.split(':')[1] } : {}), ...(k.startsWith('s:') ? { pk: +k.slice(2) } : {}) })).filter((x): x is typeof x & { d: Said } => !!x.d).reverse()

// She introduces herself once per game, and has something to say at every stop reached. Loading a save is not reaching a stop.
useJournal.subscribe((a, b) => {
  if (a.journey !== b.journey || a.started !== b.started) { if (a.journey !== b.journey) forgetQueue(); return }
  if (a.m === b.m + 1 && AT_STAGES[a.m] && !saidFor(a.journey).includes('t:' + a.m)) put([{ k: 't:' + a.m, d: AT_STAGES[a.m], weight: 6, when: Date.now() }])
})
