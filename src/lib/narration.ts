// From the 3DS memory to the screenplay: what has changed on the field, one moment at a time.
// Scenes last longer than data, so every moment joins a queue and waits its turn: nothing is lost and nothing overlaps.
import type { Battle } from './live'
export type Champion = Battle['mine'][number]
/** Who holds the spots: the first one and, in a double battle, the second one. */
export interface Photo { mine: (Champion | null)[]; foe: (Champion | null)[]; twins: number[] }
/** `post`: 0 or 1, on the side of whoever comes in, goes out, is hit or healed. */
export type Beat = { spot: number } & (
  | { k: 'enter'; mine: boolean; c: Champion }
  | { k: 'esce'; mine: boolean }
  /** `mineSide`: which side the one hitting is on. `c`: who took it, as it is now. `strength`: what share of the HP has gone. */
  | { k: 'hit'; mine: boolean; c: Champion; strength: number; ko: boolean }
  | { k: 'heal'; mine: boolean; c: Champion }
  | { k: 'levelUp'; mine: true; c: Champion })
export const snapshot = (l: Battle): Photo => ({ mine: [l.mine[0] ?? null, l.mine[1] ?? null], foe: [l.foe[0] ?? null, l.foe[1] ?? null], twins: l.twins ?? [] })

export function beats(p: Photo | null, o: Photo): Beat[] {
  const hits: Beat[] = [], then: Beat[] = []
  for (const mine of [false, true]) for (const spot of [0, 1]) {
    const k = mine ? 'mine' : 'foe', a = p?.[k][spot] ?? null, b = o[k][spot] ?? null, g = spot * 2 + (mine ? 0 : 1); if (!b) { if (a && a.hp > 0) then.push({ k: 'esce', mine, spot }); continue }
    const other = !a || a.id !== b.id || (p!.twins[g] ?? 0) !== (o.twins[g] ?? 0), climbs = mine && !other && b.level > a.level
    if (other || (!climbs && (a.hpMax !== b.hpMax || a.level !== b.level))) { if (b.hp > 0) then.push({ k: 'enter', mine, spot, c: b }); else if (a && a.hp > 0) then.push({ k: 'esce', mine, spot }); continue }
    if (climbs) then.push({ k: 'levelUp', mine: true, spot, c: b })
    else if (b.hp < a.hp) hits.push({ k: 'hit', mine: !mine, spot, c: b, strength: Math.min(1, (a.hp - b.hp) / b.hpMax), ko: !b.hp })
    else if (b.hp > a.hp) then.push({ k: 'heal', mine, spot, c: b })
  }
  return [...hits, ...then]
}
