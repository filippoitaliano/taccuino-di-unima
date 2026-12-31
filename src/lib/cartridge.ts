// Everything the notebook knows about the real cartridge: partners, Boxes, Day Care, album. It fills up from the live feed or from a .sav file and stays on the device.
import { date, tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stored } from './stored'
import areas from '../data/gen/areas.json'
import { PLACES } from '../data/places'
import { MOVES, evolvesInto, evoLevel, species, LEARNS } from './gamedata'
import { pennant, counter, expFor, readBoxes, readStart, readDayCare, NATURES, type Creature, type Depot, type InBox, type SaveData, type DayCare } from './gen5'
import { hits, bestMove, type Fighter } from './battle'
import type { SlowData } from './live'

export interface Cartridge { tid: number; name: string; hours: number; minutes: number; money: number; badges: number; team: Creature[]; album: number[][]; events: string; box: Depot | null; dayCare: DayCare | null; beginning: string | null; when: number }
const toText = (d: Uint8Array) => { let s = ''; for (const b of d) s += String.fromCharCode(b); return btoa(s) }, fromText = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
export const useCartridge = create<{ c: Cartridge | null }>()(persist(() => ({ c: null as Cartridge | null }), { name: 'taccuino-di-unima-cartuccia', version: 1, storage: stored() }))
/** Merges what has just arrived with what was already known about the same game. */
export function remember(p: SaveData, l: SlowData, when = Date.now()): Cartridge {
  const v = useCartridge.getState().c, mine = v && v.tid === p.tid && v.name === p.name ? v : null
  return { tid: p.tid, name: p.name, hours: p.hours, minutes: p.minutes, money: p.money, badges: p.badges, team: p.whole || !mine ? p.team : mine.team, album: p.album, events: toText(p.events), box: l.box ?? mine?.box ?? null, dayCare: l.dayCare ?? mine?.dayCare ?? null, beginning: l.beginning ?? mine?.beginning ?? null, when }
}
export const fromFile = (d: Uint8Array): SlowData => ({ box: readBoxes(d), dayCare: readDayCare(d), beginning: readStart(d) })
export function keep(p: SaveData, l: SlowData) { try { useCartridge.setState({ c: remember(p, l) }) } catch { /* browser storage full: it still shows, but it will not last */ } }

// ── identity card ──
const SPOTS = areas as Record<string, string>
export const spotName = (n: number) => (SPOTS[n] ? tr(SPOTS[n]) : null)
/** Where and when you met, in words. */
export function encounter(c: Creature): string {
  const { place, level, dateOf } = c.encounter, q = dateOf ? date(new Date(dateOf + 'T12:00'), { day: 'numeric', month: 'long', year: 'numeric' }) : null
  if (place >= 60000 || place === 0) return q ? tr('With you since {0}.', q) : tr('Nobody knows where you two met.')
  if (place >= 30001 && place <= 30002) return tr('Arrived in a trade{0}.', q ? ', ' + q : '')
  const p = spotName(place), where = p ? (/^Route /.test(SPOTS[place]) ? tr('on {0}', p) : tr('at {0}@@met', p)) : null
  return `${place >= 30000 ? tr('Comes from far away: {0}', p ?? tr('who knows where')) : where ? tr('You met {0}', where) : tr('You met on the road')}${level > 1 ? tr(', at level {0}', level) : ''}${q ? `, il ${q}` : ''}.`
}
/** Experience within the current level: how much it has earned and how much is missing. */
export function growth(c: { id: number; level: number; exp: number }) { if (c.level >= 100) return { made: 1, missing: 0 }; const a = expFor(c.id, c.level), b = expFor(c.id, c.level + 1); return { made: Math.min(1, Math.max(0, (c.exp - a) / (b - a))), missing: Math.max(0, b - c.exp) } }
/** The next move it learns by itself and the next evolution by level. */
export function upcoming(c: { id: number; level: number; moves: number[] }) {
  const m = LEARNS[c.id]?.l.filter(x => x[0] > c.level && !c.moves.includes(x[1])).sort((a, b) => a[0] - b[0])[0], e = evolvesInto(c.id).map(d => ({ d, l: evoLevel(d) })).find(x => x.l)
  return { move: m && MOVES[m[1]] ? { level: m[0], id: m[1] } : null, evolve: e ? { id: e.d.id, level: e.l! } : null }
}
const CHARACTERISTIC = [tr('Loves to eat'), tr('Proud of its power'), tr('Sturdy body'), tr('Highly curious'), tr('Strong willed'), tr('Likes to run')]
/** Its most obvious talent, worked out from the hidden values. The words are ours. */
export const knack = (c: { iv: number[] }) => CHARACTERISTIC[c.iv.indexOf(Math.max(...c.iv))]
export function verdict(iv: number[]) { const t = iv.reduce((a, x) => a + x, 0), top = iv.filter(x => x === 31).length; return { t, score: t >= 151 ? tr('Extraordinary') : t >= 121 ? tr('Excellent') : t >= 91 ? tr('Above average') : tr('Average'), stars: t >= 151 ? 4 : t >= 121 ? 3 : t >= 91 ? 2 : 1, top } }
export const natureOf = (n: number) => { const [name, up, down] = NATURES[n] ?? NATURES[0]; return { name, up: up === down ? null : up, down: up === down ? null : down } }
export function bondWith(a: number) { return a >= 255 ? tr('Couldn’t love you more') : a >= 220 ? tr('Adores you') : a >= 150 ? tr('Trusts you') : a >= 100 ? tr('Is happy with you') : a >= 50 ? tr('Is getting used to you') : tr('Still wary') }

