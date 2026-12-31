import { place } from '../data/places'
import { residents } from '../lib/gamedata'
import { biomeOf } from '../lib/biome'
const WATER = (z: string) => /^surf|rod|bridge/.test(z), GROUND = (z: string) => !/surf|rod|bridge/.test(z)
/** Who may pop up here: on land or in the water, depending on the place. */
export function whoAppears(loc: string, m: number, season: number) {
  const sea = biomeOf(place(loc)) === 'sea', a = residents(loc, m, season, sea ? WATER : GROUND); return a.length ? a : residents(loc, m, season)
}
