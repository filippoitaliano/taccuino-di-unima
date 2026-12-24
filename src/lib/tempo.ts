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
