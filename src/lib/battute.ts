// Dalla memoria del 3DS alla sceneggiatura: che cosa è cambiato in campo, un momento alla volta.
// Le scene durano più dei dati, quindi ogni momento va in coda e aspetta il suo turno: niente si perde e niente si accavalla.
import type { Lotta } from './diretta'
export type Campione = Lotta['mio'][number]
/** Chi occupa i posti: il primo e, se si lotta in doppio, il secondo. */
export interface Foto { mio: (Campione | null)[]; suo: (Campione | null)[]; gemelli: number[] }
/** `posto`: 0 o 1, dalla parte di chi entra, esce, viene colpito o curato. */
export type Battuta = { posto: number } & (
  | { k: 'entra'; mio: boolean; c: Campione }
  | { k: 'esce'; mio: boolean }
  /** `mio`: da che parte sta chi colpisce. `c`: chi ha subito, com'è adesso. `forza`: quanta parte dei PS è andata via. */
  | { k: 'colpo'; mio: boolean; c: Campione; forza: number; ko: boolean }
  | { k: 'cura'; mio: boolean; c: Campione }
  | { k: 'livello'; mio: true; c: Campione })
export const fotografa = (l: Lotta): Foto => ({ mio: [l.mio[0] ?? null, l.mio[1] ?? null], suo: [l.suo[0] ?? null, l.suo[1] ?? null], gemelli: l.gemelli ?? [] })

export function battute(p: Foto | null, o: Foto): Battuta[] {
  const colpi: Battuta[] = [], poi: Battuta[] = []
  for (const mio of [false, true]) for (const posto of [0, 1]) {
    const k = mio ? 'mio' : 'suo', a = p?.[k][posto] ?? null, b = o[k][posto] ?? null, g = posto * 2 + (mio ? 0 : 1); if (!b) { if (a && a.ps > 0) poi.push({ k: 'esce', mio, posto }); continue }
    const altro = !a || a.id !== b.id || (p!.gemelli[g] ?? 0) !== (o.gemelli[g] ?? 0), sale = mio && !altro && b.liv > a.liv
    if (altro || (!sale && (a.psMax !== b.psMax || a.liv !== b.liv))) { if (b.ps > 0) poi.push({ k: 'entra', mio, posto, c: b }); else if (a && a.ps > 0) poi.push({ k: 'esce', mio, posto }); continue }
    if (sale) poi.push({ k: 'livello', mio: true, posto, c: b })
    else if (b.ps < a.ps) colpi.push({ k: 'colpo', mio: !mio, posto, c: b, forza: Math.min(1, (a.ps - b.ps) / b.psMax), ko: !b.ps })
    else if (b.ps > a.ps) poi.push({ k: 'cura', mio, posto, c: b })
  }
  return [...colpi, ...poi]
}
