// Puts the game back together from the messages of the 3DS and passes it to the open notebooks (EventSource).
// Two things use it: the home bridge (bridge.ts, over UDP) and the site's live service (service.ts, over WebSocket).
import type { IncomingMessage, ServerResponse } from 'node:http'
import { difference, SLOW_PIECES, PIECES, type Slow, type SlowName, type PieceName, type Wave, type WaveState } from '../src/lib/pieces.ts'
import { speak, type Speak } from './first-names.ts'

export const HEADER = 20
const PAYLOAD = 896, WAVE = 1, PIECE = 2, LIVE = 3, HERE_IAM = 0x81, LIVE_SIZE = 224
const NAMES = Object.keys(PIECES) as PieceName[], SLOW = Object.keys(SLOW_PIECES) as SlowName[]
/** The console's clock: date and time at power-on (BCD, the way the DS writes them) plus the time gone by. With the lid closed the count stops. */
export interface Clock { startedAt: string; offset: number; certain: boolean }
export function readClock(b: Buffer, before: Clock | null, nowInGame = Date.now()): Clock | null {
  const n = (x: number) => (x >> 4) * 10 + (x & 15), [a, me, g, , h, mi, s] = [...b.subarray(0, 7)].map((x, i) => n(i === 4 ? x & 0x3f : x)); if (me < 1 || me > 12 || g < 1 || g > 31 || h > 23 || mi > 59 || s > 59 || a > 99) return before
  const startedAt = b.toString('hex', 0, 8), halves = b.readUInt32LE(8), offset = Date.UTC(2000 + a, me - 1, g, h, mi, s) + halves * 30000 - nowInGame, certain = halves < 6
  // The count can only fall behind, if the 3DS has slept: the furthest-ahead reading is the good one.
  return before?.startedAt === startedAt ? { startedAt, offset: Math.max(before.offset, offset), certain: before.certain || certain } : { startedAt, offset, certain }
}

/** “Here I am”; with `everything`, also “send me everything again”. */
export const hereIAm = (everything: boolean) => { const b = Buffer.alloc(HEADER); b.write('TUN1', 0, 'latin1'); b[4] = HERE_IAM; b[5] = everything ? 1 : 0; return b }

