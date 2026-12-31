// Which building the player is in. The 3DS sends the map number: the first of each town is the outdoors, the others are interiors.
// For some interiors it is known what they are (public community tables); the others are learned by playing: where the team gets its strength back is the Pokémon Center.
import { tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { stored } from './stored'

export const SPOTS = ['center', 'gym', 'museum', 'metro', 'musical', 'lab', 'school', 'shop', 'office', 'house'] as const
export type Spot = (typeof SPOTS)[number]
export const SPOT_NAMES: Record<Spot, string> = { center: tr('Pokémon Center'), gym: tr('Gym'), museum: tr('Museum'), metro: tr('Subway station'), musical: tr('Musical Theater'), lab: tr('Laboratory'), school: tr('Trainers’ School'), shop: tr('Shop'), office: tr('Office building'), house: tr('House') }

/** Last map of each town; the first one, the outdoor one, is the key. */
const CITY: [number, number, string][] = [[6, 15, 'striaton-city'], [16, 27, 'nacrene-city'], [28, 61, 'castelia-city'], [62, 95, 'nimbasa-city'], [96, 106, 'driftveil-city'], [107, 112, 'mistralton-city'], [113, 119, 'icirrus-city'], [120, 135, 'opelucid-city'], [389, 396, 'nuvema-town'], [397, 405, 'accumula-town'], [406, 411, 'lacunosa-town'], [412, 417, 'undella-town'], [418, 421, 'anville-town']]
/** The interiors known for certain. `null`: gates and passages, where one stops only for a moment. */
const KNOWN = new Map<number, Spot | null>([
  ...[7, 19, 29, 63, 97, 108, 114, 121].map(n => [n, 'gym'] as const), [18, 'museum'], ...[66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76].map(n => [n, 'metro'] as const), [77, 'musical'], [78, 'musical'], [391, 'lab'],
  ...[27, 51, 52, 90, 91, 92, 131, 132, 133].map(n => [n, null] as const),
])
/** Here several maps are streets and piers: until it is known what they are, the player is asked. */
const BIG_ONES = new Set(['castelia-city', 'nimbasa-city']), WITHOUT_CENTER = new Set(['nuvema-town', 'anville-town'])

/** `outside` is learned too: a map that looked like an interior and was a street. */
export type Learned = Record<number, Spot | 'outside'>
export const useBuildings = create<{ learned: Learned }>()(persist((): { learned: Learned } => ({ learned: {} }), { name: 'taccuino-di-unima-edifici', version: 1, storage: stored() }))

export interface Where { map: number; loc: string; /** null: it is an interior, but not known which one yet */ type: Spot | null; /** the table says so, there is nothing to correct */ certain: boolean; /** it could also be a street */ doubt: boolean }
export function whereIs(map: number, learned: Learned): Where | null {
  const c = CITY.find(([a, b]) => map > a && map <= b), isKnown = KNOWN.get(map), base = { map, certain: false, doubt: false }
  if (map === 350 || map === 351) return { ...base, loc: 'route-9', type: 'shop', certain: true }
  if (!c || isKnown === null) return null
  const loc = c[2]; if (isKnown) return { ...base, loc, type: isKnown, certain: true }
  const x = Object.hasOwn(learned, map) ? learned[map] : undefined; if (x === 'outside') return null
  return x ? { ...base, loc, type: x } : { ...base, loc, type: null, doubt: BIG_ONES.has(loc) }
}
export const learns = (map: number, type: Spot | 'outside') => useBuildings.setState(s => ({ learned: { ...s.learned, [map]: type } }))
export const forgetOne = (map: number) => useBuildings.setState(s => { const { [map]: _, ...otherOnes } = s.learned; void _; return { learned: otherOnes } })
/** Only one town has a school, and gym aside it is the only indoor place there where someone challenges you: if there is a battle inside, we are in class. */
export const SCHOOL = 'striaton-city'
export function fromBattle(map: number, learned: Learned): Spot | null { const d = whereIs(map, learned); return d && d.loc === SCHOOL && !d.certain && d.type !== 'school' ? 'school' : null }
/** The team has just been restored in here: which place is it? null if nothing can be gathered from that. */
export function fromHeal(map: number, learned: Learned): Spot | null {
  const d = whereIs(map, learned); if (!d || d.type) return null
  if (d.loc === 'nuvema-town') return 'house' // at home, Mom takes care of it
  if (WITHOUT_CENTER.has(d.loc)) return null
  const [a, b] = CITY.find(c => c[2] === d.loc)!; for (const [k, v] of Object.entries(learned)) if (v === 'center' && +k > a && +k <= b) return null // there is one Center per town
  return 'center'
}
