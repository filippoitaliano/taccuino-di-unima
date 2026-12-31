// Matematica di lotta della quinta generazione, semplificata: IV medi, niente EV, niente strumenti.
import { tr } from '../i18n'
import tabella from '../data/gen/chart.json'
import { conScambio, DEX, IMPARA, MOSSE, daQuando, specie, evolveIn, type Specie } from './dati'
const T = tabella as number[][]
export const efficacia = (att: number, dif: number[]) => dif.reduce((e, d) => e * T[att][d], 1)
export function statistiche(s: Specie, liv: number, iv = 15) { return s.s.map((b, i) => i === 0 ? Math.floor(((2 * b + iv) * liv) / 100) + liv + 10 : Math.floor(((2 * b + iv) * liv) / 100) + 5) }
export interface Combattente { id: number; liv: number; mosse: number[]; iv?: number | number[]; /** statistiche vere, se si conoscono */ st?: number[] }
const sue = (c: Combattente) => c.st ?? statistiche(specie(c.id), c.liv, typeof c.iv === 'number' ? c.iv : undefined)
const FLUTTUA = new Set(DEX.filter(d => d.a.length === 1 && d.a[0] === tr('Levitate')).map(d => d.id))
/** Danno medio in percentuale dei PS del bersaglio. */
export function danno(a: Combattente, b: Combattente, mossa: number): number {
  const m = MOSSE[mossa]; if (!m || m[2] === 1) return 0
  const A = specie(a.id), B = specie(b.id), sa = sue(a), sb = sue(b)
  if (m[1] === 4 && FLUTTUA.has(b.id)) return 0
  let pot = m[3]
  if (m[0] === tr('Fury Swipes') || m[0] === tr('Pin Missile')) pot *= 3
  if (m[0] === tr('Grass Knot') || m[0] === tr('Low Kick')) pot = [20, 40, 60, 80, 100, 120][[100, 250, 500, 1000, 2000].filter(x => B.w >= x).length]
  if (m[0] === tr('Dragon Rage')) return efficacia(15, B.t) ? (40 / sb[0]) * 100 : 0
  if (!pot) return 0
  const att = m[2] === 2 ? (m[0] === tr('Foul Play') ? sb[1] : sa[1]) : sa[3], dif = m[2] === 2 ? sb[2] : sb[4]
  const base = Math.floor(Math.floor((Math.floor((2 * a.liv) / 5 + 2) * pot * att) / dif) / 50) + 2
  const crit = m[0] === tr('Frost Breath') || m[0] === tr('Storm Throw') ? 2 : 1
  return (base * (A.t.includes(m[1]) ? 1.5 : 1) * efficacia(m[1], B.t) * 0.925 * crit * ((m[4] || 100) / 100) / sb[0]) * 100
}
export function migliore(a: Combattente, b: Combattente) {
  let best = { mossa: 0, d: 0 }
  for (const m of a.mosse) { const d = danno(a, b, m); if (d > best.d) best = { mossa: m, d } }
  if (!a.mosse.length) { const s = specie(a.id); for (const t of s.t) { const iv = statistiche(s, a.liv, 25), sb = statistiche(specie(b.id), b.liv), d = ((((2 * a.liv) / 5 + 2) * 80 * Math.max(iv[1], iv[3])) / Math.min(sb[2], sb[4]) / 50 + 2) * 1.4 * efficacia(t, specie(b.id).t) / sb[0] * 100; if (d > best.d) best = { mossa: 0, d } } }
  return best
}
export const colpi = (d: number) => (d <= 0 ? Infinity : Math.ceil(100 / d))
const SCOMODE = new Set([tr('Hyper Beam'), tr('Giga Impact'), tr('Explosion'), tr('Self-Destruct'), tr('Solar Beam'), tr('Dream Eater'), tr('Razor Wind'), tr('Memento'), tr('Skull Bash')])
/** Le quattro mosse d'attacco più utili a un certo livello, privilegiando varietà di tipi. */
export function mosseConsigliate(id: number, liv: number): number[] {
  const s = specie(id), L = IMPARA[id]; if (!L) return []
  const ok = [...new Set(L.l.filter(x => x[0] <= liv).map(x => x[1]))]
  const voto = (m: number) => { const x = MOSSE[m]; if (x[2] === 1 || !x[3] || SCOMODE.has(x[0])) return 0; return x[3] * (x[4] || 100) / 100 * (s.t.includes(x[1]) ? 1.5 : 1) * (x[2] === 2 ? s.s[1] : s.s[3]) }
  const ord = ok.filter(m => voto(m) > 0).sort((a, b) => voto(b) - voto(a)), out: number[] = []
  for (const m of ord) if (out.length < 4 && !out.some(o => MOSSE[o][1] === MOSSE[m][1])) out.push(m)
  for (const m of [...ord, ...ok.reverse()]) if (out.length < 4 && !out.includes(m)) out.push(m)
  return out
}
/** Chi conviene avere contro una squadra, tra ciò che è già alla portata. */
export function consiglia(m: number, liv: number, nemici: Combattente[], gia: number[] = [], quanti = 6) {
  const cand = DEX.filter(d => !d.l && daQuando(d.id) <= m && !gia.includes(d.id) && !evolveIn(d.id).some(e => daQuando(e.id) <= m && !conScambio(e)) && !conScambio(d) && ![495, 496, 497, 498, 499, 500, 501, 502, 503].includes(d.id))
  return cand.map(d => {
    const io = { id: d.id, liv, mosse: mosseConsigliate(d.id, liv) }
    let v = 0, vinte = 0
    for (const n of nemici) { const a = migliore(io, n).d, b = migliore({ ...n, iv: 25 }, io).d; v += Math.min(a, 110) - Math.min(b, 110) * 0.8; if (colpi(a) < colpi(b) || (colpi(a) === colpi(b) && d.s[5] > specie(n.id).s[5])) vinte++ }
    return { id: d.id, voto: v / nemici.length, vinte }
  }).sort((a, b) => b.vinte - a.vinte || b.voto - a.voto).slice(0, quanti)
}
/** Probabilità di cattura (gen V, senza catture critiche). */
export function cattura(tasso: number, ps: number, ball: number, stato: number) { const a = ((3 - 2 * ps) / 3) * tasso * ball * stato; return a >= 255 ? 1 : Math.pow(a / 255, 0.75) }
