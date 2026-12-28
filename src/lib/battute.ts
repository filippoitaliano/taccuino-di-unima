// Dalla memoria del 3DS alla sceneggiatura: che cosa è cambiato in campo, un momento alla volta.
// Le scene durano più dei dati, quindi ogni momento va in coda e aspetta il suo turno: niente si perde e niente si accavalla.
import type { Lotta } from './diretta'
export type Campione = Lotta['mio'][number]
export interface Foto { mio: Campione | null; suo: Campione | null; gemelli: [number, number] }
export type Battuta =
  | { k: 'entra'; mio: boolean; c: Campione }
  | { k: 'esce'; mio: boolean }
  /** `mio`: chi colpisce. `c`: chi ha subito, com'è adesso. `forza`: quanta parte dei PS è andata via. */
  | { k: 'colpo'; mio: boolean; c: Campione; forza: number; ko: boolean }
  | { k: 'cura'; mio: boolean; c: Campione }
  | { k: 'livello'; mio: true; c: Campione }
export const fotografa = (l: Lotta): Foto => ({ mio: l.mio[0] ?? null, suo: l.suo[0] ?? null, gemelli: l.gemelli ?? [0, 0] })

export function battute(p: Foto | null, o: Foto): Battuta[] {
  const colpi: Battuta[] = [], poi: Battuta[] = []
  for (const mio of [false, true]) {
    const k = mio ? 'mio' : 'suo', a = p?.[k] ?? null, b = o[k], g = mio ? 0 : 1; if (!b) { if (a && a.ps > 0) poi.push({ k: 'esce', mio }); continue }
    const altro = !a || a.id !== b.id || p!.gemelli[g] !== o.gemelli[g], sale = mio && !altro && b.liv > a.liv
    if (altro || (!sale && (a.psMax !== b.psMax || a.liv !== b.liv))) { poi.push({ k: 'entra', mio, c: b }); continue }
    if (sale) poi.push({ k: 'livello', mio: true, c: b })
    else if (b.ps < a.ps) colpi.push({ k: 'colpo', mio: !mio, c: b, forza: Math.min(1, (a.ps - b.ps) / b.psMax), ko: !b.ps })
    else if (b.ps > a.ps) poi.push({ k: 'cura', mio, c: b })
  }
  return [...colpi, ...poi]
}
