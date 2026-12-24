import dexJ from '../data/gen/dex.json'
import mosseJ from '../data/gen/moves.json'
import learnJ from '../data/gen/learn.json'
import encJ from '../data/gen/encounters.json'
import tmJ from '../data/gen/tm.json'
import { LUOGHI, luogo } from '../data/luoghi'
import { FERMATE, ULTIMA } from '../data/fermate'

export interface Specie { id: number; n: string; t: number[]; s: number[]; a: string[]; h: string | null; u: number | null; c: number; f: number | null; e: string | null; g: number; /** curva di crescita */ cr: number; /** punti base che regala a chi lo sconfigge: [statistica, quanti] */ y: [number, number][]; /** gruppi uova */ gu: number[]; /** categoria, come sul Pokédex */ gn?: string; ht: number; w: number; l: number }
export type Mossa = [string, number, number, number, number, number] // nome, tipo, classe (1 stato, 2 fisica, 3 speciale), potenza, precisione, PP
export const TIPI = ['Normale', 'Lotta', 'Volante', 'Veleno', 'Terra', 'Roccia', 'Coleottero', 'Spettro', 'Acciaio', 'Fuoco', 'Acqua', 'Erba', 'Elettro', 'Psico', 'Ghiaccio', 'Drago', 'Buio']
export const STAT = ['PS', 'Attacco', 'Difesa', 'Att. Sp.', 'Dif. Sp.', 'Velocità']
export const DEX = dexJ as Specie[]
export const MOSSE = mosseJ as unknown as Record<string, Mossa>
export const IMPARA = learnJ as unknown as Record<string, { l: [number, number][]; t: number[] }>
export const MT = tmJ as Record<string, number>
const mtDi = new Map(Object.entries(MT).map(([n, m]) => [m, +n]))
export const nomeMT = (m: number) => { const n = mtDi.get(m); return n ? (n > 100 ? 'MN0' + (n - 100) : 'MT' + String(n).padStart(2, '0')) : null }
const perId = new Map(DEX.map(d => [d.id, d]))
export const specie = (id: number) => perId.get(id)!
export const UNIMA = DEX.filter(d => d.u !== null).sort((a, b) => a.u! - b.u!)
export const evolveIn = (id: number) => DEX.filter(d => d.f === id)
export function famiglia(id: number) { let r = specie(id); while (r.f) r = specie(r.f); const out: Specie[][] = [[r]]; for (;;) { const s = out[out.length - 1].flatMap(x => evolveIn(x.id)); if (!s.length) return out; out.push(s) } }

