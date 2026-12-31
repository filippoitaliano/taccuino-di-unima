// What is best to do against whoever is in front of you. Used by the live tab and by the live scene.
import { place } from '../data/places'
import { CHALLENGES, teamOf, type Challenge } from '../data/challenges'
import { smallBalls, type Throwing } from './bag'
import { residents, species, SINGLES } from './gamedata'
import type { OnField } from './live'
import { bestMove, suggestedMoves } from './battle'
import type { Creature, SaveData } from './gen5'

/** If that Pokémon lives right there, it may be wild. */
/** With `level` the level counts too: whoever is out of scale for that place travels with a trainer. */
export const lives = (id: number, loc: string | null, season: number, m: number, level?: number) => !!loc && (residents(loc, 30, season).some(x => x.id === id && (level === undefined || (level >= x.a && level <= x.b))) || SINGLES.some(u => u[0] === id && u[1] === loc && u[2] <= m))
export interface Hit { c: Creature; move: number; hits: number }
/** The moves that knock it out soonest, one per partner. */
export function bestHits(n: OnField, team: Creature[], amount = 3): Hit[] {
  const him = { id: n.id, level: n.level, moves: suggestedMoves(n.id, n.level) }, stays = n.hpMax ? (n.hp / n.hpMax) * 100 : 0
  return team.filter(c => c.hp > 0 && !c.egg && c.moves.length).map(c => { const b = bestMove({ id: c.id, level: c.level, moves: c.moves }, him); return { c, move: b.move, d: b.d, hits: b.d > 0 ? Math.max(1, Math.ceil(stays / b.d)) : Infinity } }).filter(x => x.hits < Infinity).sort((a, b) => a.hits - b.hits || b.d - a.d).slice(0, amount)
}
/** The Balls in the bag, from the best suited to whoever is in front of you. */
export function ballPer(n: OnField, p: SaveData, loc: string, daytime: string): { caughtIt: boolean; v: Throwing[]; quick?: Throwing } {
  const caughtIt = p.caught.includes(n.id), l = smallBalls(p.bag, n, { caughtIt, dark: daytime === 'night' || place(loc).k === 'cave' }); return { caughtIt, v: l.filter(x => !x.first).slice(0, 3), quick: l.find(x => x.first) }
}
/** Recognises gym leaders and rivals from whom they send out. Only once they are already in front of you: nothing is given away. */
export function whoChallenges(n: { id: number; level: number }, loc: string | null, m: number, starter: string): Challenge | null {
  return CHALLENGES.find(x => x.place === loc && x.m <= m + 1 && (!x.starter || x.starter === starter) && teamOf(x.id).some(([id, level]) => id === n.id && level === n.level)) ?? null
}
/** The nickname you gave it, or the species name. */
export const nicknameOf = (c: { name: string; id: number }) => c.name || species(c.id).n
