// The live feed on the real site: the 3DS connects here by itself (encrypted WebSocket, mod3ds/module/line.h) and the notebook, wherever it is open, listens.
// Runs on Render as a free service: node bridge/service.ts. It writes nothing to disk: if it restarts, the 3DS sends everything again.
import { createHmac, randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { pathToFileURL } from 'node:url'
import { WebSocketServer, type WebSocket } from 'ws'
import { startReceiver, hereIAm, type Receiver } from './receiver.ts'
import { nearbyOld, speakOld } from './first-names.ts'

interface Channel { r: Receiver; console: WebSocket | null; ip: string; wasSeen: number }
/** A connected 3DS, as seen by whoever has to recognise it. */
export interface Nearby { key: string; state: string; game: string; name: string | null; hours: number; minutes: number }
interface Options { secret?: string; sites?: string[]; silence?: number; forget?: number; notify?: (t: string) => void }
/** What the pages opened before the change to English ask for. */
const FIRST_PATHS: Record<string, string> = { '/salute': '/health', '/vicini': '/nearby', '/cerca': '/find', '/diretta': '/live' }
const MAX_CHANNELS = 100, MAX_THREADS = 8, MAX_3DS_PER_IP = 6, AT_HOME = /^http:\/\/(localhost|127\.0\.0\.1|10\.[\d.]+|192\.168\.[\d.]+|172\.(1[6-9]|2\d|3[01])\.[\d.]+)(:\d+)?$/

export function startService({ secret = randomBytes(16).toString('hex'), sites = [], silence = 20000, forget = 600000, notify = () => {} }: Options = {}) {
  const channels = new Map<string, Channel>(), trials = new Map<string, number>(), door = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false })
  // From the name of the 3DS to the key for listening to it: knowing one does not give away the other.
  const keyOf = (name: string) => createHmac('sha256', secret).update(name).digest('hex').slice(0, 32)
  // Cloudflare, in front of Render, says where the request really comes from.
  const ipOf = (q: IncomingMessage) => { const x = q.headers['cf-connecting-ip'] ?? q.headers['x-forwarded-for']; return ((Array.isArray(x) ? x[0] : x)?.split(',')[0].trim() || q.socket.remoteAddress || '').replace(/^::ffff:/, '') }
  const channel = (key: string): Channel | null => {
    const c = channels.get(key); if (c) return c; if (channels.size >= MAX_CHANNELS) return null
    const n: Channel = { r: startReceiver({ notify: t => t && notify(`${key.slice(0, 6)}  ${t}`) }), console: null, ip: '', wasSeen: Date.now() }; channels.set(key, n); return n
  }
  const sheetOf = (key: string, c: Channel): Nearby => {
    const p = c.r.piece('person'); let name: string | null = null
    if (p) { name = ''; for (let i = 0; i < 8; i++) { const x = p.readUInt16LE(4 + i * 2); if (x === 0xffff) break; name += String.fromCharCode(x) } }
    return { key, state: c.r.wave().state, game: c.r.wave().game, name, hours: p?.readUInt16LE(0x24) ?? 0, minutes: p?.[0x26] ?? 0 }
  }
  const alive = () => [...channels].filter(([, c]) => c.console)

  function request(q: IncomingMessage, r: ServerResponse) {
    const u = new URL(q.url ?? '/', 'http://here'), old = Object.hasOwn(FIRST_PATHS, u.pathname), path = old ? FIRST_PATHS[u.pathname] : u.pathname, asked = (k: string, first: string) => u.searchParams.get(old ? first : k) ?? '', sheets = (l: [string, Channel][]) => l.map(([k, c]) => sheetOf(k, c)), from = q.headers.origin, friendly = !from || sites.includes(from) || AT_HOME.test(from), headers: Record<string, string> = { 'Cache-Control': 'no-store', Vary: 'Origin', 'X-Robots-Tag': 'noindex', ...(from && friendly ? { 'Access-Control-Allow-Origin': from } : {}) }
    const say = (n: number, x: unknown) => { r.writeHead(n, { 'Content-Type': 'application/json; charset=utf-8', ...headers }).end(JSON.stringify(x)) }
    const tell = (l: Nearby[]) => (old ? l.map(nearbyOld) : l)
    if (q.method !== 'GET') return say(405, { error: 'Read only.' })
    if (path === '/' || path === '/health') return say(200, { service: 'Unova Notebook live feed' })
    if (!friendly) return say(403, { error: 'This service only answers its own notebook.' })
    if (path === '/nearby') { const ip = ipOf(q); return say(200, tell(sheets(alive().filter(([, c]) => c.ip === ip)))) }
    if (path === '/find') { // From another network: name and ID number, as they appear on the Trainer Card.
      const ip = ipOf(q), n = (trials.get(ip) ?? 0) + 1; trials.set(ip, n); if (n > 10) return say(429, { error: 'Too many attempts: wait a minute.' })
      const name = asked('name', 'nome').trim().toLowerCase(), id = Number(u.searchParams.get('id') || NaN); if (!name || !Number.isInteger(id)) return say(400, { error: 'A name and an ID number are needed.' })
      return say(200, tell(sheets(alive().filter(([, c]) => c.r.piece('person')?.readUInt16LE(0x14) === id)).filter(x => x.name?.toLowerCase() === name)))
    }
    if (path === '/live') {
      const k = asked('key', 'chiave'); if (!/^[0-9a-f]{32}$/.test(k)) return say(400, { error: 'The key is missing.' })
      const c = channel(k); if (!c || c.r.amount() >= MAX_THREADS) return say(503, { error: 'Too many connections.' })
      c.wasSeen = Date.now(); q.on('close', () => { c.wasSeen = Date.now() }); return c.r.open(q, r, headers, old ? speakOld : undefined)
    }
    say(404, { error: 'Nothing here.' })
  }

  function welcome(ws: WebSocket, name: string, ip: string) {
    const key = keyOf(name), c = channel(key); if (!c) return ws.close(1013)
    c.console?.terminate(); c.console = ws; c.ip = ip; c.wasSeen = Date.now(); notify(`${key.slice(0, 6)}  A 3DS connected.`)
    ws.on('message', (m, binary) => {
      if (!binary || c.console !== ws) return
      const x = c.r.receive(m as Buffer); if (x === null) return ws.close(1008); c.wasSeen = Date.now(); if (x) ws.send(hereIAm(true))
    })
    ws.on('error', () => {}); ws.on('close', () => { if (c.console !== ws) return; c.console = null; if (c.r.state() !== 'searching') c.r.change('lost') })
  }
  const turn = setInterval(() => {
    const t = Date.now()
    for (const [k, c] of channels) {
      if (c.console && t - c.wasSeen > silence) { c.console.terminate(); continue }
      if (!c.console && !c.r.amount() && t - c.wasSeen > forget) { c.r.close(); channels.delete(k) }
    }
  }, Math.min(5000, silence)), life = setInterval(() => { for (const c of channels.values()) c.r.keepAlive() }, 15000), everyMinute = setInterval(() => trials.clear(), 60000)
  for (const x of [turn, life, everyMinute]) x.unref()

  return {
    keyOf, request,
    /** Puts the service on a web server, encrypted or not. */
    attach(s: Server) {
      s.on('request', request); s.on('upgrade', (q, grip, head) => {
        const name = /^\/3ds\/([0-9a-f]{32})$/.exec(q.url ?? '')?.[1], ip = ipOf(q); grip.on('error', () => {})
        if (!name || alive().filter(([k, c]) => c.ip === ip && k !== keyOf(name)).length >= MAX_3DS_PER_IP) return void grip.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
        door.handleUpgrade(q, grip, head, ws => welcome(ws, name, ip))
      })
    },
    close() { for (const x of [turn, life, everyMinute]) clearInterval(x); for (const c of channels.values()) { c.console?.terminate(); c.r.close() } channels.clear(); door.close() },
  }
}

export function main() {
  const s = createServer(), x = startService({ secret: process.env.SEGRETO, sites: (process.env.SITI ?? '').split(',').filter(Boolean), notify: t => console.log(t) }), door = Number(process.env.PORT) || 10000
  x.attach(s); s.listen(door, '0.0.0.0', () => console.log(`The live feed is listening on port ${door}.`))
  process.on('SIGTERM', () => { x.close(); s.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref() })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
