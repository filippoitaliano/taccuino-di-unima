// Il sapere del taccuino: costellazioni, ricerca, rimandi e luoghi dove allenarsi.
import { tr } from '../i18n'
import { CATEGORIE, VOCI, type Categoria, type Voce } from '../data/enciclopedia'
import { ABILITA_TESTI } from '../data/abilita'
import { LUOGHI } from '../data/luoghi'
import { DEX, MOSSE, UNIMA, ZONE_INCONTRO, specie, visibile } from './dati'
import { OGGETTI } from './borsa'

type P = [number, number]
/** Ogni figura: i tratti su cui stanno le stelle, e l'incisione che si accende quando sono tutte lette. Quadrato 0-100. */
export const FIGURE: Record<Categoria, { tratti: P[][]; disegno: string }> = {
  regole: { tratti: [[[50, 6], [50, 16], [75, 27], [86, 52], [75, 77], [50, 88], [25, 77], [14, 52], [25, 27], [50, 16]], [[64, 30], [57, 57], [36, 74], [43, 47], [64, 30]]], disegno: 'M50 10a42 42 0 1 0 .1 0M50 22a30 30 0 1 0 .1 0M50 14v6M50 84v6M12 52h6M82 52h6M66 26L55 55 34 78 45 49zM45 49l10 6M46 6h8M50 2v8' },
  lotta: { tratti: [[[16, 10], [50, 46], [70, 68], [84, 84]], [[80, 58], [70, 68], [60, 80]], [[84, 10], [50, 46], [30, 68], [16, 84]], [[20, 58], [30, 68], [40, 80]]], disegno: 'M13 7l10 5 49 52-5 5-52-49zM87 7l-10 5-49 52 5 5 52-49zM83 55L57 83M17 55l26 28M73 71l13 14M27 71L14 85M84 88a4 4 0 1 0 4-6M16 88a4 4 0 1 1-4-6' },
  persone: { tratti: [[[7, 90], [10, 34], [26, 44]], [[26, 26], [26, 44], [26, 64], [19, 88]], [[26, 64], [34, 87]], [[26, 44], [39, 58], [52, 48]], [[52, 30], [52, 48], [52, 67], [46, 88]], [[52, 67], [60, 87]], [[52, 48], [66, 60], [78, 54]], [[78, 40], [78, 54], [78, 70], [72, 88]], [[78, 70], [85, 87]]], disegno: 'M7 92l3-62M26 20a6 6 0 1 0 .1 0M20 40l-5 26 5 2M32 40l5 26M20 40h12M19 66h14M52 24a6 6 0 1 0 .1 0M45 45l-4 24M59 45l4 24M45 45h14M44 69h16M78 35a5 5 0 1 0 .1 0M73 51l-3 20M83 51l3 20M73 51h10M72 71h12M2 94h94M88 12a7 7 0 1 0 5 12 9 9 0 0 1-5-12' },
  mondo: { tratti: [[[4, 66], [28, 66], [72, 66], [96, 66]], [[4, 66], [28, 22], [50, 54], [72, 22], [96, 66]], [[28, 22], [28, 66], [28, 84]], [[72, 22], [72, 66], [72, 84]]], disegno: 'M2 70h96M24 18v68M32 18v68M24 18h8M24 34h8M24 50h8M68 18v68M76 18v68M68 18h8M68 34h8M68 50h8M36 38v28M43 47v19M57 47v19M64 38v28M18 42v24M11 54v12M82 42v24M89 54v12M4 88c8-4 12 4 20 0s12 4 20 0 12 4 20 0 12 4 20 0 8 2 12 0' },
  miti: { tratti: [[[7, 68], [20, 83], [37, 75], [46, 56], [61, 48], [72, 33], [84, 24], [95, 33]], [[84, 24], [77, 9]], [[61, 48], [45, 18], [30, 37], [46, 56]], [[61, 48], [64, 74]]], disegno: 'M4 64c4 18 16 26 30 18 12-6 10-22 24-28 10-4 12-14 20-24l10-6 10 9-4 4-10-2c-6 12-10 26-22 32-12 8-14 22-30 24M77 26l-2-18 8 13M61 48C60 32 54 22 44 14c2 6-2 14-6 18 0 0-6 0-12 6 8 0 14 10 20 18M44 14l2 42M38 32l8 24M62 70l2 14 6-2M58 66l-2 14M87 27l1 1' },
  versioni: { tratti: [[[50, 88], [50, 18]], [[16, 56], [50, 18], [84, 44]]], disegno: 'M50 14v72M34 90h32M42 86h16M18 34l64-12M50 10a4 4 0 1 0 .1 0M18 34L6 58M18 34l12 24M4 58h28c-2 9-8 11-14 11S6 67 4 58M82 22L70 46M82 22l12 24M68 46h28c-2 9-8 11-14 11s-12-2-14-11' },
  quinte: { tratti: [[[50, 8], [34, 28], [26, 52], [36, 80], [64, 80], [74, 52], [66, 28], [50, 8]], [[34, 28], [66, 28]], [[36, 80], [50, 95], [64, 80]], [[50, 54]]], disegno: 'M42 10a8 8 0 0 1 16 0M34 24h32l3 6H31zM31 30c-10 16-10 28 2 48h34c12-20 12-32 2-48M34 78h32l-3 6H37zM50 84v12M46 96h8M50 36c10 12 9 20 9 24a9 9 0 0 1-18 0c0-4-1-12 9-24M50 50c4 6 4 8 4 10a4 4 0 0 1-8 0c0-2 0-4 4-10M41 30c-6 18-6 32 0 48M59 30c6 18 6 32 0 48' },
}
export interface Stella { x: number; y: number; v: Voce }
export interface Costellazione { c: Categoria; stelle: Stella[]; linee: [number, number][] }
/** Mette le voci di una categoria sulla sua figura: prima i vertici, poi il tratto più lungo si divide finché ce n'è per tutte. */
export function disponi(c: Categoria): Costellazione {
  const voci = VOCI.filter(v => v.c === c), nodi: P[] = [], lati: [number, number][] = [], di = (p: P) => { const i = nodi.findIndex(n => n[0] === p[0] && n[1] === p[1]); return i >= 0 ? i : nodi.push(p) - 1 }
  for (const t of FIGURE[c].tratti) { const k = t.map(di); for (let i = 1; i < k.length; i++) if (!lati.some(l => (l[0] === k[i] && l[1] === k[i - 1]) || (l[0] === k[i - 1] && l[1] === k[i]))) lati.push([k[i - 1], k[i]]) }
  const lungo = ([a, b]: [number, number]) => Math.hypot(nodi[a][0] - nodi[b][0], nodi[a][1] - nodi[b][1])
  while (nodi.length < voci.length) { let j = 0; lati.forEach((l, i) => { if (lungo(l) > lungo(lati[j]) + 0.01) j = i }); const [a, b] = lati[j], n = nodi.push([(nodi[a][0] + nodi[b][0]) / 2, (nodi[a][1] + nodi[b][1]) / 2]) - 1; lati.splice(j, 1, [a, n], [n, b]) }
  if (nodi.length > voci.length) throw Error(tr('too many vertices for {0}: {1} against {2}', c, nodi.length, voci.length))
  const ordine: number[] = []; for (const l of lati) for (const n of l) if (!ordine.includes(n)) ordine.push(n); for (let i = 0; i < nodi.length; i++) if (!ordine.includes(i)) ordine.push(i)
  return { c, stelle: ordine.map((n, i) => ({ x: nodi[n][0], y: nodi[n][1], v: voci[i] })), linee: lati.map(([a, b]) => [ordine.indexOf(a), ordine.indexOf(b)]) }
}
export const CIELO = (Object.keys(CATEGORIE) as Categoria[]).map(disponi)
export type Luce = 'letta' | 'aperta' | 'coperta'
export const luce = (v: Voce, m: number, lette: string[]): Luce => (v.m > m ? 'coperta' : lette.includes(v.id) ? 'letta' : 'aperta')
export const completa = (c: Categoria, lette: string[]) => VOCI.every(v => v.c !== c || lette.includes(v.id))
/** La voce accanto sulla stessa costellazione, saltando quelle coperte. */
export function accanto(id: string, passo: 1 | -1, m: number): string | null {
  const s = CIELO.find(x => x.stelle.some(q => q.v.id === id)); if (!s) return null
  const l = s.stelle.filter(q => q.v.m <= m).map(q => q.v.id), i = l.indexOf(id); return l.length < 2 ? null : l[(i + passo + l.length) % l.length]
}

