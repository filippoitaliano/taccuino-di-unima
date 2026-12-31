// The clock of Unova: seasons change every real month, and the hours of light with them.
import { tr } from '../i18n'
export type Daytime = 'morning' | 'day' | 'evening' | 'night'
export const SEASONS = [tr('Spring'), tr('Summer'), tr('Autumn'), tr('Winter')] as const
export const seasonOf = (d: Date) => d.getMonth() % 4
// starting hours of morning, day, evening, night for each season
const HOURS = [[5, 10, 17, 20], [4, 9, 19, 21], [6, 10, 18, 20], [7, 11, 17, 19]]
export function daytimeOf(d: Date, s = seasonOf(d)): Daytime {
  const h = d.getHours(), [a, b, c, e] = HOURS[s]
  return h >= a && h < b ? 'morning' : h >= b && h < c ? 'day' : h >= c && h < e ? 'evening' : 'night'
}
export const DAYTIME_NAMES: Record<Daytime, string> = { morning: tr('Morning'), day: tr('Day'), evening: tr('Evening'), night: tr('Night') }

// The notebook's sky. It is not the cartridge's: it is an atmosphere, the same for everyone at the same place, day and hour.
export type Weather = 'clear' | 'clouds' | 'rain' | 'storm' | 'snow' | 'fog' | 'sand'
export const WEATHER_NAMES: Record<Weather, string> = { clear: tr('Clear'), clouds: tr('Clouds'), rain: tr('Rain'), storm: tr('Thunderstorm'), snow: tr('Snow'), fog: tr('Mist'), sand: tr('Sandstorm@@sky') }
/** How grey the sky turns and how much light is left. */
export const GREY: Record<Weather, number> = { clear: 0, clouds: 0.42, rain: 0.68, storm: 0.88, snow: 0.45, fog: 0.55, sand: 0.3 }
// chances out of 100 for each season, in the order clear, clouds, rain, storm, snow, fog
const SKIES = [[46, 22, 20, 4, 0, 8], [64, 16, 6, 12, 0, 2], [30, 26, 24, 6, 0, 14], [28, 24, 4, 0, 34, 10]], ORDER: Weather[] = ['clear', 'clouds', 'rain', 'storm', 'snow', 'fog']
const DESERTS = new Set(['route-4', 'desert-resort'])
/** `real`: we are really there, on the 3DS. In the desert the sandstorm never stops. */
export function weatherOf(place: string, season: number, d: Date, real = false): Weather {
  if (real && DESERTS.has(place)) return 'sand'
  let h = 2166136261; for (const c of `${place}|${d.getFullYear()}-${d.getMonth()}-${d.getDate()}|${Math.floor(d.getHours() / 3)}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; const r = (h >>> 0) % 100
  if (DESERTS.has(place)) return r < 55 ? 'sand' : 'clear'
  let s = 0; for (let i = 0; i < 6; i++) if (r < (s += SKIES[season][i])) return ORDER[i]
  return 'clear'
}
/** What changes in battle with this weather (fifth generation). */
export const IN_BATTLE: Partial<Record<Weather, string>> = {
  rain: tr('In battle, rain raises Water moves by 50% and halves Fire ones. Thunder never misses.'),
  storm: tr('In battle, rain raises Water moves by 50% and halves Fire ones. Thunder never misses.'),
  snow: tr('In battle, hail hurts anyone who isn’t an Ice type every turn. Blizzard never misses.'),
  sand: tr('In battle, a sandstorm hurts anyone who isn’t Rock, Ground or Steel every turn, and raises Rock types’ Special Defense by 50%.'),
}
