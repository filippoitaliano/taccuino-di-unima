// A battle rehearsal: turns simulated with average damage. No items, status moves, critical hits or voluntary switches.
import { species } from './gamedata'
import { effectiveness, bestMove, statistics, type Fighter } from './battle'
import { MOVES } from './gamedata'

export type GameEvent =
  | { k: 'enter'; mine: boolean; i: number }
  | { k: 'hit'; mine: boolean; i: number; j: number; move: number; d: number; hp: number; eff: number }
  | { k: 'ko'; mine: boolean; i: number }
  | { k: 'end'; wins: boolean | null; remain: number }
const speed = (c: Fighter) => (c.st ?? statistics(species(c.id), c.level, typeof c.iv === 'number' ? c.iv : undefined))[5]
/** Who to send against the opponent on the field, given the HP left on both sides. */
export function chosen(mine: Fighter[], hp: number[], n: Fighter, hpN: number) {
  let best = -1, score = -Infinity
  mine.forEach((c, i) => { if (hp[i] <= 0) return; const a = bestMove(c, n).d, b = bestMove(n, c).d, ca = a > 0 ? Math.ceil(hpN / a) : 99, cb = b > 0 ? Math.ceil(hp[i] / b) : 99, first = speed(c) >= speed(n), v = (ca < cb || (ca === cb && first) ? 100 : 0) - ca * 6 + Math.min(cb, 8) * 3; if (v > score) { score = v; best = i } })
  return best
}
export function simulate(mine: Fighter[], theirs: Fighter[]): GameEvent[] {
  const ev: GameEvent[] = [], hp = [mine.map(() => 100), theirs.map(() => 100)]; if (!mine.length || !theirs.length) return ev
  let j = 0, i = chosen(mine, hp[0], theirs[0], 100); ev.push({ k: 'enter', mine: false, i: 0 }, { k: 'enter', mine: true, i })
  const end = (wins: boolean | null) => { ev.push({ k: 'end', wins, remain: hp[0].filter(x => x > 0).length }); return ev }
  for (let turnNo = 0; turnNo < 120; turnNo++) {
    const a = mine[i], b = theirs[j], before = speed(a) >= speed(b); let moved = false
    for (const mine of before ? [true, false] : [false, true]) {
      const who = mine ? a : b, other = mine ? b : a, x = bestMove(who, other), p = hp[mine ? 1 : 0], q = mine ? j : i
      if (hp[mine ? 0 : 1][mine ? i : j] <= 0 || x.d <= 0) continue
      moved = true; p[q] = Math.max(0, p[q] - x.d); if (p[q] < 0.5) p[q] = 0
      ev.push({ k: 'hit', mine, i: mine ? i : j, j: q, move: x.move, d: x.d, hp: p[q], eff: x.move ? effectiveness(MOVES[x.move][1], species(other.id).t) : 1 })
      if (p[q] <= 0) { ev.push({ k: 'ko', mine: !mine, i: q }); break }
    }
    if (!moved) { const alt = mine.findIndex((c, k) => hp[0][k] > 0 && bestMove(c, b).d > 0); if (alt < 0) return end(null); i = alt; ev.push({ k: 'enter', mine: true, i }); continue }
    if (hp[1][j] <= 0) { if (++j >= theirs.length) return end(true); ev.push({ k: 'enter', mine: false, i: j }) }
    if (hp[0][i] <= 0) { i = chosen(mine, hp[0], theirs[j], hp[1][j]); if (i < 0) return end(false); ev.push({ k: 'enter', mine: true, i }) }
  }
  return end(null)
}
