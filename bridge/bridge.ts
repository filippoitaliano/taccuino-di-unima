// The bridge: receives the game from the 3DS (UDP, home network) and passes it to the notebook open in the browser (EventSource).
// A browser cannot receive UDP: that is why a computer must be on, running “npm run play” or “npm run dev”.
import { createSocket } from 'node:dgram'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { networkInterfaces } from 'node:os'
import type { Plugin } from 'vite'
import { startReceiver, hereIAm, HEADER } from './receiver.ts'

export const PORT = 52533

interface Options { door?: number; address?: string; heartbeat?: number; silence?: number; notify?: (t: string) => void }

export function startBridge({ door = PORT, address = '0.0.0.0', heartbeat = 4000, silence = 9000, notify = () => {} }: Options = {}) {
  let where: { ip: string; door: number } | null = null, heard = 0, webPort = 0
  const sock = createSocket({ type: 'udp4', reuseAddr: false })
  const addresses = () => (webPort ? Object.values(networkInterfaces()).flat().filter(x => x && x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254.')).map(x => `http://${x!.address}:${webPort}`) : [])
  const c = startReceiver({ notify, addresses }), reply = (everything: boolean) => { if (where) sock.send(hereIAm(everything), where.door, where.ip, () => {}) }
  sock.on('message', (m, from) => {
    if (m.length < HEADER) return
    const r = c.receive(m, !!where && (where.ip !== from.address || where.door !== from.port)); if (r === null) return
    where = { ip: from.address, door: from.port }; heard = Date.now(); if (r) reply(true)
  })
  sock.on('error', e => { c.change('taken'); notify((e as NodeJS.ErrnoException).code === 'EADDRINUSE' ? 'The bridge is already open in another window: close that one and try again.' : 'The bridge can’t start: ' + e.message); try { sock.close() } catch { /* already closed */ } })
  sock.bind(door, address)
  const pulse = setInterval(() => { if (!where) return; if (Date.now() - heard > silence) { if (c.state() === 'game' || c.state() === 'title') c.change('lost'); return } reply(c.state() === 'game' && !c.whole()) }, heartbeat); pulse.unref()
  const life = setInterval(c.keepAlive, 15000); life.unref()
  return {
    wave: c.wave, slow: c.slow, listen: c.listen, listenSlow: c.listenSlow, /** True when listening, false if it could not start. */ ready: new Promise<boolean>(ok => { sock.once('listening', () => ok(true)); sock.once('error', () => ok(false)) }),
    /** Answers the notebook's requests. Returns false if the request is not for the bridge. */
    handle(q: IncomingMessage, r: ServerResponse): boolean {
      if (q.url?.split('?')[0] !== '/live') return false
      if (q.method !== 'GET') { r.writeHead(405).end(); return true }
      webPort = q.socket.localPort ?? 0; c.open(q, r); return true
    },
    close() { clearInterval(pulse); clearInterval(life); c.close(); try { sock.close() } catch { /* already closed */ } },
  }
}
/** The bridge inside Vite: it opens by itself with “npm run dev” and “npm run play”. */
export function bridge3ds(): Plugin {
  const open = (s: { middlewares: { use: (f: (q: IncomingMessage, r: ServerResponse, n: () => void) => void) => unknown }; httpServer: { on: (e: 'close', f: () => void) => unknown } | null }) => {
    if (process.env.VITEST) return
    const p = startBridge({ notify: t => console.log('  3DS  ' + t) }); s.middlewares.use((q, r, n) => { if (!p.handle(q, r)) n() }); s.httpServer?.on('close', () => p.close())
  }
  return { name: 'bridge-3ds', configureServer: s => open(s as never), configurePreviewServer: s => open(s as never) }
}