export function startReceiver({ notify = () => {}, addresses = () => [] }: { notify?: (t: string) => void; addresses?: () => string[] } = {}) {
  const listeners = new Set<(o: Wave) => void>(), slowListeners = new Set<(l: Slow) => void>(), threads = new Map<ServerResponse, Speak>()
  let state: WaveState = 'searching', game = '', liveData: string | null = null, now: Clock | null = null, time: NodeJS.Timeout | null = null, calmTimer: NodeJS.Timeout | null = null, lastSaid: Wave | null = null
  let data = new Map<PieceName, Buffer>(), slices = new Set<number>(), slowOnes = new Map<SlowName, { b: Buffer; have: Set<number> }>(), newOnes = new Set<SlowName>()
  const expected = NAMES.reduce((n, k) => n + Math.ceil(PIECES[k].len / PAYLOAD), 0), whole = () => slices.size === expected
  const wave = (): Wave => ({ state: state === 'game' && !whole() ? 'title' : state, game, pieces: whole() ? (Object.fromEntries(NAMES.map(k => [k, data.get(k)!.toString('base64')])) as Wave['pieces']) : null, liveData, clock: now && { offset: now.offset, certain: now.certain }, addresses: addresses() })
  // Only what has changed: while walking that is a few hundred bytes instead of nine thousand.
  const say = () => { if (time) return; time = setTimeout(() => { time = null; const o = wave(), t = lastSaid ? difference(lastSaid, o) : o, event = lastSaid ? 'change' : ''; lastSaid = o; for (const f of listeners) f(o); for (const [r, say] of threads) r.write(say(event, t)) }, 90) }
  /** The slow pieces already complete. With `only`, just those. */
  const slow = (only?: Set<SlowName>): Slow => Object.fromEntries([...slowOnes].filter(([k, x]) => (!only || only.has(k)) && x.have.size === Math.ceil(SLOW_PIECES[k].len / PAYLOAD)).map(([k, x]) => [k, x.b.toString('base64')]))
  const sendSlow = () => { if (calmTimer) return; calmTimer = setTimeout(() => { calmTimer = null; const l = slow(newOnes); if (!Object.keys(l).length) return; for (const k of Object.keys(l)) newOnes.delete(k as SlowName); for (const f of slowListeners) f(l); for (const [r, say] of threads) r.write(say('slow', l)) }, 1200) }
  const change = (s: WaveState) => { if (s !== state) { state = s; notify({ searching: 'Waiting for the 3DS…', title: 'The 3DS is on the network: open your save.', game: 'Live.', lost: 'The 3DS has stopped answering.', taken: '' }[s]); say() } }
  const forget = () => { data = new Map(); slices = new Set(); slowOnes = new Map(); newOnes = new Set(); liveData = null }
  const piece = (a: number, body: Buffer) => {
    const k = NAMES.find(n => a >= PIECES[n].start && a + body.length <= PIECES[n].start + PIECES[n].len)
    if (k) {
      if ((a - PIECES[k].start) % PAYLOAD) return false
      const b = data.get(k) ?? Buffer.alloc(PIECES[k].len), o = a - PIECES[k].start; data.set(k, b)
      if (!slices.has(a) || !b.subarray(o, o + body.length).equals(body)) { body.copy(b, o); slices.add(a); say() }
      return true
    }
    const l = SLOW.find(n => a >= SLOW_PIECES[n].start && a + body.length <= SLOW_PIECES[n].start + SLOW_PIECES[n].len); if (!l) return false
    const o = a - SLOW_PIECES[l].start; if (o % PAYLOAD || body.length !== Math.min(PAYLOAD, SLOW_PIECES[l].len - o)) return false
    const x = slowOnes.get(l) ?? { b: Buffer.alloc(SLOW_PIECES[l].len), have: new Set<number>() }; slowOnes.set(l, x)
    if (!x.have.has(a) || !x.b.subarray(o, o + body.length).equals(body)) { body.copy(x.b, o); x.have.add(a); newOnes.add(l); sendSlow() }
    return true
  }
  return {
    wave, slow, whole, change, state: () => state, amount: () => threads.size, /** A piece of the game, if all of it is already there. */ piece: (k: PieceName) => (whole() ? data.get(k)! : null),
    listen: (f: (o: Wave) => void) => { listeners.add(f); return () => listeners.delete(f) }, listenSlow: (f: (l: Slow) => void) => { slowListeners.add(f); return () => slowListeners.delete(f) },
    /** A message from the 3DS. `other`: it comes from a different console than before. Says what to answer: send everything again (true), nothing (false); `null` if the message is not ours. */
    receive(m: Buffer, other = false): boolean | null {
      if (m.length < HEADER || m.toString('latin1', 0, 4) !== 'TUN1' || m[4] < WAVE || m[4] > LIVE) return null
      const type = m[4], g = m.toString('latin1', 8, 12), body = m.subarray(HEADER); if (!/^IR[AB][A-Z]$/.test(g)) return null
      const fresh = other || g !== game; if (fresh) { forget(); game = g }
      if (m[5] !== 1) { if (state !== 'title') forget(); change('title'); return type === WAVE || fresh }
      if (type === PIECE) { if (piece(m.readUInt32LE(12), body)) change('game') }
      else { if (type === LIVE && body.length === LIVE_SIZE) { now = readClock(body.subarray(212), now); const v = body.toString('base64'); if (v !== liveData) { liveData = v; say() } } change('game') }
      return type === WAVE || fresh
    },
    /** Opens the line with a notebook. */
    open(q: IncomingMessage, r: ServerResponse, headers: Record<string, string> = {}, say: Speak = speak) {
      r.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', ...headers }); r.write('retry: 2000\n' + say('', wave()))
      if (state === 'game' || state === 'lost') r.write(say('slow', slow()))
      threads.set(r, say); q.on('close', () => threads.delete(r))
    },
    /** Keeps the lines awake: without traffic, whoever is in between would close them. */
    keepAlive() { for (const r of threads.keys()) r.write(': here\n\n') },
    close() { if (time) clearTimeout(time); if (calmTimer) clearTimeout(calmTimer); for (const r of threads.keys()) r.end(); threads.clear() },
  }
}
export type Receiver = ReturnType<typeof startReceiver>