// ── rimandi dentro ai testi ──
const NOMI = new Map<string, { t: 'pk' | 'luogo'; id: number | string }>([...UNIMA.map(d => [d.n, { t: 'pk' as const, id: d.id }] as const), ...LUOGHI.map(l => [l.n, { t: 'luogo' as const, id: l.id }] as const)])
const TROVA = new RegExp('(?<![\\p{L}\\d])(' + [...NOMI.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\d])', 'gu')
export type Pezzo = string | { t: 'pk'; id: number; n: string } | { t: 'luogo'; id: string; n: string }
/** Spezza un testo e rende toccabili Pokémon e luoghi già aperti. Solo la prima volta che compaiono. */
export function rimandi(testo: string, m: number): Pezzo[] {
  const out: Pezzo[] = [], gia = new Set<string>(); let da = 0
  for (const x of testo.matchAll(TROVA)) { const n = x[1], q = NOMI.get(n)!; if (gia.has(n) || (q.t === 'pk' ? !visibile(q.id as number, m) : LUOGHI.find(l => l.id === q.id)!.m > m)) continue; gia.add(n); if (x.index > da) out.push(testo.slice(da, x.index)); out.push({ ...q, n } as Pezzo); da = x.index + n.length }
  if (da < testo.length) out.push(testo.slice(da)); return out
}

