import { tr } from '../i18n'
import dexJ from '../data/gen/dex.json'
import mosseJ from '../data/gen/moves.json'
import learnJ from '../data/gen/learn.json'
import encJ from '../data/gen/encounters.json'
import tmJ from '../data/gen/tm.json'
import { LUOGHI, luogo } from '../data/luoghi'
import { FERMATE, ULTIMA } from '../data/fermate'

export interface Specie { id: number; n: string; t: number[]; s: number[]; a: string[]; h: string | null; u: number | null; c: number; f: number | null; /** come si evolve, a parole */ e: string | null; /** lo stesso, da calcolare: [testo, ...argomenti] */ ev: Passo[] | null; g: number; /** curva di crescita */ cr: number; /** punti base che regala a chi lo sconfigge: [statistica, quanti] */ y: [number, number][]; /** gruppi uova */ gu: number[]; /** categoria, come sul Pokédex */ gn?: string; ht: number; w: number; l: number }
export type Passo = [string, ...(string | number)[]]
export type Mossa = [string, number, number, number, number, number] // nome, tipo, classe (1 stato, 2 fisica, 3 speciale), potenza, precisione, PP
export const TIPI = [tr('Normal'), tr('Fighting'), tr('Flying'), tr('Poison'), tr('Ground'), tr('Rock'), tr('Bug'), tr('Ghost'), tr('Steel'), tr('Fire'), tr('Water'), tr('Grass'), tr('Electric'), tr('Psychic'), tr('Ice'), tr('Dragon'), tr('Dark')]
export const STAT = [tr('HP'), tr('Attack'), tr('Defense'), tr('Sp. Atk'), tr('Sp. Def'), tr('Speed')]
const parole = (l: Passo[]) => l.map(([x, ...a]) => tr(x, ...a.map(y => (typeof y === 'string' ? tr(y) : y)))).join(', ')
export const DEX: Specie[] = (dexJ as unknown as (Omit<Specie, 'e' | 'ev'> & { e: Passo[] | null })[]).map(d => ({ ...d, a: d.a.map(x => tr(x)), h: d.h && tr(d.h), gn: d.gn && tr(d.gn), e: d.e && parole(d.e), ev: d.e }))
/** Il livello a cui una specie nasce per evoluzione, se è questione di livello. */
export const livelloEvo = (d: Specie) => { const p = d.ev?.find(x => x[0].startsWith('level {0}')); return p ? +p[1] : null }
export const conScambio = (d: Specie) => !!d.ev?.some(x => x[0] === 'trade')
const conPietra = (d: Specie) => !!d.ev?.[0][0].endsWith(' Stone')
export const MOSSE = Object.fromEntries(Object.entries(mosseJ as unknown as Record<string, Mossa>).map(([k, [n, ...x]]) => [k, [tr(n), ...x]])) as Record<string, Mossa>
export const IMPARA = learnJ as unknown as Record<string, { l: [number, number][]; t: number[] }>
export const MT = tmJ as Record<string, number>
const mtDi = new Map(Object.entries(MT).map(([n, m]) => [m, +n]))
export const nomeMT = (m: number) => { const n = mtDi.get(m); return n ? (n > 100 ? tr('HM0{0}', n - 100) : tr('TM{0}', String(n).padStart(2, '0'))) : null }
const perId = new Map(DEX.map(d => [d.id, d]))
export const specie = (id: number) => perId.get(id)!
export const UNIMA = DEX.filter(d => d.u !== null).sort((a, b) => a.u! - b.u!)
export const evolveIn = (id: number) => DEX.filter(d => d.f === id)
export function famiglia(id: number) { let r = specie(id); while (r.f) r = specie(r.f); const out: Specie[][] = [[r]]; for (;;) { const s = out[out.length - 1].flatMap(x => evolveIn(x.id)); if (!s.length) return out; out.push(s) } }

