// From the game's map numbers to the notebook's places, and from the state of the game to the stop reached.
import { STOPS, badgesAt } from '../data/stops'
import type { SaveData } from './gen5'

/** First map of each group: the ones that follow (houses, floors, exits) belong to the same place. `null` = no place in the notebook. */
const STARTS: [number, string | null][] = [
  [1, null], [6, 'striaton-city'], [16, 'nacrene-city'], [28, 'castelia-city'], [62, 'nimbasa-city'], [96, 'driftveil-city'], [107, 'mistralton-city'], [113, 'icirrus-city'], [120, 'opelucid-city'], [136, 'pokemon-league'], [147, null],
  [152, 'dreamyard'], [154, 'pinwheel-forest'], [157, 'desert-resort'], [160, 'relic-castle'], [191, 'cold-storage'], [194, 'chargestone-cave'], [198, 'twist-mountain'], [205, 'dragonspiral-tower'], [214, 'victory-road'], [230, 'giant-chasm'], [235, 'liberty-garden'],
  [238, 'p2-laboratory'], [240, 'undella-bay'], [241, 'abyssal-ruins'], [249, 'skyarrow-bridge'], [253, 'driftveil-drawbridge'], [254, 'tubeline-bridge'], [255, 'village-bridge'], [263, 'marvelous-bridge'], [264, 'ns-castle'], [279, 'entralink'],
  [289, 'nimbasa-city'], [290, 'driftveil-city'], [291, 'mistralton-city'], [292, 'icirrus-city'], [293, 'opelucid-city'], [294, null], [295, 'white-forest'], [296, 'cold-storage'], [297, 'chargestone-cave'], [298, 'twist-mountain'], [299, 'dragonspiral-tower'], [300, 'giant-chasm'],
  [301, 'driftveil-drawbridge'], [302, 'tubeline-bridge'], [303, 'marvelous-bridge'], [304, 'route-5'], [305, 'route-6'], [306, 'route-7'], [307, 'route-8'], [308, 'route-9'], [309, 'route-11'], [310, 'route-12'], [311, 'route-13'], [312, 'route-14'], [313, 'route-15'], [314, 'route-16'],
  [315, 'lacunosa-town'], [316, 'undella-town'], [317, 'route-1'], [319, 'route-2'], [321, 'route-3'], [324, 'wellspring-cave'], [326, 'route-4'], [329, 'route-5'], [331, 'route-6'], [333, 'mistralton-cave'], [337, 'route-7'], [338, 'celestial-tower'], [345, 'route-8'], [346, 'moor-of-icirrus'],
  [348, 'route-9'], [352, 'challengers-cave'], [355, 'route-10'], [365, 'route-11'], [368, 'route-12'], [370, 'route-13'], [374, 'route-14'], [376, 'abundant-shrine'], [378, 'route-15'], [383, 'route-16'], [385, 'lostlorn-forest'], [387, 'route-18'], [389, 'nuvema-town'], [397, 'accumula-town'],
  [406, 'lacunosa-town'], [412, 'undella-town'], [418, 'anville-town'], [423, 'route-17'], [424, 'white-forest'],
]
const MAXIMUM = 428
export function placeOfMap(map: number): string | null { if (!(map > 0 && map < MAXIMUM)) return null; let r: string | null = null; for (const [n, l] of STARTS) { if (n > map) break; r = l } return r }

/** Having arrived here means having reached at least that stop. */
const ARRIVALS: Record<string, number> = { 'accumula-town': 1, 'striaton-city': 2, 'nacrene-city': 6, 'skyarrow-bridge': 8, 'castelia-city': 9, 'nimbasa-city': 11, 'driftveil-city': 14, 'mistralton-city': 16, 'icirrus-city': 19, 'opelucid-city': 23, 'pokemon-league': 25, 'ns-castle': 26, 'undella-town': 28, 'lacunosa-town': 28 }
const BADGES = STOPS.map((f, i) => (f.badge ? i : -1)).filter(i => i > 0), CLEANUP = 27
export const howManyBadges = (bit: number) => { let n = 0; for (let b = bit & 255; b; b &= b - 1) n++; return n }
/** The furthest stop the game proves for certain. Stops that leave no trace (an errand, a bell) are to be marked by hand, or are passed with the next one. */
export function stopOf(p: Pick<SaveData, 'badges' | 'map' | 'finished'>): number {
  const n = howManyBadges(p.badges), l = placeOfMap(p.map), a = l ? ARRIVALS[l] ?? 0 : 0; let m = n ? BADGES[n - 1] : 0
  if (p.finished) m = Math.max(m, CLEANUP)
  if (a > m && badgesAt(a) <= n && (a <= CLEANUP || p.finished)) m = a // the arrival counts only if it agrees with the badges
  return m
}
