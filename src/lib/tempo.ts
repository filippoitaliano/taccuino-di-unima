// L'orologio di Unima: le stagioni cambiano ogni mese vero, e con loro le ore di luce.
export type Momento = 'mattino' | 'giorno' | 'sera' | 'notte'
export const STAGIONI = ['Primavera', 'Estate', 'Autunno', 'Inverno'] as const
export const stagioneDi = (d: Date) => d.getMonth() % 4
// ore d'inizio di mattino, giorno, sera, notte per stagione
const ORE = [[5, 10, 17, 20], [4, 9, 19, 21], [6, 10, 18, 20], [7, 11, 17, 19]]
export function momentoDi(d: Date, s = stagioneDi(d)): Momento {
  const h = d.getHours(), [a, b, c, e] = ORE[s]
  return h >= a && h < b ? 'mattino' : h >= b && h < c ? 'giorno' : h >= c && h < e ? 'sera' : 'notte'
}
export const NOMI_MOMENTO: Record<Momento, string> = { mattino: 'Mattino', giorno: 'Giorno', sera: 'Sera', notte: 'Notte' }

// Il cielo del taccuino. Non è quello della cartuccia: è un'atmosfera, uguale per tutti a parità di luogo, giorno e ora.
export type Meteo = 'sereno' | 'nuvole' | 'pioggia' | 'temporale' | 'neve' | 'nebbia' | 'sabbia'
export const NOMI_METEO: Record<Meteo, string> = { sereno: 'Sereno', nuvole: 'Nuvole', pioggia: 'Pioggia', temporale: 'Temporale', neve: 'Neve', nebbia: 'Nebbia', sabbia: 'Tempesta di sabbia' }
/** Quanto il cielo si ingrigisce e quanta luce resta. */
export const GRIGIO: Record<Meteo, number> = { sereno: 0, nuvole: 0.42, pioggia: 0.68, temporale: 0.88, neve: 0.45, nebbia: 0.55, sabbia: 0.3 }
// probabilità su 100 per stagione, nell'ordine sereno, nuvole, pioggia, temporale, neve, nebbia
const CIELI = [[46, 22, 20, 4, 0, 8], [64, 16, 6, 12, 0, 2], [30, 26, 24, 6, 0, 14], [28, 24, 4, 0, 34, 10]], ORDINE: Meteo[] = ['sereno', 'nuvole', 'pioggia', 'temporale', 'neve', 'nebbia']
const DESERTI = new Set(['route-4', 'desert-resort'])
/** `vero`: siamo davvero lì, sul 3DS. Nel deserto la tempesta di sabbia non smette mai. */
export function meteoDi(luogo: string, stagione: number, d: Date, vero = false): Meteo {
  if (vero && DESERTI.has(luogo)) return 'sabbia'
  let h = 2166136261; for (const c of `${luogo}|${d.getFullYear()}-${d.getMonth()}-${d.getDate()}|${Math.floor(d.getHours() / 3)}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; const r = (h >>> 0) % 100
  if (DESERTI.has(luogo)) return r < 55 ? 'sabbia' : 'sereno'
  let s = 0; for (let i = 0; i < 6; i++) if (r < (s += CIELI[stagione][i])) return ORDINE[i]
  return 'sereno'
}
/** Che cosa cambia in lotta con questo tempo (quinta generazione). */
export const IN_LOTTA: Partial<Record<Meteo, string>> = {
  pioggia: 'In lotta la pioggia alza del 50% le mosse Acqua e dimezza quelle Fuoco. Tuono non sbaglia mai.',
  temporale: 'In lotta la pioggia alza del 50% le mosse Acqua e dimezza quelle Fuoco. Tuono non sbaglia mai.',
  neve: 'In lotta la grandine ferisce ogni turno chi non è di tipo Ghiaccio. Bora non sbaglia mai.',
  sabbia: 'In lotta la tempesta di sabbia ferisce ogni turno chi non è Roccia, Terra o Acciaio, e alza del 50% la Difesa Speciale dei tipi Roccia.',
}
