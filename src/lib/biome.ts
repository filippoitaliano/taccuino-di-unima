// What landscape a place has, seen at eye level.
import type { Place } from '../data/places'

export type Biome = 'meadow' | 'forest' | 'cave' | 'crystals' | 'desert' | 'sea' | 'city' | 'tower' | 'ruin' | 'gym' | 'highrise'
const BY_PLACE: Record<string, Biome> = { 'desert-resort': 'desert', 'route-4': 'desert', 'relic-castle': 'ruin', 'chargestone-cave': 'crystals', 'celestial-tower': 'tower', 'dragonspiral-tower': 'tower', 'cold-storage': 'city', 'dreamyard': 'city', 'ns-castle': 'highrise', 'pokemon-league': 'highrise', 'abyssal-ruins': 'sea', 'entralink': 'forest', 'rumination-field': 'forest' }
export const biomeOf = (l: Place): Biome => BY_PLACE[l.id] ?? ({ city: 'city', route: 'meadow', cave: 'cave', forest: 'forest', building: 'city', bridge: 'sea', water: 'sea', ruin: 'meadow' } as const)[l.k]
