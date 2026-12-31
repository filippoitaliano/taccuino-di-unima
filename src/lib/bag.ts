// The bag of the real game: what is inside and what it can be good for right now.
import { tr } from '../i18n'
import itemNames from '../data/gen/items.json'
import { STOPS } from '../data/stops'
import { place, PLACES, ROADS } from '../data/places'
import { evolvesInto, LEARNS, evoLevel, MOVES, TM, species, visible } from './gamedata'
import { captureScene, hits, bestMove, type Fighter } from './battle'

/** Pairs of item number (as in the game) and quantity. */
export type Bag = [number, number][]
export const ITEMS = Object.fromEntries(Object.entries(itemNames).map(([k, n]) => [k, tr(n)])) as Record<string, string>
/** Key Items: those of their own pocket, from number 428 up. */
const BASE = new Set(Object.keys(itemNames).map(Number).filter(i => (i >= 428 && i <= 484) || (i >= 501 && i <= 536) || [574, 575, 577, 578, 616, 617, 621].includes(i) || (i >= 626 && i <= 638)))
const POCKETS = [[0, 0x4d8], [0x4d8, 0x624], [0x624, 0x7d8], [0x7d8, 0x898], [0x898, 0x998]]
export function readBag(d: Uint8Array): Bag {
  const out: Bag = [], seen = new Set<number>()
  for (const [a, b] of POCKETS) for (let o = a; o + 4 <= Math.min(b, d.length); o += 4) { const id = d[o] | (d[o + 1] << 8), n = d[o + 2] | (d[o + 3] << 8); if (!id || !n) continue; if (ITEMS[id] && n <= 999 && !seen.has(id)) { seen.add(id); out.push([id, n]) } }
  return out
}
export const amount = (b: Bag, id: number) => b.find(x => x[0] === id)?.[1] ?? 0
/** Number of the TM (1-95) or HM (101-106) of an item. */
export const machine = (id: number) => (id >= 328 && id <= 419 ? id - 327 : id >= 618 && id <= 620 ? id - 525 : id >= 420 && id <= 425 ? id - 319 : null)
export const learns = (id: number, move: number) => !!LEARNS[id]?.t.includes(move)

// ── catching ──
export interface Throwing { id: number; n: number; p: number; first: boolean }
/** The Balls you have, from the best suited. The Master Ball is never recommended: that one is your call. */
export function smallBalls(b: Bag, n: { id: number; hp: number; hpMax: number; level: number }, c: { caughtIt: boolean; dark: boolean }): Throwing[] {
  const d = species(n.id), strength: Record<number, number> = { 2: 2, 3: 1.5, 4: 1, 6: d.t.includes(10) || d.t.includes(6) ? 3 : 1, 7: 1, 8: Math.max(1, (41 - n.level) / 10), 9: c.caughtIt ? 3 : 1, 10: 1, 11: 1, 12: 1, 13: c.dark ? 3.5 : 1, 14: 1, 15: 5 }
  return b.filter(([id]) => strength[id]).map(([id, q]) => ({ id, n: q, p: captureScene(d.c, n.hpMax ? n.hp / n.hpMax : 1, strength[id], 1), first: id === 15 })).sort((x, y) => Math.min(y.p, 0.95) - Math.min(x.p, 0.95) || strength[x.id] - strength[y.id] || y.n - x.n) // all else equal, or nearly certain, the plainest one
}

// ── healing ──
const HP: [number, number][] = [[155, 10], [17, 20], [26, 50], [30, 50], [31, 60], [32, 80], [33, 100], [25, 200], [24, 999], [23, 999]]
const STATE: Record<string, number[]> = { sleep: [21, 150, 27, 157], poison: [18, 151, 27, 157], badPoison: [18, 151, 27, 157], burn: [19, 152, 27, 157], frost: [20, 153, 27, 157], paralysis: [22, 149, 27, 157] }
export interface Heal { id: number; n: number; whatKind: 'rianima' | 'hp' | 'state'; hp?: number }
/** The right item for whoever is unwell: the humblest that will do, so the good ones are not wasted. */
export function heal(b: Bag, c: { hp: number; hpMax: number; state: string | null }): Heal | null {
  if (!c.hp) { const id = [28, 29].find(i => amount(b, i)); return id ? { id, n: amount(b, id), whatKind: 'rianima' } : null }
  if (c.hp * 2 <= c.hpMax) { const have = HP.filter(([i]) => amount(b, i)), missing = c.hpMax - c.hp, x = have.find(([, v]) => v >= missing * 0.7) ?? have.at(-1); if (x) return { id: x[0], n: amount(b, x[0]), whatKind: 'hp', hp: Math.min(c.hpMax, c.hp + x[1]) } }
  const id = c.state ? STATE[c.state]?.find(i => amount(b, i)) : undefined; return id ? { id, n: amount(b, id), whatKind: 'state' } : null
}

