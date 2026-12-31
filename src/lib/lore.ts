// The notebook's lore: constellations, search, cross-references and places to train.
import { tr } from '../i18n'
import { CATEGORIES, ENTRIES, type Category, type Entry } from '../data/encyclopedia'
import { ABILITY_TEXTS } from '../data/abilities'
import { PLACES } from '../data/places'
import { DEX, MOVES, UNOVA_DEX, ENCOUNTER_ZONES, species, visible } from './gamedata'
import { ITEMS } from './bag'

type P = [number, number]
/** Each figure: the strokes the stars sit on, and the engraving that lights up when they have all been read. Square 0-100. */
export const FIGURES: Record<Category, { strokes: P[][]; drawing: string }> = {
  rules: { strokes: [[[50, 6], [50, 16], [75, 27], [86, 52], [75, 77], [50, 88], [25, 77], [14, 52], [25, 27], [50, 16]], [[64, 30], [57, 57], [36, 74], [43, 47], [64, 30]]], drawing: 'M50 10a42 42 0 1 0 .1 0M50 22a30 30 0 1 0 .1 0M50 14v6M50 84v6M12 52h6M82 52h6M66 26L55 55 34 78 45 49zM45 49l10 6M46 6h8M50 2v8' },
  battle: { strokes: [[[16, 10], [50, 46], [70, 68], [84, 84]], [[80, 58], [70, 68], [60, 80]], [[84, 10], [50, 46], [30, 68], [16, 84]], [[20, 58], [30, 68], [40, 80]]], drawing: 'M13 7l10 5 49 52-5 5-52-49zM87 7l-10 5-49 52 5 5 52-49zM83 55L57 83M17 55l26 28M73 71l13 14M27 71L14 85M84 88a4 4 0 1 0 4-6M16 88a4 4 0 1 1-4-6' },
  people: { strokes: [[[7, 90], [10, 34], [26, 44]], [[26, 26], [26, 44], [26, 64], [19, 88]], [[26, 64], [34, 87]], [[26, 44], [39, 58], [52, 48]], [[52, 30], [52, 48], [52, 67], [46, 88]], [[52, 67], [60, 87]], [[52, 48], [66, 60], [78, 54]], [[78, 40], [78, 54], [78, 70], [72, 88]], [[78, 70], [85, 87]]], drawing: 'M7 92l3-62M26 20a6 6 0 1 0 .1 0M20 40l-5 26 5 2M32 40l5 26M20 40h12M19 66h14M52 24a6 6 0 1 0 .1 0M45 45l-4 24M59 45l4 24M45 45h14M44 69h16M78 35a5 5 0 1 0 .1 0M73 51l-3 20M83 51l3 20M73 51h10M72 71h12M2 94h94M88 12a7 7 0 1 0 5 12 9 9 0 0 1-5-12' },
  world: { strokes: [[[4, 66], [28, 66], [72, 66], [96, 66]], [[4, 66], [28, 22], [50, 54], [72, 22], [96, 66]], [[28, 22], [28, 66], [28, 84]], [[72, 22], [72, 66], [72, 84]]], drawing: 'M2 70h96M24 18v68M32 18v68M24 18h8M24 34h8M24 50h8M68 18v68M76 18v68M68 18h8M68 34h8M68 50h8M36 38v28M43 47v19M57 47v19M64 38v28M18 42v24M11 54v12M82 42v24M89 54v12M4 88c8-4 12 4 20 0s12 4 20 0 12 4 20 0 12 4 20 0 8 2 12 0' },
  myths: { strokes: [[[7, 68], [20, 83], [37, 75], [46, 56], [61, 48], [72, 33], [84, 24], [95, 33]], [[84, 24], [77, 9]], [[61, 48], [45, 18], [30, 37], [46, 56]], [[61, 48], [64, 74]]], drawing: 'M4 64c4 18 16 26 30 18 12-6 10-22 24-28 10-4 12-14 20-24l10-6 10 9-4 4-10-2c-6 12-10 26-22 32-12 8-14 22-30 24M77 26l-2-18 8 13M61 48C60 32 54 22 44 14c2 6-2 14-6 18 0 0-6 0-12 6 8 0 14 10 20 18M44 14l2 42M38 32l8 24M62 70l2 14 6-2M58 66l-2 14M87 27l1 1' },
  versions: { strokes: [[[50, 88], [50, 18]], [[16, 56], [50, 18], [84, 44]]], drawing: 'M50 14v72M34 90h32M42 86h16M18 34l64-12M50 10a4 4 0 1 0 .1 0M18 34L6 58M18 34l12 24M4 58h28c-2 9-8 11-14 11S6 67 4 58M82 22L70 46M82 22l12 24M68 46h28c-2 9-8 11-14 11s-12-2-14-11' },
  layers: { strokes: [[[50, 8], [34, 28], [26, 52], [36, 80], [64, 80], [74, 52], [66, 28], [50, 8]], [[34, 28], [66, 28]], [[36, 80], [50, 95], [64, 80]], [[50, 54]]], drawing: 'M42 10a8 8 0 0 1 16 0M34 24h32l3 6H31zM31 30c-10 16-10 28 2 48h34c12-20 12-32 2-48M34 78h32l-3 6H37zM50 84v12M46 96h8M50 36c10 12 9 20 9 24a9 9 0 0 1-18 0c0-4-1-12 9-24M50 50c4 6 4 8 4 10a4 4 0 0 1-8 0c0-2 0-4 4-10M41 30c-6 18-6 32 0 48M59 30c6 18 6 32 0 48' },
}
export interface Star { x: number; y: number; v: Entry }
export interface Constellation { c: Category; stars: Star[]; lines: [number, number][] }
/** Places the entries of a category on its figure: the vertices first, then the longest stroke is split until there is room for all. */
export function arrange(c: Category): Constellation {
  const entries = ENTRIES.filter(v => v.c === c), nodes: P[] = [], sides: [number, number][] = [], say = (p: P) => { const i = nodes.findIndex(n => n[0] === p[0] && n[1] === p[1]); return i >= 0 ? i : nodes.push(p) - 1 }
  for (const t of FIGURES[c].strokes) { const k = t.map(say); for (let i = 1; i < k.length; i++) if (!sides.some(l => (l[0] === k[i] && l[1] === k[i - 1]) || (l[0] === k[i - 1] && l[1] === k[i]))) sides.push([k[i - 1], k[i]]) }
  const long = ([a, b]: [number, number]) => Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1])
  while (nodes.length < entries.length) { let j = 0; sides.forEach((l, i) => { if (long(l) > long(sides[j]) + 0.01) j = i }); const [a, b] = sides[j], n = nodes.push([(nodes[a][0] + nodes[b][0]) / 2, (nodes[a][1] + nodes[b][1]) / 2]) - 1; sides.splice(j, 1, [a, n], [n, b]) }
  if (nodes.length > entries.length) throw Error(tr('too many vertices for {0}: {1} against {2}', c, nodes.length, entries.length))
  const order: number[] = []; for (const l of sides) for (const n of l) if (!order.includes(n)) order.push(n); for (let i = 0; i < nodes.length; i++) if (!order.includes(i)) order.push(i)
  return { c, stars: order.map((n, i) => ({ x: nodes[n][0], y: nodes[n][1], v: entries[i] })), lines: sides.map(([a, b]) => [order.indexOf(a), order.indexOf(b)]) }
}
export const SKY = (Object.keys(CATEGORIES) as Category[]).map(arrange)
export type LightState = 'readOne' | 'isOpen' | 'covered'
export const light = (v: Entry, m: number, readOnes: string[]): LightState => (v.m > m ? 'covered' : readOnes.includes(v.id) ? 'readOne' : 'isOpen')
export const complete = (c: Category, readOnes: string[]) => ENTRIES.every(v => v.c !== c || readOnes.includes(v.id))
/** The next entry on the same constellation, skipping the covered ones. */
export function beside(id: string, step: 1 | -1, m: number): string | null {
  const s = SKY.find(x => x.stars.some(q => q.v.id === id)); if (!s) return null
  const l = s.stars.filter(q => q.v.m <= m).map(q => q.v.id), i = l.indexOf(id); return l.length < 2 ? null : l[(i + step + l.length) % l.length]
}

