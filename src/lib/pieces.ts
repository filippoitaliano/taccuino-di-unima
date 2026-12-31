// The parts of the Black/White save the notebook needs: the same ones the 3DS module sends over the network (mod3ds/module/notebook.c).
export const PIECES = {
  bag: { start: 0x18400, len: 0x9c0 }, team: { start: 0x18e00, len: 0x534 }, person: { start: 0x19400, len: 0x68 }, position: { start: 0x19500, len: 0x9c }, events: { start: 0x20100, len: 0x3ec }, badges: { start: 0x21200, len: 0xec }, pokedex: { start: 0x21600, len: 0x4d4 },
} as const
/** Pieces that are big or rarely change: they arrive separately, without hurry. */
export const SLOW_PIECES = { boxes: { start: 0x00000, len: 0x18400 }, adventure: { start: 0x1d900, len: 0x5c }, dayCare: { start: 0x20e00, len: 0x1cc } } as const
export type SlowName = keyof typeof SLOW_PIECES
export type Slow = Partial<Record<SlowName, string>>
export type PieceName = keyof typeof PIECES
/** searching = no 3DS on the network; title = it is there, but no game is open; game = a game is running; lost = it was there and now it is silent. */
export type WaveState = 'searching' | 'title' | 'game' | 'lost' | 'taken'
/** What the bridge sends to the browser. The game data travels in base64, just as it sits in the DS memory. */
export interface Wave {
  state: WaveState; game: string; pieces: Record<PieceName, string> | null; liveData: string | null
  /** The 3DS time read as if it were UTC, minus that of the receiver. Only the browser knows the time zone: see offsetOf. */
  clock: { offset: number; certain: boolean } | null; addresses: string[]
}
/** Only the fields that change from `a` to `b`; of the pieces, only the different ones. */
export function difference(a: Wave, b: Wave): Partial<Wave> {
  const d: Record<string, unknown> = {}; for (const k of Object.keys(b) as (keyof Wave)[]) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) d[k] = b[k]
  if (a.pieces && b.pieces && d.pieces) d.pieces = Object.fromEntries(Object.entries(b.pieces).filter(([k, x]) => a.pieces![k as PieceName] !== x))
  return d as Partial<Wave>
}
export const mergeGeo = (a: Wave, d: Partial<Wave>): Wave => ({ ...a, ...d, pieces: d.pieces === undefined ? a.pieces : d.pieces && { ...a.pieces, ...d.pieces } })
/** How far the 3DS clock is ahead of this device, in milliseconds. Seen since power-on, or ahead, it is right. If it is behind instead, maybe it has only been asleep, and the local time holds. */
export function offsetOf(o: { offset: number; certain: boolean }, timezone = new Date().getTimezoneOffset()): number {
  const s = o.offset + timezone * 60000
  return Math.abs(s) < 90000 || (!o.certain && s < 0) ? 0 : Math.round(s / 1000) * 1000
}