// ── getting ready ──
export interface TMIdea { id: number; move: number; who: number; versus: number[] }
/** TMs you already have that really improve a match-up: whoever learns one hits harder than it does now. */
export function usefulTMs(b: Bag, team: Fighter[], enemies: Fighter[], max = 3): TMIdea[] {
  const v: (TMIdea & { g: number })[] = []
  for (const [id] of b) {
    const k = machine(id), move = k && k < 100 ? TM[k] : 0; if (!move || !MOVES[move] || MOVES[move][2] === 1) continue
    team.forEach((x, who) => { if (x.moves.includes(move) || !learns(x.id, move)) return; let g = 0; const versus: number[] = []; for (const n of enemies) { const a = bestMove(x, n).d, c = bestMove({ ...x, moves: [move] }, n).d; if (c > a) g += Math.min(100, c) - Math.min(100, a); if (hits(c) < hits(a)) versus.push(n.id) } if (versus.length && g / enemies.length >= 8) v.push({ id, move, who, versus: [...new Set(versus)], g }) })
  }
  const out: TMIdea[] = []; for (const { g: _, ...x } of v.sort((a, b2) => b2.g - a.g)) { void _; if (out.length < max && !out.some(o => o.id === x.id || o.who === x.who)) out.push(x) } return out
}
/** Items that raise the moves of one type by 20%. */
const PUSH: Record<number, number> = { 222: 6, 233: 8, 237: 4, 238: 5, 239: 11, 240: 16, 241: 1, 242: 12, 243: 10, 244: 2, 245: 3, 246: 14, 247: 7, 248: 13, 249: 9, 250: 15, 251: 0 }
export interface ItemIdea { id: number; who: number; type: number }
export function usefulItems(b: Bag, team: Fighter[], holders: number[] = []): ItemIdea[] {
  const out: ItemIdea[] = []
  for (const [id] of b) { const type = PUSH[id]; if (type === undefined) continue; const f = (x: Fighter) => Math.max(0, ...x.moves.filter(m => MOVES[m] && MOVES[m][2] !== 1 && MOVES[m][1] === type).map(m => MOVES[m][3] * (species(x.id).t.includes(type) ? 1.5 : 1))); const who = team.map((x, i) => ({ i, f: holders[i] || out.some(o => o.who === i) ? 0 : f(x) })).sort((p, q) => q.f - p.f)[0]; if (who?.f) out.push({ id, who: who.i, type }) }
  return out
}
export interface EvolutionIdea { who: number; in: number; how: 'levelUp' | 'stone'; missing?: number; id?: number }
/** Who is about to evolve. The evolution has a name only if the notebook may already show it. */
export function evolutions(b: Bag, team: { id: number; level: number }[], m: number): (EvolutionIdea & { note: boolean })[] {
  return team.flatMap((x, who) => evolvesInto(x.id).flatMap((e): (EvolutionIdea & { note: boolean })[] => {
    const l = evoLevel(e), note = visible(e.id, m); if (l) { const missing = l - x.level; return missing <= 3 ? [{ who, in: e.id, how: 'levelUp', missing: Math.max(1, missing), note }] : [] }
    const p = b.find(([id]) => ((id >= 80 && id <= 85) || (id >= 107 && id <= 109)) && ITEMS[id] === e.e); return p ? [{ who, in: e.id, how: 'stone', id: p[0], note }] : []
  }))
}