// ── incontri ──────────────────────────────────────────────────────────
export const METODI: Record<string, string> = {
  walk: tr('Walking'), 'dark-grass': tr('Dark grass'), 'grass-spots': tr('Rustling grass'), 'cave-spots': tr('Dust in the cave'), 'bridge-spots': tr('Shadows on the bridge'),
  surf: tr('Surf'), 'surf-spots': tr('Rippling water'), 'super-rod': tr('Super Rod'), 'super-rod-spots': tr('Super Rod, rippling water'),
}
const ZONE: Record<string, string> = { outside: tr('Outside'), inside: tr('Inside'), entrance: tr('Entrance'), forest: tr('Crater forest'), 'forest-cave': tr('Inner cave'), '1f': tr('Ground floor'), '2f': tr('First floor'), '3f': tr('Second floor'), '4f': tr('Third floor'), '5f': tr('Fourth floor'), b1f: tr('First basement'), b2f: tr('Second basement'), 'b1f-3f': tr('All levels'), a: tr('Upper floor'), b: tr('Second level'), c: tr('Third level'), d: tr('Deep chambers'), '4f-middle-room': tr('Trial Chamber, antechamber'), 'victory-road-gate': tr('In front of the gate'), '1f-unknown-room': tr('Inner pond'), 'trial-chamber': tr('Trial Chamber'), 'guidance-chamber': tr('Guidance Chamber') }
const CASA: Record<string, string> = { 'trial-chamber': 'victory-road', 'guidance-chamber': 'mistralton-cave' }
export interface Riga { p: number; a: number; b: number; r: number[] }
export interface Zona { loc: string; zona: string; met: string; m: number; righe: Riga[] }
export const ZONE_INCONTRO: Zona[] = (() => {
  const out = new Map<string, Zona>()
  for (const e of encJ as unknown as { loc: string; area: string; m: string; l: [number, number, number, number | number[]][] }[]) {
    const loc = CASA[e.loc] ?? e.loc, zona = CASA[e.loc] ? ZONE[e.loc] : e.area.startsWith('unknown') ? tr('Inside') : ZONE[e.area] ?? ''
    const righe = e.l.map(([p, a, b, r]) => ({ p, a, b, r: Array.isArray(r) ? r : [r, r, r, r] })).sort((x, y) => Math.max(...y.r) - Math.max(...x.r))
    // Una zona troppo forte per la squadra di quel momento (o che richiede Surf o Super Amo) si apre più avanti.
    let m = luogo(loc).m
    if (e.m.startsWith('surf')) m = Math.max(m, 19)
    if (e.m.startsWith('super-rod')) m = Math.max(m, 27)
    const minimo = Math.min(...righe.map(r => r.a)), pronta = FERMATE.findIndex(f => f.liv >= minimo - 9)
    if (!e.m.includes('spots')) m = Math.max(m, pronta < 0 ? ULTIMA : pronta)
    if (loc === 'relic-castle') m = Math.max(m, { b: 21, c: 27, d: 27 }[e.area] ?? 0) // alla prima visita la sabbia blocca la discesa
    const firma = loc + '|' + e.m + '|' + (zona === tr('Inside') ? tr('Inside') : zona + JSON.stringify(righe))
    if (!out.has(firma)) out.set(firma, { loc, zona, met: e.m, m, righe })
  }
  return [...out.values()]
})()
/** Doni, scambi e incontri unici in Bianco: [specie, luogo, fermata, livello, come]. */
export const UNICI: [number, string, number, number, string][] = [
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
/** Chi di loro si affronta in natura. */
const SOLITARI = new Set([638, 640, 639, 644, 642, 637, 518, 555, 645, 646])
const EVENTI: Record<number, string> = { 494: tr('Event: needed the Liberty Pass'), 570: tr('Event: needed a special Celebi'), 571: tr('Event: needed a special legendary beast'), 647: tr('Distribution event'), 648: tr('Distribution event'), 649: tr('Distribution event') }
const NERO = new Set([574, 575, 576, 629, 630, 641, 643])
export const altrove = (id: number) => EVENTI[id] ?? (NERO.has(id) ? tr('Exclusive to Pokémon Black: you need a trade') : null)

const primo = new Map<number, number>()
for (const z of ZONE_INCONTRO) for (const r of z.righe) primo.set(r.p, Math.min(primo.get(r.p) ?? 99, z.m))
for (const [p, , m] of UNICI) primo.set(p, Math.min(primo.get(p) ?? 99, m))
/** Prima fermata in cui una specie si può avere (direttamente o evolvendo). 99 = non in Bianco. */
const memo = new Map<number, number>()
export function daQuando(id: number): number {
  if (memo.has(id)) return memo.get(id)!
  const s = specie(id); let m = primo.get(id) ?? 99
  if (s.f && !altrove(id)) {
    const liv = livelloEvo(s), base = Math.max(daQuando(s.f), conPietra(s) ? 5 : 0) // le prime pietre spuntano nella Falda Sotterranea
    if (base < 99) { const f = liv ? FERMATE.findIndex(x => x.liv >= liv - 1) : base; m = Math.min(m, Math.max(base, f < 0 ? ULTIMA : f)) }
  }
  memo.set(id, m); return m
}
export const doveSi = (id: number, m: number) => ({
  zone: ZONE_INCONTRO.filter(z => z.m <= m && z.righe.some(r => r.p === id)),
  unici: UNICI.filter(u => u[0] === id && u[2] <= m),
  coperte: ZONE_INCONTRO.filter(z => z.m > m && z.righe.some(r => r.p === id)).length + UNICI.filter(u => u[0] === id && u[2] > m).length,
})
/** Specie che si affrontano in natura entro una fermata (niente doni, scambi o sole evoluzioni). */
export const catturabili = (m: number) => { const s = new Set<number>(); for (const z of ZONE_INCONTRO) if (z.m <= m) for (const r of z.righe) s.add(r.p); for (const u of UNICI) if (u[2] <= m && SOLITARI.has(u[0])) s.add(u[0]); return DEX.filter(d => s.has(d.id)) }
/** Una specie resta coperta finché non è ottenibile; quelle fuori da Bianco si scoprono a storia finita. */
export const visibile = (id: number, m: number) => { const q = daQuando(id); return q === 99 ? m >= 27 : q <= m }
export const luoghiAperti = (m: number) => LUOGHI.filter(l => l.m <= m)
/** Chi abita un luogo, dal più comune al più raro, contando solo le zone già aperte. */
export interface Abitante { id: number; peso: number; a: number; b: number; met: string }
export function abitanti(loc: string, m: number, stagione: number, metodi?: (met: string) => boolean): Abitante[] {
  const out = new Map<number, Abitante>()
  for (const z of ZONE_INCONTRO) if (z.loc === loc && z.m <= m && (!metodi || metodi(z.met))) for (const r of z.righe) {
    const p = r.r[stagione] * (z.met.includes('spots') ? 0.25 : z.met === 'super-rod' ? 0.4 : 1); if (!p) continue
    const x = out.get(r.p); if (x) { x.peso += p; x.a = Math.min(x.a, r.a); x.b = Math.max(x.b, r.b) } else out.set(r.p, { id: r.p, peso: p, a: r.a, b: r.b, met: z.met })
  }
  return [...out.values()].sort((a, b) => b.peso - a.peso)
}
