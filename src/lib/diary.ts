// The diary that writes itself: it compares two moments of the real game and notes down what has changed.
import { tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stored } from './stored'
import { place } from '../data/places'
import { BADGE_NAMES } from './names'
import { species } from './gamedata'
import type { Live } from './live'
import type { Creature } from './gen5'

export type Kind = 'beginning' | 'place' | 'companion' | 'levelUp' | 'evolve' | 'ko' | 'badge' | 'encounter' | 'shiny' | 'dex' | 'heal'
/** A fact: when, what, where, who. The words are written at the moment of showing it. */
export interface Fact { t: number; k: Kind; l?: string; id?: number; from?: number; n?: number; name?: string }
export interface Session { since: number; al: number; money0: number; money1: number; battles: number; ko: number; levels: number; caught: number; places: number }
export interface Diary { tid: number; name: string; done: Fact[]; sessions: Session[]; /** how many times you met each species in the wild */ count: Record<number, number> }
const MAX = 900, PAUSE = 25 * 60e3
export const NEW = (tid: number, name: string): Diary => ({ tid, name, done: [], sessions: [], count: {} })
export const useDiary = create<{ d: Diary | null }>()(persist(() => ({ d: null as Diary | null }), { name: 'taccuino-di-unima-diario', version: 1, storage: stored() }))
/** One instant of the game: only what the comparison needs. */
export interface Moment { tid: number; name: string; loc: string | null; team: Creature[]; badges: number; caught: number[]; money: number; foe: { id: number; level: number; hpMax: number } | null; wild: boolean }
export const moment = (d: Live, wild: (id: number, loc: string | null) => boolean): Moment | null => { const p = d.journey; if (!p || d.state !== 'game' || !p.whole) return null; const n = d.battle?.foe.find(x => x.hp > 0) ?? d.battle?.foe[0] ?? null; return { tid: p.tid, name: p.name, loc: d.place, team: p.team, badges: p.badges, caught: p.caught, money: p.money, foe: n && { id: n.id, level: n.level, hpMax: n.hpMax }, wild: !!(d.battle?.only || d.battle?.couple) && !!n && wild(n.id, d.place) } }

export function compare(a: Moment | null, b: Moment, t: number): Fact[] {
  if (!a || a.tid !== b.tid || a.name !== b.name) return [{ t, k: 'beginning', l: b.loc ?? undefined }]
  const out: Fact[] = [], l = b.loc ?? undefined, before = new Map(a.team.map(c => [c.pid, c])), arrivals = new Set(b.caught.filter(i => !a.caught.includes(i)))
  if (b.loc && b.loc !== a.loc) out.push({ t, k: 'place', l })
  for (const c of b.team) {
    const x = before.get(c.pid); if (c.egg) continue
    if (!x) { if (arrivals.has(c.id) || !a.caught.includes(c.id)) { out.push({ t, k: c.shiny ? 'shiny' : 'companion', l, id: c.id, n: c.level, name: c.name }); arrivals.delete(c.id) } continue }
    if (x.egg) { out.push({ t, k: 'companion', l, id: c.id, n: c.level, name: c.name }); arrivals.delete(c.id); continue }
    if (x.id !== c.id) { out.push({ t, k: 'evolve', l, id: c.id, from: x.id, n: c.level, name: c.name }); arrivals.delete(c.id) } else if (c.level > x.level) out.push({ t, k: 'levelUp', l, id: c.id, n: c.level, name: c.name })
    if (x.hp > 0 && c.hp === 0) out.push({ t, k: 'ko', l, id: c.id, n: c.level, name: c.name })
  }
  for (const id of arrivals) out.push({ t, k: 'dex', l, id })
  for (let i = 0; i < 8; i++) if ((b.badges >> i) & 1 && !((a.badges >> i) & 1)) out.push({ t, k: 'badge', l, n: i })
  // an encounter is new when someone appears and before there was no one, or someone else
  if (b.foe && b.wild && (!a.foe || a.foe.id !== b.foe.id || a.foe.level !== b.foe.level || a.foe.hpMax !== b.foe.hpMax)) out.push({ t, k: 'encounter', l, id: b.foe.id, n: b.foe.level })
  return out
}
/** Adds the facts to the diary and keeps the tally of the session. */
export function jot(d: Diary, f: Fact[], a: Moment | null, b: Moment, t: number): Diary {
  const isLast = d.sessions.at(-1), liveData = isLast && t - isLast.al < PAUSE && !!a, s: Session = liveData ? { ...isLast } : { since: t, al: t, money0: b.money, money1: b.money, battles: 0, ko: 0, levels: 0, caught: 0, places: 0 }, count = { ...d.count }
  s.al = t; s.money1 = b.money; if (b.foe && !a?.foe) s.battles++
  for (const x of f) { if (x.k === 'ko') s.ko++; if (x.k === 'levelUp') s.levels++; if (x.k === 'companion' || x.k === 'shiny' || x.k === 'dex') s.caught++; if (x.k === 'place') s.places++; if (x.k === 'encounter') count[x.id!] = (count[x.id!] ?? 0) + 1 }
  const written = f.filter(x => x.k !== 'encounter' && !(x.k === 'beginning' && liveData)) // encounters are only counted
  const done = [...d.done, ...written].slice(-MAX)
  return { ...d, done, count, sessions: [...(liveData ? d.sessions.slice(0, -1) : d.sessions), s].slice(-120) }
}
let before: Moment | null = null
/** To be called at every piece of news from the 3DS. Returns only what happened just now. */
export function observe(i: Moment | null, t = Date.now()): Fact[] {
  if (!i) return []; const s = useDiary.getState().d, d = s && s.tid === i.tid && s.name === i.name ? s : NEW(i.tid, i.name), f = compare(before, i, t), a = before; before = i
  const isLast = d.sessions.at(-1); if (!f.length && isLast && t - isLast.al < 60e3 && !(i.foe && !a?.foe)) return []
  try { useDiary.setState({ d: jot(d, f, a, i, t) }) } catch { /* storage full */ } return f
}
export const forget = () => { before = null }