// ── cercare dappertutto ──
export interface Trovato { t: 'voce' | 'pokemon' | 'luogo' | 'mossa' | 'abilita' | 'strumento'; id: string; n: string; s: string }
const liscio = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function cerca(q: string, m: number, max = 6): Trovato[] {
  const k = liscio(q.trim()); if (k.length < 2) return []
  const v = <T,>(l: T[], n: (x: T) => string, f: (x: T) => Trovato, dentro?: (x: T) => string) => l.map(x => { const a = liscio(n(x)); return { x, p: a.startsWith(k) ? 0 : a.includes(k) ? 1 : dentro && k.length > 3 && liscio(dentro(x)).includes(k) ? 2 : 9 } }).filter(x => x.p < 9).sort((a, b) => a.p - b.p).slice(0, max).map(x => f(x.x))
  return [
    ...v(VOCI.filter(x => x.m <= m), x => x.t, x => ({ t: 'voce', id: x.id, n: x.t, s: x.s }), x => x.s + ' ' + x.p.join(' ')),
    ...v(DEX.filter(d => visibile(d.id, m)), d => d.n, d => ({ t: 'pokemon', id: String(d.id), n: d.n, s: tr('Pokémon ') + d.gn })),
    ...v(LUOGHI.filter(l => l.m <= m), l => l.n, l => ({ t: 'luogo', id: l.id, n: l.n, s: tr('On the map') })),
    ...v(Object.keys(MOSSE), i => MOSSE[i][0], i => ({ t: 'mossa', id: i, n: MOSSE[i][0], s: tr('Move') })),
    ...v(Object.keys(ABILITA_TESTI), a => a, a => ({ t: 'abilita', id: a, n: a, s: ABILITA_TESTI[a] })),
    ...v(Object.keys(OGGETTI).filter(i => !/^M[TN]\d/.test(OGGETTI[i])), i => OGGETTI[i], i => ({ t: 'strumento', id: i, n: OGGETTI[i], s: tr('Item') })),
  ]
}

// ── dove allenarsi ──
export interface Palestra { loc: string; zona: string; met: string; /** punti medi per lotta nella statistica cercata */ media: number; /** parte dei punti che finisce proprio lì, 0-1 */ pura: number; chi: { id: number; y: number; p: number }[]; a: number; b: number }
/** Le zone aperte che danno più punti base in una statistica, premiando quelle che non ne sprecano altrove. */
export function doveAllenarsi(stat: number, m: number, stagione: number, max = 6): Palestra[] {
  const out: Palestra[] = []
  for (const z of ZONE_INCONTRO) {
    if (z.m > m || !/^(walk|dark-grass|surf)$/.test(z.met)) continue
    let tot = 0, tutti = 0, peso = 0; const chi = new Map<number, { id: number; y: number; p: number }>()
    for (const r of z.righe) { const p = r.r[stagione]; if (!p) continue; peso += p; for (const [s, n] of specie(r.p).y) { tutti += n * p; if (s === stat) { tot += n * p; const x = chi.get(r.p); if (x) x.p += p; else chi.set(r.p, { id: r.p, y: n, p }) } } }
    if (!tot) continue
    out.push({ loc: z.loc, zona: z.zona, met: z.met, media: tot / peso, pura: tot / tutti, chi: [...chi.values()].sort((a, b) => b.p * b.y - a.p * a.y), a: Math.min(...z.righe.map(r => r.a)), b: Math.max(...z.righe.map(r => r.b)) })
  }
  const visti = new Set<string>(); return out.sort((a, b) => b.media * b.pura - a.media * a.pura).filter(x => !visti.has(x.loc) && visti.add(x.loc)).slice(0, max)
}
export const GRUPPI = ['', tr('Monster'), tr('Water 1'), tr('Bug'), tr('Flying'), tr('Field'), tr('Fairy@@egg'), tr('Grass@@egg'), tr('Human-Like'), tr('Water 3'), tr('Mineral'), tr('Amorphous'), tr('Water 2'), tr('Ditto'), tr('Dragon'), tr('No Eggs')]
/** Quanta esperienza serve per arrivare al 100. */
export const CRESCITA: Record<number, string> = { 1: tr('slow@@growth'), 2: tr('medium@@growth'), 3: tr('fast@@growth'), 4: tr('medium slow@@growth'), 5: tr('moody, quick at the end'), 6: tr('moody, slow at the end') }
