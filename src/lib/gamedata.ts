import { tr } from '../i18n'
import dexJ from '../data/gen/dex.json'
import movesJson from '../data/gen/moves.json'
import learnJ from '../data/gen/learn.json'
import encJ from '../data/gen/encounters.json'
import tmJ from '../data/gen/tm.json'
import { PLACES, place } from '../data/places'
import { STOPS, LAST_STOP } from '../data/stops'

export interface Species { id: number; n: string; t: number[]; s: number[]; a: string[]; h: string | null; u: number | null; c: number; f: number | null; /** how it evolves, in words */ e: string | null; /** the same, to be computed: [text, ...arguments] */ ev: Step[] | null; g: number; /** growth curve */ cr: number; /** effort values it gives to whoever defeats it: [stat, how many] */ y: [number, number][]; /** egg groups */ gu: number[]; /** category, as in the Pokédex */ gn?: string; ht: number; w: number; l: number }
export type Step = [string, ...(string | number)[]]
export type Move = [string, number, number, number, number, number] // name, type, class (1 status, 2 physical, 3 special), power, accuracy, PP
export const TYPE_NAMES = [tr('Normal'), tr('Fighting'), tr('Flying'), tr('Poison'), tr('Ground'), tr('Rock'), tr('Bug'), tr('Ghost'), tr('Steel'), tr('Fire'), tr('Water'), tr('Grass'), tr('Electric'), tr('Psychic'), tr('Ice'), tr('Dragon'), tr('Dark')]
export const STAT = [tr('HP'), tr('Attack'), tr('Defense'), tr('Sp. Atk'), tr('Sp. Def'), tr('Speed')]
const words = (l: Step[]) => l.map(([x, ...a]) => tr(x, ...a.map(y => (typeof y === 'string' ? tr(y) : y)))).join(', ')
export const DEX: Species[] = (dexJ as unknown as (Omit<Species, 'e' | 'ev'> & { e: Step[] | null })[]).map(d => ({ ...d, a: d.a.map(x => tr(x)), h: d.h && tr(d.h), gn: d.gn && tr(d.gn), e: d.e && words(d.e), ev: d.e }))
/** The level at which a species is born by evolution, if it is a matter of level. */
export const evoLevel = (d: Species) => { const p = d.ev?.find(x => x[0].startsWith('level {0}')); return p ? +p[1] : null }
export const withTrade = (d: Species) => !!d.ev?.some(x => x[0] === 'trade')
const withStone = (d: Species) => !!d.ev?.[0][0].endsWith(' Stone')
export const MOVES = Object.fromEntries(Object.entries(movesJson as unknown as Record<string, Move>).map(([k, [n, ...x]]) => [k, [tr(n), ...x]])) as Record<string, Move>
export const LEARNS = learnJ as unknown as Record<string, { l: [number, number][]; t: number[] }>
export const TM = tmJ as Record<string, number>
const tmOf = new Map(Object.entries(TM).map(([n, m]) => [m, +n]))
export const tmName = (m: number) => { const n = tmOf.get(m); return n ? (n > 100 ? tr('HM0{0}', n - 100) : tr('TM{0}', String(n).padStart(2, '0'))) : null }
const perId = new Map(DEX.map(d => [d.id, d]))
export const species = (id: number) => perId.get(id)!
export const UNOVA_DEX = DEX.filter(d => d.u !== null).sort((a, b) => a.u! - b.u!)
export const evolvesInto = (id: number) => DEX.filter(d => d.f === id)
export function family(id: number) { let r = species(id); while (r.f) r = species(r.f); const out: Species[][] = [[r]]; for (;;) { const s = out[out.length - 1].flatMap(x => evolvesInto(x.id)); if (!s.length) return out; out.push(s) } }