// ── cross-references inside texts ──
const NAMES = new Map<string, { t: 'pk' | 'place'; id: number | string }>([...UNOVA_DEX.map(d => [d.n, { t: 'pk' as const, id: d.id }] as const), ...PLACES.map(l => [l.n, { t: 'place' as const, id: l.id }] as const)])
const FIND = new RegExp('(?<![\\p{L}\\d])(' + [...NAMES.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\d])', 'gu')
export type Piece = string | { t: 'pk'; id: number; n: string } | { t: 'place'; id: string; n: string }
/** Splits a text and makes Pokémon and places already open tappable. Only the first time they appear. */
export function crossRefs(text: string, m: number): Piece[] {
  const out: Piece[] = [], already = new Set<string>(); let from = 0
  for (const x of text.matchAll(FIND)) { const n = x[1], q = NAMES.get(n)!; if (already.has(n) || (q.t === 'pk' ? !visible(q.id as number, m) : PLACES.find(l => l.id === q.id)!.m > m)) continue; already.add(n); if (x.index > from) out.push(text.slice(from, x.index)); out.push({ ...q, n } as Piece); from = x.index + n.length }
  if (from < text.length) out.push(text.slice(from)); return out
}

// ── searching everywhere ──
export interface FoundIt { t: 'voice' | 'pokemon' | 'place' | 'move' | 'ability' | 'heldItem'; id: string; n: string; s: string }
const smooth = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function search(q: string, m: number, max = 6): FoundIt[] {
  const k = smooth(q.trim()); if (k.length < 2) return []
  const v = <T,>(l: T[], n: (x: T) => string, f: (x: T) => FoundIt, inside?: (x: T) => string) => l.map(x => { const a = smooth(n(x)); return { x, p: a.startsWith(k) ? 0 : a.includes(k) ? 1 : inside && k.length > 3 && smooth(inside(x)).includes(k) ? 2 : 9 } }).filter(x => x.p < 9).sort((a, b) => a.p - b.p).slice(0, max).map(x => f(x.x))
  return [
    ...v(ENTRIES.filter(x => x.m <= m), x => x.t, x => ({ t: 'voice', id: x.id, n: x.t, s: x.s }), x => x.s + ' ' + x.p.join(' ')),
    ...v(DEX.filter(d => visible(d.id, m)), d => d.n, d => ({ t: 'pokemon', id: String(d.id), n: d.n, s: tr('Pokémon ') + d.gn })),
    ...v(PLACES.filter(l => l.m <= m), l => l.n, l => ({ t: 'place', id: l.id, n: l.n, s: tr('On the map') })),
    ...v(Object.keys(MOVES), i => MOVES[i][0], i => ({ t: 'move', id: i, n: MOVES[i][0], s: tr('Move') })),
    ...v(Object.keys(ABILITY_TEXTS), a => a, a => ({ t: 'ability', id: a, n: a, s: ABILITY_TEXTS[a] })),
    ...v(Object.keys(ITEMS).filter(i => !/^M[TN]\d/.test(ITEMS[i])), i => ITEMS[i], i => ({ t: 'heldItem', id: i, n: ITEMS[i], s: tr('Item') })),
  ]
}

