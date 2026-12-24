// Prova di una lotta: turni simulati con i danni medi. Niente strumenti, mosse di stato, colpi critici o cambi volontari.
import { specie } from './dati'
import { efficacia, migliore, statistiche, type Combattente } from './lotta'
import { MOSSE } from './dati'

export type Evento =
  | { k: 'entra'; mio: boolean; i: number }
  | { k: 'colpo'; mio: boolean; i: number; j: number; mossa: number; d: number; ps: number; eff: number }
  | { k: 'ko'; mio: boolean; i: number }
  | { k: 'fine'; vince: boolean | null; restano: number }
const velocita = (c: Combattente) => (c.st ?? statistiche(specie(c.id), c.liv, typeof c.iv === 'number' ? c.iv : undefined))[5]
/** Chi mandare contro l'avversario in campo, visti i PS rimasti a entrambi. */
export function scelto(mia: Combattente[], ps: number[], n: Combattente, psN: number) {
  let best = -1, voto = -Infinity
  mia.forEach((c, i) => { if (ps[i] <= 0) return; const a = migliore(c, n).d, b = migliore(n, c).d, ca = a > 0 ? Math.ceil(psN / a) : 99, cb = b > 0 ? Math.ceil(ps[i] / b) : 99, primo = velocita(c) >= velocita(n), v = (ca < cb || (ca === cb && primo) ? 100 : 0) - ca * 6 + Math.min(cb, 8) * 3; if (v > voto) { voto = v; best = i } })
  return best
}
export function simula(mia: Combattente[], sua: Combattente[]): Evento[] {
  const ev: Evento[] = [], ps = [mia.map(() => 100), sua.map(() => 100)]; if (!mia.length || !sua.length) return ev
  let j = 0, i = scelto(mia, ps[0], sua[0], 100); ev.push({ k: 'entra', mio: false, i: 0 }, { k: 'entra', mio: true, i })
  const fine = (vince: boolean | null) => { ev.push({ k: 'fine', vince, restano: ps[0].filter(x => x > 0).length }); return ev }
  for (let turno = 0; turno < 120; turno++) {
    const a = mia[i], b = sua[j], prima = velocita(a) >= velocita(b); let mosso = false
    for (const mio of prima ? [true, false] : [false, true]) {
      const chi = mio ? a : b, altro = mio ? b : a, x = migliore(chi, altro), p = ps[mio ? 1 : 0], q = mio ? j : i
      if (ps[mio ? 0 : 1][mio ? i : j] <= 0 || x.d <= 0) continue
      mosso = true; p[q] = Math.max(0, p[q] - x.d); if (p[q] < 0.5) p[q] = 0
      ev.push({ k: 'colpo', mio, i: mio ? i : j, j: q, mossa: x.mossa, d: x.d, ps: p[q], eff: x.mossa ? efficacia(MOSSE[x.mossa][1], specie(altro.id).t) : 1 })
      if (p[q] <= 0) { ev.push({ k: 'ko', mio: !mio, i: q }); break }
    }
    if (!mosso) { const alt = mia.findIndex((c, k) => ps[0][k] > 0 && migliore(c, b).d > 0); if (alt < 0) return fine(null); i = alt; ev.push({ k: 'entra', mio: true, i }); continue }
    if (ps[1][j] <= 0) { if (++j >= sua.length) return fine(true); ev.push({ k: 'entra', mio: false, i: j }) }
    if (ps[0][i] <= 0) { i = scelto(mia, ps[0], sua[j], ps[1][j]); if (i < 0) return fine(false); ev.push({ k: 'entra', mio: true, i }) }
  }
  return fine(null)
}