// ── encounters ────────────────────────────────────────────────────────
export const METHODS: Record<string, string> = {
  walk: tr('Walking'), 'dark-grass': tr('Dark grass'), 'grass-spots': tr('Rustling grass'), 'cave-spots': tr('Dust in the cave'), 'bridge-spots': tr('Shadows on the bridge'),
  surf: tr('Surf'), 'surf-spots': tr('Rippling water'), 'super-rod': tr('Super Rod'), 'super-rod-spots': tr('Super Rod, rippling water'),
}
const ZONES: Record<string, string> = { outside: tr('Outside'), inside: tr('Inside'), entrance: tr('Entrance'), forest: tr('Crater forest'), 'forest-cave': tr('Inner cave'), '1f': tr('Ground floor'), '2f': tr('First floor'), '3f': tr('Second floor'), '4f': tr('Third floor'), '5f': tr('Fourth floor'), b1f: tr('First basement'), b2f: tr('Second basement'), 'b1f-3f': tr('All levels'), a: tr('Upper floor'), b: tr('Second level'), c: tr('Third level'), d: tr('Deep chambers'), '4f-middle-room': tr('Trial Chamber, antechamber'), 'victory-road-gate': tr('In front of the gate'), '1f-unknown-room': tr('Inner pond'), 'trial-chamber': tr('Trial Chamber'), 'guidance-chamber': tr('Guidance Chamber') }
const HOUSE: Record<string, string> = { 'trial-chamber': 'victory-road', 'guidance-chamber': 'mistralton-cave' }
export interface RowOf { p: number; a: number; b: number; r: number[] }
export interface Zone { loc: string; zone: string; met: string; m: number; rowsOf: RowOf[] }
export const ENCOUNTER_ZONES: Zone[] = (() => {
  const out = new Map<string, Zone>()
  for (const e of encJ as unknown as { loc: string; area: string; m: string; l: [number, number, number, number | number[]][] }[]) {
    const loc = HOUSE[e.loc] ?? e.loc, zone = HOUSE[e.loc] ? ZONES[e.loc] : e.area.startsWith('unknown') ? tr('Inside') : ZONES[e.area] ?? ''
    const rowsOf = e.l.map(([p, a, b, r]) => ({ p, a, b, r: Array.isArray(r) ? r : [r, r, r, r] })).sort((x, y) => Math.max(...y.r) - Math.max(...x.r))
    // An area too strong for the team at that moment (or one that needs Surf or the Super Rod) opens later on.
    let m = place(loc).m
    if (e.m.startsWith('surf')) m = Math.max(m, 19)
    if (e.m.startsWith('super-rod')) m = Math.max(m, 27)
    const minimum = Math.min(...rowsOf.map(r => r.a)), ready = STOPS.findIndex(f => f.level >= minimum - 9)
    if (!e.m.includes('spots')) m = Math.max(m, ready < 0 ? LAST_STOP : ready)
    if (loc === 'relic-castle') m = Math.max(m, { b: 21, c: 27, d: 27 }[e.area] ?? 0) // on the first visit the sand blocks the way down
    const signature = loc + '|' + e.m + '|' + (zone === tr('Inside') ? tr('Inside') : zone + JSON.stringify(rowsOf))
    if (!out.has(signature)) out.set(signature, { loc, zone, met: e.m, m, rowsOf })
  }
  return [...out.values()]
})()
/** Gifts, trades and one-off encounters in White: [species, place, stop, level, how]. */
export const SINGLES: [number, string, number, number, string][] = [
  [495, 'nuvema-town', 0, 5, tr('Starter')], [498, 'nuvema-town', 0, 5, tr('Starter')], [501, 'nuvema-town', 0, 5, tr('Starter')],
  [511, 'dreamyard', 2, 10, tr('Gift, if your first partner is Tepig')], [513, 'dreamyard', 2, 10, tr('Gift, if your first partner is Oshawott')], [515, 'dreamyard', 2, 10, tr('Gift, if your first partner is Snivy')],
  [546, 'nacrene-city', 6, 15, tr('Trade with a Petilil')], [564, 'relic-castle', 10, 25, tr('From the Cover Fossil, at the Nacrene museum')], [566, 'relic-castle', 10, 25, tr('From the Plume Fossil, at the Nacrene museum')],
  [587, 'route-7', 16, 30, tr('Trade with a Boldore')], [550, 'driftveil-city', 14, 25, tr('Trade with a Minccino')], [636, 'route-18', 19, 1, tr('Egg as a gift')],
  [638, 'mistralton-cave', 19, 42, tr('One of a kind, Guidance Chamber')], [640, 'rumination-field', 19, 42, tr('One of a kind, after Cobalion')], [639, 'victory-road', 24, 42, tr('One of a kind, after Cobalion')],
  [644, 'ns-castle', 26, 50, tr('One of a kind, during the story')], [642, 'route-7', 27, 40, tr('Roaming, after the storm')], [637, 'relic-castle', 27, 70, tr('One of a kind, deepest chamber')],
  [518, 'dreamyard', 27, 50, tr('On Fridays, in the basement')], [555, 'desert-resort', 27, 35, tr('Statues, with a RageCandyBar')], [645, 'abundant-shrine', 27, 70, tr('With Tornadus and Thundurus in the party')],
  [129, 'marvelous-bridge', 27, 5, tr('Bought for 500 Pokémon Dollars')], [479, 'route-15', 27, 60, tr('Trade with a Ditto')], [446, 'undella-town', 27, 60, tr('Trade with a Cinccino')], [646, 'giant-chasm', 28, 75, tr('One of a kind, inner cave')],
  ...[138, 140, 142, 345, 347, 408, 410].map(p => [p, 'twist-mountain', 27, 25, tr('From one of the miner’s fossils')] as [number, string, number, number, string]),
]
/** Which of them are met in the wild. */
const LONERS = new Set([638, 640, 639, 644, 642, 637, 518, 555, 645, 646])
const EVENTS: Record<number, string> = { 494: tr('Event: needed the Liberty Pass'), 570: tr('Event: needed a special Celebi'), 571: tr('Event: needed a special legendary beast'), 647: tr('Distribution event'), 648: tr('Distribution event'), 649: tr('Distribution event') }
const BLACK = new Set([574, 575, 576, 629, 630, 641, 643])
export const elsewhere = (id: number) => EVENTS[id] ?? (BLACK.has(id) ? tr('Exclusive to Pokémon Black: you need a trade') : null)