// ── incontri ──────────────────────────────────────────────────────────
export const METODI: Record<string, string> = {
  walk: 'Camminando', 'dark-grass': 'Erba scura', 'grass-spots': 'Erba che si muove', 'cave-spots': 'Polvere nella grotta', 'bridge-spots': 'Ombre sul ponte',
  surf: 'Surf', 'surf-spots': 'Acqua increspata', 'super-rod': 'Super Amo', 'super-rod-spots': 'Super Amo, acqua increspata',
}
const ZONE: Record<string, string> = { outside: 'Esterno', inside: 'Interno', entrance: 'Ingresso', forest: 'Bosco nel cratere', 'forest-cave': 'Grotta interna', '1f': 'Piano terra', '2f': 'Primo piano', '3f': 'Secondo piano', '4f': 'Terzo piano', '5f': 'Quarto piano', b1f: 'Primo sotterraneo', b2f: 'Secondo sotterraneo', 'b1f-3f': 'Tutti i livelli', a: 'Piano superiore', b: 'Secondo livello', c: 'Terzo livello', d: 'Camere profonde', '4f-middle-room': 'Sala del Cimento, anticamera', 'victory-road-gate': 'Davanti al cancello', '1f-unknown-room': 'Laghetto interno', 'trial-chamber': 'Sala del Cimento', 'guidance-chamber': 'Sala della Guida' }
const CASA: Record<string, string> = { 'trial-chamber': 'victory-road', 'guidance-chamber': 'mistralton-cave' }
export interface Riga { p: number; a: number; b: number; r: number[] }
export interface Zona { loc: string; zona: string; met: string; m: number; righe: Riga[] }
export const ZONE_INCONTRO: Zona[] = (() => {
  const out = new Map<string, Zona>()
  for (const e of encJ as unknown as { loc: string; area: string; m: string; l: [number, number, number, number | number[]][] }[]) {
    const loc = CASA[e.loc] ?? e.loc, zona = CASA[e.loc] ? ZONE[e.loc] : e.area.startsWith('unknown') ? 'Interno' : ZONE[e.area] ?? ''
    const righe = e.l.map(([p, a, b, r]) => ({ p, a, b, r: Array.isArray(r) ? r : [r, r, r, r] })).sort((x, y) => Math.max(...y.r) - Math.max(...x.r))
    // Una zona troppo forte per la squadra di quel momento (o che richiede Surf o Super Amo) si apre più avanti.
    let m = luogo(loc).m
    if (e.m.startsWith('surf')) m = Math.max(m, 19)
    if (e.m.startsWith('super-rod')) m = Math.max(m, 27)
    const minimo = Math.min(...righe.map(r => r.a)), pronta = FERMATE.findIndex(f => f.liv >= minimo - 9)
    if (!e.m.includes('spots')) m = Math.max(m, pronta < 0 ? ULTIMA : pronta)
    if (loc === 'relic-castle') m = Math.max(m, { b: 21, c: 27, d: 27 }[e.area] ?? 0) // alla prima visita la sabbia blocca la discesa
    const firma = loc + '|' + e.m + '|' + (zona === 'Interno' ? 'Interno' : zona + JSON.stringify(righe))
    if (!out.has(firma)) out.set(firma, { loc, zona, met: e.m, m, righe })
  }
  return [...out.values()]
})()
/** Doni, scambi e incontri unici in Bianco: [specie, luogo, fermata, livello, come]. */
export const UNICI: [number, string, number, number, string][] = [
  [495, 'nuvema-town', 0, 5, 'Iniziale'], [498, 'nuvema-town', 0, 5, 'Iniziale'], [501, 'nuvema-town', 0, 5, 'Iniziale'],
  [511, 'dreamyard', 2, 10, 'Dono, se il tuo primo compagno è Tepig'], [513, 'dreamyard', 2, 10, 'Dono, se il tuo primo compagno è Oshawott'], [515, 'dreamyard', 2, 10, 'Dono, se il tuo primo compagno è Snivy'],
  [546, 'nacrene-city', 6, 15, 'Scambio con un Petilil'], [564, 'relic-castle', 10, 25, 'Dal Fossiltappo, al museo di Zefiropoli'], [566, 'relic-castle', 10, 25, 'Dal Fossilpiuma, al museo di Zefiropoli'],
  [587, 'route-7', 16, 30, 'Scambio con un Boldore'], [550, 'driftveil-city', 14, 25, 'Scambio con un Minccino'], [636, 'route-18', 19, 1, 'Uovo in dono'],
  [638, 'mistralton-cave', 19, 42, 'Unico, Sala della Guida'], [640, 'rumination-field', 19, 42, 'Unico, dopo Cobalion'], [639, 'victory-road', 24, 42, 'Unico, dopo Cobalion'],
  [644, 'ns-castle', 26, 50, 'Unico, durante la storia'], [642, 'route-7', 27, 40, 'Vagante, dopo il temporale'], [637, 'relic-castle', 27, 70, 'Unico, camera più profonda'],
  [518, 'dreamyard', 27, 50, 'Il venerdì, nei sotterranei'], [555, 'desert-resort', 27, 35, 'Statue, con un’Iramella'], [645, 'abundant-shrine', 27, 70, 'Con Tornadus e Thundurus in squadra'],
  [129, 'marvelous-bridge', 27, 5, 'Comprato per 500 Pokédollari'], [479, 'route-15', 27, 60, 'Scambio con un Ditto'], [446, 'undella-town', 27, 60, 'Scambio con un Cinccino'], [646, 'giant-chasm', 28, 75, 'Unico, grotta interna'],
  ...[138, 140, 142, 345, 347, 408, 410].map(p => [p, 'twist-mountain', 27, 25, 'Da un fossile del minatore'] as [number, string, number, number, string]),
]
const EVENTI: Record<number, string> = { 494: 'Evento: serviva il Liberticket', 570: 'Evento: serviva un Celebi speciale', 571: 'Evento: serviva un cane leggendario speciale', 647: 'Evento a distribuzione', 648: 'Evento a distribuzione', 649: 'Evento a distribuzione' }
const NERO = new Set([574, 575, 576, 629, 630, 641, 643])
export const altrove = (id: number) => EVENTI[id] ?? (NERO.has(id) ? 'Esclusivo di Pokémon Nero: serve uno scambio' : null)

const primo = new Map<number, number>()
for (const z of ZONE_INCONTRO) for (const r of z.righe) primo.set(r.p, Math.min(primo.get(r.p) ?? 99, z.m))
for (const [p, , m] of UNICI) primo.set(p, Math.min(primo.get(p) ?? 99, m))
/** Prima fermata in cui una specie si può avere (direttamente o evolvendo). 99 = non in Bianco. */
const memo = new Map<number, number>()
export function daQuando(id: number): number {
  if (memo.has(id)) return memo.get(id)!
  const s = specie(id); let m = primo.get(id) ?? 99
  if (s.f && !altrove(id)) {
    const liv = /livello (\d+)/.exec(s.e ?? ''), base = Math.max(daQuando(s.f), /^(Pietra|Nero)/.test(s.e ?? '') ? 5 : 0) // le prime pietre spuntano nella Falda Sotterranea
    if (base < 99) { const f = liv ? FERMATE.findIndex(x => x.liv >= +liv[1] - 1) : base; m = Math.min(m, Math.max(base, f < 0 ? ULTIMA : f)) }
  }
  memo.set(id, m); return m
}
export const doveSi = (id: number, m: number) => ({
  zone: ZONE_INCONTRO.filter(z => z.m <= m && z.righe.some(r => r.p === id)),
  unici: UNICI.filter(u => u[0] === id && u[2] <= m),
  coperte: ZONE_INCONTRO.filter(z => z.m > m && z.righe.some(r => r.p === id)).length + UNICI.filter(u => u[0] === id && u[2] > m).length,
})
/** Specie che si affrontano in natura entro una fermata (niente doni, scambi o sole evoluzioni). */
export const catturabili = (m: number) => { const s = new Set<number>(); for (const z of ZONE_INCONTRO) if (z.m <= m) for (const r of z.righe) s.add(r.p); for (const u of UNICI) if (u[2] <= m && !/^(Iniziale|Dono|Scambio|Uovo|Comprato|Da)/.test(u[4])) s.add(u[0]); return DEX.filter(d => s.has(d.id)) }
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