const who = (f: Fact) => (f.name && f.id && f.name !== species(f.id).n ? `${f.name} (${species(f.id).n})` : f.id ? species(f.id).n : '')
export function tell(f: Fact): string {
  const where = f.l ? place(f.l).n : null
  switch (f.k) {
    case 'beginning': return where ? tr('You picked up the journey again from {0}.', where) : tr('You picked up the journey again.')
    case 'place': return where ? (place(f.l!).k === 'route' ? tr('On {0}.', where) : tr('Arrived: {0}.', where)) : tr('On the road.')
    case 'companion': return tr('{0} travels with you, from level {1}.', who(f), f.n)
    case 'shiny': return tr('{0} is shiny. A color that turns up one time in eight thousand.', who(f))
    case 'dex': return tr('{0} has joined the Pokédex.', who(f))
    case 'levelUp': return tr('{0} grew to level {1}.', who(f), f.n)
    case 'evolve': return tr('{0} evolved: now it’s {1}.', species(f.from!).n, species(f.id!).n)
    case 'ko': return tr('{0} fainted.', who(f))
    case 'badge': return tr('{0} Badge, won.', BADGE_NAMES[f.n!])
    case 'encounter': return tr('You met {0}.', who(f))
    case 'heal': return tr('Team back in full strength.')
  }
}
export const minutes = (s: Pick<Session, 'since' | 'al'>) => Math.max(1, Math.round((s.al - s.since) / 60e3))
/** The legs of the walk, without consecutive repeats, each with what happened there. */
export function stages(d: Diary, max = 14): { l: string; t: number; f: Fact[] }[] {
  const out: { l: string; t: number; f: Fact[] }[] = []
  for (const x of d.done) { if (!x.l) continue; let u = out.at(-1); if (!u || u.l !== x.l) { u = { l: x.l, t: x.t, f: [] }; out.push(u) } if (x.k !== 'place' && x.k !== 'beginning') u.f.push(x) }
  if (out.length <= max) return out
  const weight = (q: (typeof out)[number]) => q.f.reduce((a, x) => a + ({ badge: 50, shiny: 60, evolve: 20, companion: 12, dex: 6, ko: 3, levelUp: 1 }[x.k as string] ?? 0), 0), choices = new Set([out[0], out.at(-1)!, ...out.slice(1, -1).sort((a, b) => weight(b) - weight(a)).slice(0, max - 2)]); return out.filter(x => choices.has(x))
}