const first = new Map<number, number>()
for (const z of ENCOUNTER_ZONES) for (const r of z.rowsOf) first.set(r.p, Math.min(first.get(r.p) ?? 99, z.m))
for (const [p, , m] of SINGLES) first.set(p, Math.min(first.get(p) ?? 99, m))
/** First stop at which a species can be had (directly or by evolving). 99 = not in White. */
const memo = new Map<number, number>()
export function sinceWhen(id: number): number {
  if (memo.has(id)) return memo.get(id)!
  const s = species(id); let m = first.get(id) ?? 99
  if (s.f && !elsewhere(id)) {
    const level = evoLevel(s), base = Math.max(sinceWhen(s.f), withStone(s) ? 5 : 0) // the first stones turn up in Wellspring Cave
    if (base < 99) { const f = level ? STOPS.findIndex(x => x.level >= level - 1) : base; m = Math.min(m, Math.max(base, f < 0 ? LAST_STOP : f)) }
  }
  memo.set(id, m); return m
}
export const whereYou = (id: number, m: number) => ({
  zones: ENCOUNTER_ZONES.filter(z => z.m <= m && z.rowsOf.some(r => r.p === id)),
  singles: SINGLES.filter(u => u[0] === id && u[2] <= m),
  coveredOnes: ENCOUNTER_ZONES.filter(z => z.m > m && z.rowsOf.some(r => r.p === id)).length + SINGLES.filter(u => u[0] === id && u[2] > m).length,
})
/** Species met in the wild within a stop (no gifts, trades or evolution only). */
export const catchable = (m: number) => { const s = new Set<number>(); for (const z of ENCOUNTER_ZONES) if (z.m <= m) for (const r of z.rowsOf) s.add(r.p); for (const u of SINGLES) if (u[2] <= m && LONERS.has(u[0])) s.add(u[0]); return DEX.filter(d => s.has(d.id)) }
/** A species stays covered until it can be obtained; those outside White are revealed once the story is over. */
export const visible = (id: number, m: number) => { const q = sinceWhen(id); return q === 99 ? m >= 27 : q <= m }
export const openPlaces = (m: number) => PLACES.filter(l => l.m <= m)
/** Who lives in a place, from the most common to the rarest, counting only the areas already open. */
export interface Resident { id: number; weight: number; a: number; b: number; met: string }
export function residents(loc: string, m: number, season: number, methods?: (met: string) => boolean): Resident[] {
  const out = new Map<number, Resident>()
  for (const z of ENCOUNTER_ZONES) if (z.loc === loc && z.m <= m && (!methods || methods(z.met))) for (const r of z.rowsOf) {
    const p = r.r[season] * (z.met.includes('spots') ? 0.25 : z.met === 'super-rod' ? 0.4 : 1); if (!p) continue
    const x = out.get(r.p); if (x) { x.weight += p; x.a = Math.min(x.a, r.a); x.b = Math.max(x.b, r.b) } else out.set(r.p, { id: r.p, weight: p, a: r.a, b: r.b, met: z.met })
  }
  return [...out.values()].sort((a, b) => b.weight - a.weight)
}
