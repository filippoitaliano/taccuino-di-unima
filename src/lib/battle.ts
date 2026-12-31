// Fifth-generation battle maths, simplified: average IVs, no EVs, no items.
import { tr } from '../i18n'
import chart from '../data/gen/chart.json'
import { withTrade, DEX, LEARNS, MOVES, sinceWhen, species, evolvesInto, type Species } from './gamedata'
const T = chart as number[][]
export const effectiveness = (actorRef: number, weaknesses: number[]) => weaknesses.reduce((e, d) => e * T[actorRef][d], 1)
export function statistics(s: Species, level: number, iv = 15) { return s.s.map((b, i) => i === 0 ? Math.floor(((2 * b + iv) * level) / 100) + level + 10 : Math.floor(((2 * b + iv) * level) / 100) + 5) }
export interface Fighter { id: number; level: number; moves: number[]; iv?: number | number[]; /** real stats, if known */ st?: number[] }
const theirOnes = (c: Fighter) => c.st ?? statistics(species(c.id), c.level, typeof c.iv === 'number' ? c.iv : undefined)
const FLOATS = new Set(DEX.filter(d => d.a.length === 1 && d.a[0] === tr('Levitate')).map(d => d.id))
/** Average damage as a percentage of the target's HP. */
export function damage(a: Fighter, b: Fighter, move: number): number {
  const m = MOVES[move]; if (!m || m[2] === 1) return 0
  const A = species(a.id), B = species(b.id), knows = theirOnes(a), sb = theirOnes(b)
  if (m[1] === 4 && FLOATS.has(b.id)) return 0
  let pot = m[3]
  if (m[0] === tr('Fury Swipes') || m[0] === tr('Pin Missile')) pot *= 3
  if (m[0] === tr('Grass Knot') || m[0] === tr('Low Kick')) pot = [20, 40, 60, 80, 100, 120][[100, 250, 500, 1000, 2000].filter(x => B.w >= x).length]
  if (m[0] === tr('Dragon Rage')) return effectiveness(15, B.t) ? (40 / sb[0]) * 100 : 0
  if (!pot) return 0
  const actorRef = m[2] === 2 ? (m[0] === tr('Foul Play') ? sb[1] : knows[1]) : knows[3], weaknesses = m[2] === 2 ? sb[2] : sb[4]
  const base = Math.floor(Math.floor((Math.floor((2 * a.level) / 5 + 2) * pot * actorRef) / weaknesses) / 50) + 2
  const crit = m[0] === tr('Frost Breath') || m[0] === tr('Storm Throw') ? 2 : 1
  return (base * (A.t.includes(m[1]) ? 1.5 : 1) * effectiveness(m[1], B.t) * 0.925 * crit * ((m[4] || 100) / 100) / sb[0]) * 100
}
export function bestMove(a: Fighter, b: Fighter) {
  let best = { move: 0, d: 0 }
  for (const m of a.moves) { const d = damage(a, b, m); if (d > best.d) best = { move: m, d } }
  if (!a.moves.length) { const s = species(a.id); for (const t of s.t) { const iv = statistics(s, a.level, 25), sb = statistics(species(b.id), b.level), d = ((((2 * a.level) / 5 + 2) * 80 * Math.max(iv[1], iv[3])) / Math.min(sb[2], sb[4]) / 50 + 2) * 1.4 * effectiveness(t, species(b.id).t) / sb[0] * 100; if (d > best.d) best = { move: 0, d } } }
  return best
}
export const hits = (d: number) => (d <= 0 ? Infinity : Math.ceil(100 / d))
const AWKWARD = new Set([tr('Hyper Beam'), tr('Giga Impact'), tr('Explosion'), tr('Self-Destruct'), tr('Solar Beam'), tr('Dream Eater'), tr('Razor Wind'), tr('Memento'), tr('Skull Bash')])
/** The four most useful attacking moves at a given level, favouring a variety of types. */
export function suggestedMoves(id: number, level: number): number[] {
  const s = species(id), L = LEARNS[id]; if (!L) return []
  const ok = [...new Set(L.l.filter(x => x[0] <= level).map(x => x[1]))]
  const score = (m: number) => { const x = MOVES[m]; if (x[2] === 1 || !x[3] || AWKWARD.has(x[0])) return 0; return x[3] * (x[4] || 100) / 100 * (s.t.includes(x[1]) ? 1.5 : 1) * (x[2] === 2 ? s.s[1] : s.s[3]) }
  const perm = ok.filter(m => score(m) > 0).sort((a, b) => score(b) - score(a)), out: number[] = []
  for (const m of perm) if (out.length < 4 && !out.some(o => MOVES[o][1] === MOVES[m][1])) out.push(m)
  for (const m of [...perm, ...ok.reverse()]) if (out.length < 4 && !out.includes(m)) out.push(m)
  return out
}
/** Who is good to have against a team, among what is already within reach. */
export function advise(m: number, level: number, enemies: Fighter[], already: number[] = [], amount = 6) {
  const candidates = DEX.filter(d => !d.l && sinceWhen(d.id) <= m && !already.includes(d.id) && !evolvesInto(d.id).some(e => sinceWhen(e.id) <= m && !withTrade(e)) && !withTrade(d) && ![495, 496, 497, 498, 499, 500, 501, 502, 503].includes(d.id))
  return candidates.map(d => {
    const me = { id: d.id, level, moves: suggestedMoves(d.id, level) }
    let v = 0, wins = 0
    for (const n of enemies) { const a = bestMove(me, n).d, b = bestMove({ ...n, iv: 25 }, me).d; v += Math.min(a, 110) - Math.min(b, 110) * 0.8; if (hits(a) < hits(b) || (hits(a) === hits(b) && d.s[5] > species(n.id).s[5])) wins++ }
    return { id: d.id, score: v / enemies.length, wins }
  }).sort((a, b) => b.wins - a.wins || b.score - a.score).slice(0, amount)
}
/** Catch probability (gen V, without critical captures). */
export function captureScene(rate: number, hp: number, ball: number, state: number) { const a = ((3 - 2 * hp) / 3) * rate * ball * state; return a >= 255 ? 1 : Math.pow(a / 255, 0.75) }
