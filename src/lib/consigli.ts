// Che cosa conviene fare contro chi si ha davanti. Serve alla scheda della diretta e alla scena dal vivo.
import { luogo } from '../data/luoghi'
import { SFIDE, squadraDi, type Sfida } from '../data/sfide'
import { palline, type Lancio } from './borsa'
import { abitanti, specie, UNICI } from './dati'
import type { InCampo } from './diretta'
import { migliore, mosseConsigliate } from './lotta'
import type { Creatura, Partita5 } from './gen5'

/** Se quel Pokémon vive proprio lì, può essere selvatico. */
/** Con `liv` conta anche il livello: chi è fuori misura per quel posto viaggia con un allenatore. */
export const vive = (id: number, loc: string | null, stagione: number, m: number, liv?: number) => !!loc && (abitanti(loc, 30, stagione).some(x => x.id === id && (liv === undefined || (liv >= x.a && liv <= x.b))) || UNICI.some(u => u[0] === id && u[1] === loc && u[2] <= m))
export interface Colpo { c: Creatura; mossa: number; colpi: number }
/** I colpi che lo stendono prima, uno per compagno. */
export function colpiMigliori(n: InCampo, squadra: Creatura[], quanti = 3): Colpo[] {
  const lui = { id: n.id, liv: n.liv, mosse: mosseConsigliate(n.id, n.liv) }, resta = n.psMax ? (n.ps / n.psMax) * 100 : 0
  return squadra.filter(c => c.ps > 0 && !c.uovo && c.mosse.length).map(c => { const b = migliore({ id: c.id, liv: c.liv, mosse: c.mosse }, lui); return { c, mossa: b.mossa, d: b.d, colpi: b.d > 0 ? Math.max(1, Math.ceil(resta / b.d)) : Infinity } }).filter(x => x.colpi < Infinity).sort((a, b) => a.colpi - b.colpi || b.d - a.d).slice(0, quanti)
}
/** Le Ball della borsa, dalla più adatta a chi hai davanti. */
export function ballPer(n: InCampo, p: Partita5, loc: string, momento: string): { preso: boolean; v: Lancio[]; velox?: Lancio } {
  const preso = p.presi.includes(n.id), l = palline(p.borsa, n, { preso, buio: momento === 'notte' || luogo(loc).k === 'grotta' }); return { preso, v: l.filter(x => !x.primo).slice(0, 3), velox: l.find(x => x.primo) }
}
/** Riconosce capipalestra e rivali da chi mandano in campo. Solo quando li hai già davanti: niente anticipazioni. */
export function chiSfida(n: { id: number; liv: number }, loc: string | null, m: number, starter: string): Sfida | null {
  return SFIDE.find(x => x.luogo === loc && x.m <= m + 1 && (!x.starter || x.starter === starter) && squadraDi(x.id).some(([id, liv]) => id === n.id && liv === n.liv)) ?? null
}
/** Il nome che gli hai dato, o quello della specie. */
export const chiamalo = (c: { nome: string; id: number }) => c.nome || specie(c.id).n