// ── where to train ──
export interface Gym { loc: string; zone: string; met: string; /** average points per battle in the wanted stat */ media: number; /** share of the points that ends up right there, 0-1 */ pure: number; who: { id: number; y: number; p: number }[]; a: number; b: number }
/** The open areas that give the most effort values in a stat, rewarding those that waste none elsewhere. */
export function whereToTrain(stat: number, m: number, season: number, max = 6): Gym[] {
  const out: Gym[] = []
  for (const z of ENCOUNTER_ZONES) {
    if (z.m > m || !/^(walk|dark-grass|surf)$/.test(z.met)) continue
    let total = 0, everyone = 0, weight = 0; const who = new Map<number, { id: number; y: number; p: number }>()
    for (const r of z.rowsOf) { const p = r.r[season]; if (!p) continue; weight += p; for (const [s, n] of species(r.p).y) { everyone += n * p; if (s === stat) { total += n * p; const x = who.get(r.p); if (x) x.p += p; else who.set(r.p, { id: r.p, y: n, p }) } } }
    if (!total) continue
    out.push({ loc: z.loc, zone: z.zone, met: z.met, media: total / weight, pure: total / everyone, who: [...who.values()].sort((a, b) => b.p * b.y - a.p * a.y), a: Math.min(...z.rowsOf.map(r => r.a)), b: Math.max(...z.rowsOf.map(r => r.b)) })
  }
  const seen = new Set<string>(); return out.sort((a, b) => b.media * b.pure - a.media * a.pure).filter(x => !seen.has(x.loc) && seen.add(x.loc)).slice(0, max)
}
export const GROUPS = ['', tr('Monster'), tr('Water 1'), tr('Bug'), tr('Flying'), tr('Field'), tr('Fairy@@egg'), tr('Grass@@egg'), tr('Human-Like'), tr('Water 3'), tr('Mineral'), tr('Amorphous'), tr('Water 2'), tr('Ditto'), tr('Dragon'), tr('No Eggs')]
/** How much experience it takes to reach level 100. */
export const GROWTH: Record<number, string> = { 1: tr('slow@@growth'), 2: tr('medium@@growth'), 3: tr('fast@@growth'), 4: tr('medium slow@@growth'), 5: tr('moody, quick at the end'), 6: tr('moody, slow at the end') }