// ── getting around ──
export interface HM { n: number; move: number; have: boolean; knows: number | null; can: number[] }
/** The six HMs: whether you have them, who in the team knows them and who could learn them. */
export const hmList = (b: Bag, team: { id: number; moves: number[] }[]): HM[] => [1, 2, 3, 4, 5, 6].map(n => { const move = TM[100 + n], knows = team.findIndex(x => x.moves.includes(move)); return { n, move, have: amount(b, 419 + n) > 0, knows: knows < 0 ? null : knows, can: team.map((x, i) => (learns(x.id, move) ? i : -1)).filter(i => i >= 0) } })

const NEARBY_LIST = (() => { const m = new Map<string, string[]>(); for (const [a, b] of ROADS) { m.set(a, [...(m.get(a) ?? []), b]); m.set(b, [...(m.get(b) ?? []), a]) } return m })()
/** The shortest way between two places, passing only through those already open. Includes start and end. */
export function road(from: string, a: string, m: number): string[] | null {
  const before = new Map<string, string | null>([[from, null]]), tail = [from]
  for (let i = 0; i < tail.length; i++) { const x = tail[i]; if (x === a) { const out = [a]; let p = before.get(a); while (p) { out.unshift(p); p = before.get(p) } return out } for (const v of NEARBY_LIST.get(x) ?? []) if (!before.has(v) && (v === a || place(v).m <= m)) { before.set(v, x); tail.push(v) } }
  return null
}
export interface RouteLine { /** town to land in, if flying is worth it */ flight: string | null; steps: string[] }
/** How to get there. Flying is suggested only if it saves at least two legs. */
/** A town that has certainly been visited: with Fly you can only land there. */
export const reached = (id: string, m: number) => { const i = STOPS.findIndex(f => f.place === id); return i < 0 ? place(id).m < m : i <= m }
export function routeLine(from: string, a: string, m: number, fly: boolean): RouteLine | null {
  const feet = road(from, a, m); if (!fly) return feet && { flight: null, steps: feet }
  let best: { c: string; p: string[] } | null = null; for (const l of PLACES) { if (l.k !== 'city' || l.id === from || !reached(l.id, m)) continue; const p = road(l.id, a, m); if (p && (!best || p.length < best.p.length)) best = { c: l.id, p } }
  return best && (!feet || best.p.length + 1 < feet.length) ? { flight: best.c, steps: best.p } : feet && { flight: null, steps: feet }
}
const WORDS: Record<number, RegExp> = { 1: /\bTaglio\b/, 2: /\bVolo\b/, 3: /\bSurf\b/, 4: /\bForza\b/, 5: /\bCascata\b/, 6: /\bSub\b/ }
/** Notes of places already open that call for an HM. */
export const withHM = (n: number, m: number) => PLACES.filter(l => l.m <= m).flatMap(l => l.p.map((p, i) => ({ l: l.id, i, t: p[2], m: p[0] })).filter(p => p.m <= m && WORDS[n].test(p.t) && !/MN0/.test(p.t)))
/** The “to collect” entries that the bag proves already taken: TMs and HMs are never used up, and there is only one Bicycle. */
export function gathered(b: Bag): string[] {
  const have = new Set(b.map(([id]) => ITEMS[id])); if (!have.size) return []
  return PLACES.flatMap(l => l.p.flatMap((p, i) => { if (p[1] !== 'item') return []; const things = p[2].match(/\b(?:M[TN]|[TH]M)\d\d\b|\bBic(?:icletta|ycle)\b/g); return things?.every(c => have.has(c)) ? [l.id + ':' + i] : [] }))
}
/** The pockets as the notebook shows them. */
export function pockets(b: Bag) {
  const t = { ball: [] as Bag, heals: [] as Bag, berries: [] as Bag, tm: [] as Bag, hm: [] as Bag, base: [] as Bag, other: [] as Bag }
  for (const x of b) { const [id] = x, k = machine(id); (id <= 16 ? t.ball : id <= 54 ? t.heals : id >= 149 && id <= 212 ? t.berries : k ? (k > 100 ? t.hm : t.tm) : BASE.has(id) ? t.base : t.other).push(x) }
  t.tm.sort((x, y) => machine(x[0])! - machine(y[0])!); return t
}
