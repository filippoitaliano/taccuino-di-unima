// The real 3DS module with a real IP network (TUN), connecting to the service by itself: DNS, TCP, TLS 1.3 and WebSocket.
// Needs administrator rights, for the fake network card: sudo env "PATH=$PATH" BENCH=1 npx vitest run src/tests/line.test.ts
import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createSocket, type Socket } from 'node:dgram'
import { accessSync, constants, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:https'
import { networkInterfaces, tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'
import { startBridge } from '../../bridge/bridge'
import { startService, type Nearby } from '../../bridge/service'
import { addSlow, readWave, NOTHING_SLOW, type Live } from '../lib/live'
import { mergeGeo, type Slow, type Wave } from '../lib/pieces'

const where = (p: string) => new URL(p, import.meta.url).pathname, B = 0x0221bacc, PORT = 8443, sleeping = (ms: number) => new Promise(r => setTimeout(r, ms))
const folder = (() => {
  if (!process.env.BENCH || process.getuid?.() !== 0) return null
  try { accessSync('/dev/net/tun', constants.W_OK) } catch { return null }
  const d = mkdtempSync(join(tmpdir(), 'line-'))
  execFileSync('gcc', ['-m32', '-g', '-O1', '-Wall', '-Wextra', '-Werror', '-Wno-int-to-pointer-cast', '-fsanitize=undefined', '-fno-sanitize-recover', '-DSITE="live.test"', `-DSITE_PORT=${PORT}`, where('../../mod3ds/tests/bench.c'), '-o', join(d, 'bench')], { stdio: 'inherit' })
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', join(d, 'k.pem'), '-out', join(d, 'c.pem'), '-days', '2', '-subj', '/CN=live.test'], { stdio: 'ignore' })
  writeFileSync(join(d, 'white.sav'), gunzipSync(readFileSync(where('./samples/white.sav.gz')))); return d
})()

let q: ChildProcessWithoutNullStreams | null = null, dns: Socket | null = null, web: Server | null = null, service: ReturnType<typeof startService> | null = null, outside = ''
const dead = () => { if (q && (q.exitCode !== null || q.signalCode)) throw Error(`il banco si è chiuso: ${q.exitCode ?? q.signalCode} [${outside.trim()}]`) }
const off = () => new Promise<void>(ok => { if (!q || q.exitCode !== null || q.signalCode) return ok(); q.once('exit', () => ok()); q.kill('SIGKILL') })
afterAll(async () => { await off(); dns?.close(); service?.close(); web?.closeAllConnections(); web?.close(); if (folder) rmSync(folder, { recursive: true, force: true }) })
async function powerOn(envMap: Record<string, string> = {}) {
  await off(); outside = ''; const p = (q = spawn(join(folder!, 'bench'), ['IRAI', '0x' + B.toString(16), join(folder!, 'white.sav'), '127.0.0.1', '52607'], { env: { ...process.env, TUN: '1', ...envMap } })); p.stdin.on('error', () => {}); for (const x of [p.stdout, p.stderr]) x.on('data', t => { outside += t })
  for (let i = 0; i < 100 && !networkInterfaces().notebook0; i++) await sleeping(20)
  dns?.close(); const s = (dns = createSocket('udp4')); s.on('message', (m, from) => { // A name that points to another, then the address: the way Render does it.
    const n = m.indexOf(0, 12) + 5, r = Buffer.concat([m.subarray(0, n), Buffer.from([0xc0, 12, 0, 5, 0, 1, 0, 0, 0, 9, 0, 4, 1, 0x78, 0xc0, 12, 0xc0, 12, 0, 1, 0, 1, 0, 0, 0, 9, 0, 4, 10, 77, 0, 1])]); r[2] = 0x81; r[3] = 0x80; r[7] = 2; s.send(r, from.port, from.address)
  }); await new Promise<void>((ok, no) => { s.once('error', no); s.bind(53, '10.77.0.1', () => ok()) })
}
async function openService(options: Parameters<typeof startService>[0] = {}) {
  service?.close(); web?.closeAllConnections(); await new Promise<void>(ok => (web ? web.close(() => ok()) : ok()))
  service = startService({ secret: 'prova', sites: ['https://notebook.test'], ...options }); web = createServer({ key: readFileSync(join(folder!, 'k.pem')), cert: readFileSync(join(folder!, 'c.pem')), ca: readFileSync(join(folder!, 'c.pem')) }); service.attach(web as never)
  await new Promise<void>(ok => web!.listen(PORT, '0.0.0.0', ok))
}
const ask = (gone: string, headers: Record<string, string> = {}) => new Promise<{ state: number; headers: Record<string, unknown>; text: string }>((ok, no) => { import('node:https').then(({ get }) => get({ host: '127.0.0.1', port: PORT, path: gone, headers: headers, ca: readFileSync(join(folder!, 'c.pem')), servername: 'live.test' }, r => { let t = ''; r.on('data', x => { t += x }); r.on('end', () => ok({ state: r.statusCode!, headers: r.headers, text: t })) }).on('error', no)) })
const find = async (ms = 20000, yes = (v: Nearby) => !!v.name): Promise<Nearby> => { const t = Date.now(); for (;;) { const v = (JSON.parse((await ask('/nearby', { 'cf-connecting-ip': '10.77.0.2' })).text) as Nearby[])[0]; if (v && yes(v)) return v; dead(); if (Date.now() - t > ms) throw Error(`nessun 3DS dopo ${ms} ms [${outside.trim()}]`); await sleeping(50) } }
/** A notebook in the browser: it listens the way connect() does. */
async function notebook(key: string) {
  const { get } = await import('node:https'), x = { d: null as Live | null, l: NOTHING_SLOW, changes: 0, byte: 0, close: () => {} }; let o: Wave | null = null, rest = ''
  await new Promise<void>(ok => { const g = get({ host: '127.0.0.1', port: PORT, path: '/live?key=' + key, headers: { origin: 'https://notebook.test' }, ca: readFileSync(join(folder!, 'c.pem')), servername: 'live.test' }, r => { ok(); r.on('error', () => {}); r.on('data', t => {
    rest += t; x.byte += t.length; for (let i; (i = rest.indexOf('\n\n')) >= 0; rest = rest.slice(i + 2)) { const m = rest.slice(0, i), ev = /^event: (.*)$/m.exec(m)?.[1], data = /^data: (.*)$/m.exec(m)?.[1]; if (!data) continue; const j = JSON.parse(data); if (ev === 'slow') { x.l = addSlow(x.l, j as Slow); continue } if (ev === 'change') x.changes++; o = ev === 'change' ? mergeGeo(o!, j as Partial<Wave>) : (j as Wave); x.d = readWave(o, x.d ?? undefined) }
  }) }); g.on('error', () => {}); x.close = () => g.destroy() }); return x
}
const until = async (yes: () => boolean, ms = 15000) => { const t = Date.now(); while (!yes()) { dead(); if (Date.now() - t > ms) throw Error(`non è arrivato dopo ${ms} ms [${outside.trim()}]`); await sleeping(20) } }

describe.skipIf(!folder)('the 3DS connects to the site by itself', () => {
  it('finds the service, makes itself known and sends the whole game', { timeout: 60000 }, async () => {
    await openService(); await powerOn(); const v = await find(); expect(v).toMatchObject({ name: 'Zoè', game: 'IRAI', state: 'game' })
    const t = await notebook(v.key); await until(() => t.d?.state === 'game' && !!t.l.box); expect([t.d!.journey!.name, t.d!.journey!.team.length, t.l.box!.inside.length > 0]).toEqual(['Zoè', 6, true])
    const before = t.byte; q!.stdin.write(`write 0x${(B + 0x33d60).toString(16)} ${0x3e + (0 << 16)}\n`); await until(() => t.changes > 0); expect(t.byte - before).toBeLessThan(3000); t.close()
    // Only those in the same home can see it; from outside, name and number are needed.
    expect((await ask('/nearby', { 'cf-connecting-ip': '9.9.9.9' })).text).toBe('[]'); expect((await ask('/nearby', { origin: 'https://other.site' })).state).toBe(403); expect((await ask('/nearby', { origin: 'https://notebook.test' })).headers['access-control-allow-origin']).toBe('https://notebook.test')
    const id = t.d!.journey!.tid & 0xffff; expect(JSON.parse((await ask(`/find?name=zo%C3%A8&id=${id}`, { 'cf-connecting-ip': '9.9.9.9' })).text)).toMatchObject([{ key: v.key }]); expect((await ask(`/find?name=Altro&id=${id}`, { 'cf-connecting-ip': '9.9.9.9' })).text).toBe('[]')
    for (let i = 0; i < 9; i++) await ask('/find?name=a&id=1', { 'cf-connecting-ip': '9.9.9.9' }); expect((await ask('/find?name=a&id=1', { 'cf-connecting-ip': '9.9.9.9' })).state).toBe(429)
  })
  it('if the service restarts, it reconnects with the same key', { timeout: 60000 }, async () => {
    const before = await find(); await openService(); const v = await find(30000); expect(v.key).toBe(before.key)
  })
  it('copes with lost packets, and with the little time a busy game leaves it', { timeout: 90000 }, async () => {
    await openService(); await powerOn({ DROP: '9', MASKED: '1' }); const v = await find(60000), t = await notebook(v.key); await until(() => t.d?.state === 'game'); expect(t.d!.journey!.name).toBe('Zoè'); t.close()
  })
  it('if the bridge comes on at home, the game goes there; when it goes off, it returns to the site', { timeout: 90000 }, async () => {
    await openService(); await powerOn(); await find(); const p = startBridge({ door: 52607, address: '127.0.0.1', heartbeat: 500 }); await p.ready
    try { await until(() => p.wave().state === 'game', 20000); await until(() => outside !== '' || true); let v: Nearby[] = [{} as Nearby]; for (let i = 0; i < 100 && v.length; i++) { v = JSON.parse((await ask('/nearby', { 'cf-connecting-ip': '10.77.0.2' })).text); await sleeping(50) } expect(v).toEqual([]) } finally { p.close() }
    await find(40000)
  })
})