// ── who to bring ──
export interface Mine { c: Creature | InBox; where: string | null }
/** All the Pokémon you have: the team first, then the Boxes. */
export function everyone(k: Cartridge): Mine[] { return [...k.team.filter(c => !c.egg).map(c => ({ c, where: null })), ...(k.box?.inside ?? []).filter(c => !c.egg).map(c => ({ c, where: k.box!.names[c.box] }))] }
export interface Choice { x: Mine; wins: number; score: number; versus: { id: number; move: number; hits: number } | null }
/** The best six among those you really have, for a challenge. Uses the real stats. */
export function whoToBring(k: Cartridge, enemies: Fighter[], amount = 6): Choice[] {
  const v = everyone(k).filter(x => x.c.moves.length).map(x => {
    const me: Fighter = { id: x.c.id, level: x.c.level, moves: x.c.moves, st: x.c.st }; let score = 0, wins = 0, top: Choice['versus'] = null, q = 0
    for (const n of enemies) { const a = bestMove(me, n), b = bestMove({ ...n, iv: 25 }, me).d; score += Math.min(a.d, 110) - Math.min(b, 110) * 0.8; if (hits(a.d) < hits(b) || (hits(a.d) === hits(b) && x.c.st[5] > species(n.id).s[5])) wins++; if (a.d > q) { q = a.d; top = { id: n.id, move: a.move, hits: hits(a.d) } } }
    return { x, wins, score: score / enemies.length, versus: top }
  }).sort((a, b) => b.wins - a.wins || b.score - a.score)
  const out: Choice[] = []; for (const s of v) if (out.length < amount && !out.some(o => o.x.c.id === s.x.c.id)) out.push(s); return out
}
/** Species you have more than one of: good for trades and eggs. */
export function duplicates(k: Cartridge) { const n = new Map<number, number>(); for (const { c } of everyone(k)) n.set(c.id, (n.get(c.id) ?? 0) + 1); return [...n].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]) }

// ── what has already happened ──
/** Flags and counters of the game whose meaning is known, tied to the notebook's notes. */
const TESTS: { k: string; yes: (e: Uint8Array) => boolean }[] = [
  { k: 'nacrene-city:0', yes: e => pennant(e, 148) }, { k: 'relic-castle:0', yes: e => pennant(e, 145) }, { k: 'dreamyard:0', yes: e => counter(e, 131) === 2 }, { k: 'route-18:egg', yes: e => pennant(e, 315) },
  { k: 'relic-castle:3', yes: e => pennant(e, 348) }, { k: 'rumination-field:0', yes: e => pennant(e, 168) }, { k: 'liberty-garden:0', yes: e => counter(e, 145) === 4 },
]
/** Notes of the notebook that the cartridge reports as done. */
export function alreadyDone(events: Uint8Array): string[] { return TESTS.filter(p => p.yes(events)).map(p => p.k).flatMap(k => { const [l, i] = k.split(':'), q = PLACES.find(x => x.id === l)!; if (i === 'egg') { const j = q.p.findIndex(n => /\b(uovo|egg)\b/i.test(n[2])); return j < 0 ? [] : [l + ':' + j] } return q.p[+i] ? [k] : [] }) }
export interface Single { name: string; id?: number; m: number; loc: string; yes: boolean }
/** Encounters and trades that happen only once. */
export function once(k: Cartridge): Single[] {
  const e = fromText(k.events), b = (n: number) => pennant(e, n)
  return [
    { name: tr('Trade for a Cottonee'), id: 546, m: 6, loc: 'nacrene-city', yes: b(148) }, { name: tr('A fossil from Relic Castle'), m: 10, loc: 'relic-castle', yes: b(145) }, { name: tr('Trade for a Basculin'), id: 550, m: 14, loc: 'driftveil-city', yes: b(280) }, { name: tr('Trade for an Emolga'), id: 587, m: 18, loc: 'route-7', yes: b(347) },
    { name: tr('The Larvesta egg'), id: 636, m: 19, loc: 'route-18', yes: b(315) }, { name: tr('Cobalion'), id: 638, m: 19, loc: 'mistralton-cave', yes: b(166) }, { name: tr('Virizion'), id: 640, m: 19, loc: 'rumination-field', yes: b(168) }, { name: tr('Terrakion'), id: 639, m: 25, loc: 'victory-road', yes: b(167) }, { name: tr('Zekrom'), id: 644, m: 27, loc: 'ns-castle', yes: b(307) },
    { name: tr('Volcarona'), id: 637, m: 27, loc: 'relic-castle', yes: b(348) }, { name: tr('Landorus'), id: 645, m: 27, loc: 'abundant-shrine', yes: b(313) }, { name: tr('The Magikarp on the bridge'), id: 129, m: 27, loc: 'marvelous-bridge', yes: b(339) }, { name: tr('Trade for a Rotom'), id: 479, m: 27, loc: 'route-15', yes: b(360) }, { name: tr('Kyurem'), id: 646, m: 28, loc: 'giant-chasm', yes: b(338) },
  ]
}
