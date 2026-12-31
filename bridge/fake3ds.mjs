// A fake 3DS, to see the live feed without installing anything: “npm run fake3ds” in a second terminal, while “npm run dev” is running.
// It tells a short made-up adventure starting from the test game in src/tests/samples.
import { createSocket } from 'node:dgram'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const PORT = +(process.env.DS_PORT ?? 52533), PAYLOAD = 896, LIVE_SIZE = 224
export const PARTS = [[0x18400, 0x9c0], [0x19400, 0x68], [0x18e00, 0x534], [0x19500, 0x9c], [0x21200, 0xec], [0x20100, 0x3ec], [0x21600, 0x4d4], [0x1d900, 0x5c], [0x20e00, 0x1cc], [0, 0x18400]]
export function fakeDs({ door = PORT, bridge = '127.0.0.1', step = 12, site = '' } = {}) {
  const ram = gunzipSync(readFileSync(new URL('../src/tests/samples/white.sav.gz', import.meta.url))).subarray(0, 0x24000), sock = createSocket('udp4'), liveData = Buffer.alloc(LIVE_SIZE); let isOpen = true, seq = 0, tail = [], silent = false
  const send = (type, a, body = Buffer.alloc(0)) => { if (silent) return; const t = Buffer.alloc(20); t.write('TUN1', 0, 'latin1'); t[4] = type; t[5] = isOpen ? 1 : 0; t.writeUInt16LE(seq++ & 0xffff, 6); t.write('IRAI', 8, 'latin1'); t.writeUInt32LE(a, 12); const b = Buffer.concat([t, body]); if (!site) sock.send(b, door, bridge, () => {}); else if (thread.readyState === 1) thread.send(b) }
  // With `site` it connects to the live service, as the real module does when there is no bridge at home.
  const thread = site ? new WebSocket(`${site.replace(/^http/, 'ws')}/3ds/${randomBytes(16).toString('hex')}`) : null, hear = m => { if (m.toString('latin1', 0, 4) === 'TUN1' && m[4] === 0x81 && m[5] & 1 && isOpen) { tail = []; for (const [i] of PARTS) piece(i); sendLive() } }
  if (thread) { thread.binaryType = 'arraybuffer'; thread.onopen = () => send(1, 0); thread.onmessage = e => hear(Buffer.from(e.data)); thread.onerror = () => console.log('The service isn’t answering: ' + site) }
  /** The console's clock: switched on `minutes` ago, normally right now. */
  const clock = (d = new Date(), halves = 0) => { const n = x => Math.floor(x / 10) * 16 + (x % 10); Buffer.from([n(d.getFullYear() % 100), n(d.getMonth() + 1), n(d.getDate()), d.getDay(), n(d.getHours()), n(d.getMinutes()), n(d.getSeconds()), 0]).copy(liveData, 212); liveData.writeUInt32LE(halves, 220) }; clock()
  const piece = start => { const p = PARTS.find(x => x[0] === start); for (let i = 0; i < p[1]; i += PAYLOAD) tail.push([2, start + i, () => ram.subarray(start + i, start + Math.min(p[1], i + PAYLOAD))]) }, sendLive = () => tail.push([3, 0, () => liveData])
  sock.on('message', hear)
  const t = setInterval(() => { const x = tail.shift(); if (x) send(x[0], x[1], Buffer.from(x[2]())) }, step), b = setInterval(() => (isOpen ? sendLive() : send(1, 0)), 1500); send(1, 0)
  return {
    ram, liveData, piece, sendLive, sock, clock,
    /** Changes how many you have of an item already in the bag. */
    item(id, n) { for (let o = 0x18400; o < 0x18d98; o += 4) if (ram.readUInt16LE(o) === id) { ram.writeUInt16LE(n, o + 2); piece(0x18400) } },
    title(x) { isOpen = !x; tail = []; send(1, 0) }, hush(x) { silent = x },
    map(n) { liveData.writeUInt16LE(n, 0); sendLive() }, badges(n) { ram[0x21204] = (1 << n) - 1; piece(0x21200) },
    /** sides: for each side of the battle, [species, hp, maxHp, level] of whoever is in front. */
    battle(sides, isDouble = 0) { liveData.fill(0, 2, 212); liveData[2] = isDouble; sides.forEach((l, i) => { const o = 4 + i * 52; liveData[o] = l.length; l.forEach(([id, hp, max, level], k) => { const q = o + 4 + k * 16; liveData.writeUInt16LE(id, q); liveData.writeUInt16LE(max, q + 2); liveData.writeUInt16LE(hp, q + 4); liveData.writeUInt32LE(level, q + 12) }) }); sendLive() },
    close() { clearInterval(t); clearInterval(b); thread?.close(); try { sock.close() } catch { /* already closed */ } },
  }
}
if (process.argv[1]?.endsWith('fake3ds.mjs')) {
  const d = fakeDs({ site: process.argv[2] ?? '' }), after = s => new Promise(ok => setTimeout(ok, s * 1000)), mine = (hp = 11) => [[499, hp, 103, 31]]; d.badges(3); d.map(28)
  console.log('A fake 3DS is playing. Look at “From the 3DS” in the notebook. Ctrl+C to stop.')
  for (;;) {
    d.badges(3); d.map(326); await after(6); d.map(157); await after(4)
    for (const hp of [62, 40, 17]) { d.battle([mine(hp === 62 ? 11 : 8), [[554, hp, 62, 21]]]); await after(3) } d.battle([]); await after(4)
    d.map(62); await after(6); d.map(63); await after(3)
    for (const hp of [80, 55, 21, 0]) { d.battle([mine(hp === 80 ? 11 : 6), [[523, hp, 80, 27]]]); await after(3) } d.battle([]); d.badges(4); await after(14)
  }
}
