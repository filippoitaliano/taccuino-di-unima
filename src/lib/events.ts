// What has just happened in the real game: compares two instants and works out the things to show.
// The diary (diary.ts) writes the story; here it is decided what deserves to appear on screen, and right away.
import { create } from 'zustand'
import type { Bag } from './bag'
import type { Creature } from './gen5'
import type { Daytime } from './time'

export type GameEvent =
  | { k: 'items'; things: Thing[]; /** how much you spent, if they come from a shop */ money: number }
  | { k: 'caughtIt'; c: Creature; /** first time for this species */ fresh: boolean; /** the Box it ended up in, if the team is full */ box: string | null }
  | { k: 'hatched'; c: Creature }
  | { k: 'evolve'; c: Creature; from: number }
  | { k: 'levelUp'; c: Creature; from: number; /** by how much the stats went up */ up: number[] }
  | { k: 'move'; c: Creature; move: number }
  | { k: 'growth'; v: Growth[]; /** how much was won in the same battle */ reward: number }
  | { k: 'ko'; c: Creature }
  | { k: 'fainted' }
  | { k: 'heal' }
  | { k: 'reward'; n: number }
  | { k: 'dex'; id: number }
  | { k: 'now'; daytime: Daytime }
  | { k: 'season'; season: number }
export interface Growth { c: Creature; from: number; up: number[]; moves: number[] }
export interface Thing { id: number; n: number; /** how many you have now */ total: number }
/** One instant of the game, with what the comparison needs. */
export interface Snapshot { tid: number; name: string; /** minutes of play */ time: number; bag: Bag; money: number; team: Creature[]; caught: number[]; /** there was a battle between this instant and the previous one */ battle: boolean }

const amount = (b: Bag) => { const m = new Map<number, number>(); for (const [id, n] of b) m.set(id, (m.get(id) ?? 0) + n); return m }
/** `already`: all the partners seen so far, in the team or in the Boxes. Whoever comes back from the PC is not a catch. */
export function compareEvents(a: Snapshot | null, b: Snapshot, already: ReadonlySet<number>): GameEvent[] {
  // Another game, a reloaded save, or too long without news: start again from here, silently.
  if (!a || a.tid !== b.tid || a.name !== b.name || b.time < a.time || b.time - a.time > 30) return []
  const out: GameEvent[] = [], before = new Map(a.team.map(c => [c.pid, c])), newSpecies = (id: number) => !a.caught.includes(id)
  for (const c of b.team) {
    const x = before.get(c.pid); if (c.egg) continue
    if (!x) { if (!already.has(c.pid)) out.push({ k: 'caughtIt', c, fresh: newSpecies(c.id), box: null }); continue }
    if (x.egg) { out.push({ k: 'hatched', c }); continue }
    if (x.id !== c.id) out.push({ k: 'evolve', c, from: x.id }); else if (c.level > x.level) out.push({ k: 'levelUp', c, from: x.level, up: c.st.map((v, i) => v - x.st[i]) })
    for (const move of c.moves) if (!x.moves.includes(move)) out.push({ k: 'move', c, move })
  }
  const alive = (s: Creature[]) => s.filter(c => !c.egg && c.hp > 0).length
  if (alive(a.team) && !alive(b.team) && b.team.length) out.push({ k: 'fainted' })
  else for (const c of b.team) { const x = before.get(c.pid); if (x && !c.egg && x.hp > 0 && c.hp === 0) out.push({ k: 'ko', c }) }
  // At the Pokémon Center everyone recovers without using anything up.
  const newInHand = new Set(out.flatMap(x => (x.k === 'caughtIt' || x.k === 'hatched' || x.k === 'evolve' ? [x.c.id] : [])))
  for (const id of b.caught) if (newSpecies(id) && !newInHand.has(id)) out.push({ k: 'dex', id }) // with a full team it goes to the Box, and the Box arrives in its own time
  const qa = amount(a.bag), qb = amount(b.bag), missing = (s: Creature[]) => s.reduce((t, c) => t + (c.egg ? 0 : c.hpMax - c.hp), 0), useUp = [...qa].some(([id, n]) => (qb.get(id) ?? 0) < n)
  if (!b.battle && !useUp && missing(a.team) > 0 && missing(b.team) === 0 && !out.some(x => x.k === 'levelUp' || x.k === 'evolve') && a.team.length === b.team.length && b.team.every(c => before.has(c.pid))) out.push({ k: 'heal' })
  // Items: count how many have arrived, leaving out those taken back from the partners' hands.
  const removed = new Map<number, number>(); for (const x of a.team) { const c = b.team.find(y => y.pid === x.pid); if (x.holds && (!c || c.holds !== x.holds)) removed.set(x.holds, (removed.get(x.holds) ?? 0) + 1) }
  const things: Thing[] = []; for (const [id, total] of qb) { const n = total - (qa.get(id) ?? 0) - (removed.get(id) ?? 0); if (n > 0) things.push({ id, n, total }) }
  if (things.length && things.length <= 8) out.push({ k: 'items', things, money: Math.max(0, a.money - b.money) })
  if (b.battle && b.money > a.money) out.push({ k: 'reward', n: b.money - a.money })
  return out
}
/** Everyone who levelled up is celebrated together, with the moves learned and the prize: one single screen instead of a queue of notices. */
export function gather(l: GameEvent[]): GameEvent[] {
  const up = l.flatMap(e => (e.k === 'levelUp' ? [e] : [])); if (!up.length) return l
  const who = new Set(up.map(e => e.c.pid)), reward = l.reduce((t, e) => t + (e.k === 'reward' ? e.n : 0), 0)
  return [{ k: 'growth', v: up.map(e => ({ c: e.c, from: e.from, up: e.up, moves: l.flatMap(x => (x.k === 'move' && x.c.pid === e.c.pid ? [x.move] : [])) })), reward }, ...l.filter(e => e.k !== 'levelUp' && e.k !== 'reward' && !(e.k === 'move' && who.has(e.c.pid)))]
}
/** Who appeared in the Boxes without ever going through the team. */
export const newInBox = (inside: (Creature & { box: number })[], names: string[], already: ReadonlySet<number>, caught: ReadonlySet<number>): GameEvent[] => inside.filter(c => !c.egg && !already.has(c.pid)).map(c => ({ k: 'caughtIt', c, fresh: !caught.has(c.id), box: names[c.box] ?? null }))

/** Big things are looked at one at a time; small ones slide by on the side. */
export const BIG_ONES = new Set<GameEvent['k']>(['items', 'caughtIt', 'hatched', 'evolve', 'growth'])
export interface Entry { n: number; e: GameEvent; t: number }
let count = 0
export const useQueue = create<{ bigOnes: Entry[]; smallOnes: Entry[] }>(() => ({ bigOnes: [], smallOnes: [] }))
export function enqueue(l: GameEvent[]) {
  if (!l.length) return; const v = l.map(e => ({ n: ++count, e, t: Date.now() })), s = useQueue.getState()
  useQueue.setState({ bigOnes: [...s.bigOnes, ...v.filter(x => BIG_ONES.has(x.e.k))].slice(-8), smallOnes: [...s.smallOnes, ...v.filter(x => !BIG_ONES.has(x.e.k))].slice(-6) })
}
export const removeVoice = (n: number) => { const s = useQueue.getState(); useQueue.setState({ bigOnes: s.bigOnes.filter(x => x.n !== n), smallOnes: s.smallOnes.filter(x => x.n !== n) }) }
export const flushQueue = () => useQueue.setState({ bigOnes: [], smallOnes: [] })
