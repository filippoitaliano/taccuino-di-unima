import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'
import { startBridge } from '../../bridge/bridge'
import { readClock } from '../../bridge/receiver'
import { fakeDs } from '../../bridge/fake3ds.mjs'
import { addSlow, merge, readBattle, readWave, NOTHING_SLOW, whatsNew, type Live } from '../lib/live'
import { offsetOf, type Wave } from '../lib/pieces'
import { EMPTY } from '../lib/state'

const where = (p: string) => new URL(p, import.meta.url).pathname, CLEANUP: (() => void)[] = []; afterAll(() => CLEANUP.forEach(f => f()))
type Bridge = ReturnType<typeof startBridge>
/** Waits until the live feed says something. */
let note = () => '' // What the fake DS has to say, if a test fails.
const until = (p: Bridge, ok: (d: Live) => boolean, ms = 6000) => new Promise<Live>((yes, no) => { let d = readWave(p.wave()); if (ok(d)) return yes(d); const gone = p.listen((o: Wave) => { d = readWave(o, d); if (ok(d)) { clearTimeout(t); gone(); yes(d) } }), t = setTimeout(() => { gone(); no(Error('non è arrivato: ' + note() + ' ' + JSON.stringify({ ...d, journey: d.journey && { m: d.journey.badges, hp: d.journey.team.map(x => x.hp) } }))) }, ms) })

describe('bridge and live feed, with a fake 3DS', () => {
  it('follows a game from the title to the badge, and notices when the 3DS goes silent', async () => {
    const p = startBridge({ door: 52601, address: '127.0.0.1', heartbeat: 150, silence: 700 }); await p.ready; const ds = fakeDs({ door: 52601, step: 3 }); CLEANUP.push(() => { ds.close(); p.close() })
    ds.map(28); const a = await until(p, d => d.state === 'game' && d.place === 'castelia-city'); expect([a.journey!.name, a.journey!.team.length, a.battle]).toEqual(['Zoè', 6, null])
    ds.battle([[[499, 7, 103, 31], [520, 78, 78, 28]], [[554, 40, 62, 21], [551, 50, 50, 20]]]); const b = await until(p, d => !!d.battle); expect(b.battle).toEqual({ mine: [{ id: 499, hp: 7, hpMax: 103, level: 31 }], foe: [{ id: 554, hp: 40, hpMax: 62, level: 21 }], only: false, alive: 2, manyOf: false, maybe: { mine: [{ id: 520, hp: 78, hpMax: 78, level: 28 }], foe: [{ id: 551, hp: 50, hpMax: 50, level: 20 }] } }); expect(b.journey!.team[0].hp).toBe(7) // whoever is on the bench is kept aside
    ds.liveData[2] = 1; const v = new Uint8Array(ds.liveData), sq = b.journey!.team, englishName = readBattle(v, sq)!, italianGame = readBattle(v, sq, false)! // double battles: in English it is known, elsewhere the player is asked
    expect([englishName.foe.map(x => x.id), englishName.mine.length, englishName.maybe]).toEqual([[554, 551], 2, undefined]); expect([italianGame.foe.map(x => x.id), italianGame.mine.length, italianGame.maybe!.foe.map(x => x.id)]).toEqual([[554], 1, [551]])
    ds.battle([[[499, 7, 103, 31]], [[554, 40, 62, 21]], [[520, 78, 78, 28]], [[551, 50, 50, 20]]]); const q = await until(p, d => d.battle?.foe.length === 2); expect([q.battle!.foe.map(x => x.id), q.battle!.mine.map(x => x.id), q.battle!.maybe, q.battle!.friendly]).toEqual([[554, 551], [499, 520], undefined, true]) // two trainers: each has their own side, in every language
    ds.battle([[[1, 7, 103, 31]], [[554, 40, 62, 21]]]); expect((await until(p, d => !d.battle)).state).toBe('game') // old memory: the one in front is not one of ours
    ds.badges(4); expect((await until(p, d => d.journey?.badges === 15)).journey!.badges).toBe(15)
    ds.title(true); await until(p, d => d.state === 'title'); ds.title(false); await until(p, d => d.state === 'game'); ds.hush(true); const z = await until(p, d => d.state === 'lost'); expect(z.bridge).toBe(true); ds.hush(false); await until(p, d => d.state === 'game')
  })
  it('follows the bag and the clock of the console', async () => {
    const p = startBridge({ door: 52606, address: '127.0.0.1' }); await p.ready; const ds = fakeDs({ door: 52606, step: 3 }); CLEANUP.push(() => { ds.close(); p.close() })
    const a = await until(p, d => d.state === 'game' && d.offset !== null); expect([a.offset, a.journey!.bag[0]]).toEqual([0, [4, 12]]); ds.item(4, 11); await until(p, d => d.journey?.bag[0][1] === 11)
    for (let i = 0; i < 200 && !p.slow().boxes; i++) await new Promise(r => setTimeout(r, 30)); expect(addSlow(NOTHING_SLOW, p.slow())).toMatchObject({ beginning: '2026-10-31T15:20', dayCare: { egg: true }, box: { names: { 0: 'Amici' }, inside: { length: 9 } } })
    ds.clock(new Date(Date.now() + 5 * 3600e3)); ds.sendLive(); const b = await until(p, d => !!d.offset); expect(Math.abs(b.offset! - 5 * 3600e3)).toBeLessThan(3000)
  })
  it('understands the 3DS time even if it slept with the lid closed', () => {
    const t0 = new Date(2026, 11, 24, 21, 5, 30).getTime(), b = (halves: number, ...x: number[]) => { const o = Buffer.alloc(12); Buffer.from(x.length ? x : [0x26, 0x12, 0x24, 4, 0x61, 0x05, 0x30]).copy(o); o.writeUInt32LE(halves, 8); return o } // 0x61: 21 hours, with the afternoon mark
    const wasSeen = readClock(b(0), null, t0)!; expect(offsetOf(wasSeen)).toBe(0); expect(offsetOf(readClock(b(2), wasSeen, t0 + 3 * 3600e3)!)).toBe(0) // three hours of sleep: the previous one stays
    expect(offsetOf(readClock(b(1), null, t0 + 7200e3)!)).toBe(-7170e3) // just switched on, and really two hours behind
    expect(offsetOf(readClock(b(400), null, t0 + 9e7)!)).toBe(0) // connected late and behind: no way to know whether it slept
    expect(offsetOf(readClock(b(400), null, t0)!)).toBe(400 * 30000) // ahead: it certainly did not sleep
    for (const x of [[0, 0, 0, 0, 0, 0, 0], [0x26, 0x13, 0x01, 0, 0, 0, 0], [0x26, 0x12, 0x24, 0, 0x24, 0, 0]]) expect(readClock(b(0, ...x), null, t0)).toBeNull(); expect(readClock(b(0, 0, 0, 0, 0, 0, 0, 0), wasSeen, t0)).toBe(wasSeen)
  })
  it('discards messages that are not its own', async () => {
    const p = startBridge({ door: 52602, address: '127.0.0.1' }); await p.ready; CLEANUP.push(p.close); const { createSocket } = await import('node:dgram'), s = createSocket('udp4'), t = (b: Buffer) => new Promise(ok => s.send(b, 52602, '127.0.0.1', ok))
    const head = (type: number, a: number, game = 'IRAI', n = 0) => { const b = Buffer.alloc(20 + n); b.write('TUN1', 'latin1'); b[4] = type; b[5] = 1; b.write(game, 8, 'latin1'); b.writeUInt32LE(a, 12); return b }
    await t(Buffer.from('ciao')); await t(Buffer.alloc(900)); await t(head(1, 0, 'IREI')); await new Promise(r => setTimeout(r, 60)); expect(p.wave().state).toBe('searching'); await t(head(2, 0xffffffff, 'IRAI', 900)); await t(head(2, 0x18e07, 'IRAI', 896)); await t(head(3, 0, 'IRAI', 5)); await new Promise(r => setTimeout(r, 60)); expect(p.wave().pieces).toBeNull(); s.close()
  })
  it('talks to the browser with EventSource and lets the rest through', async () => {
    const p = startBridge({ door: 52603, address: '127.0.0.1' }); await p.ready; const h = createServer((q, r) => { if (!p.handle(q, r)) r.writeHead(404).end() }).listen(0, '127.0.0.1'); await new Promise(r => h.once('listening', r)); CLEANUP.push(() => { p.close(); h.close() }); const u = `http://127.0.0.1:${(h.address() as { port: number }).port}`
    const gone = new AbortController(), r = await fetch(u + '/live', { signal: gone.signal }); expect(r.headers.get('content-type')).toMatch('event-stream'); const t = new TextDecoder().decode((await r.body!.getReader().read()).value); expect(JSON.parse(t.split('data: ')[1])).toMatchObject({ state: 'searching', pieces: null }); gone.abort()
    expect((await fetch(u + '/altro')).status).toBe(404); expect((await fetch(u + '/live', { method: 'POST' })).status).toBe(405)
  })
})
describe('from the cartridge to the notebook', () => {
  const p = async () => { const { openSav, readGame } = await import('../lib/gen5'); return readGame(openSav(new Uint8Array(gunzipSync(readFileSync(where('./samples/white.sav.gz')))))) }
  it('fills a new notebook', async () => { const n = merge(EMPTY, await p()); expect([n.started, n.name, n.starter, n.team.map(x => x.id)]).toEqual([true, 'Zoè', 'fire', [499, 507, 520, 529, 551]]); expect(Object.keys(n.seen)).toHaveLength(new Set([...(await p()).seen, ...(await p()).caught]).size) }) // the egg stays a surprise
  it('only adds, and when there is nothing new it does not write', async () => { const x = await p(), n = { ...merge({ ...EMPTY, started: true, name: 'Io', m: 25, caught: { 150: 1 }, seen: { 150: 1 } }, x) }; expect([n.m, n.name, n.caught[150], n.caught[494]]).toEqual([25, 'Io', 1, 1]); expect(whatsNew(n, x)).toEqual({}); expect(Object.keys(whatsNew(n, { ...x, caught: [...x.caught, 509] }))).toEqual(['caught']) })
  it('if the port is already taken it says so, and does not hang', async () => {
    const a = startBridge({ door: 52605, address: '127.0.0.1' }), said: string[] = []; expect(await a.ready).toBe(true); CLEANUP.push(a.close)
    const b = startBridge({ door: 52605, address: '127.0.0.1', notify: t => said.push(t) }); expect(await b.ready).toBe(false); expect(b.wave().state).toBe('taken'); expect(said.join()).toMatch('already open'); b.close()
  })
})

const gcc = (() => { try { const d = mkdtempSync(join(tmpdir(), 'bench-')); CLEANUP.push(() => rmSync(d, { recursive: true, force: true })); execFileSync('gcc', ['-m32', '-g', '-O1', '-Wall', '-Wextra', '-Werror', '-Wno-int-to-pointer-cast', '-fsanitize=undefined', '-fno-sanitize-recover', where('../../mod3ds/tests/bench.c'), '-o', join(d, 'bench')], { stdio: 'pipe' }); for (const n of ['white', 'finished']) writeFileSync(join(d, n + '.sav'), gunzipSync(readFileSync(where(`./samples/${n}.sav.gz`)))); return d } catch (e) { if (process.env.BENCH) throw e; return null } })()
describe.skipIf(!gcc)('the real 3DS module on a fake memory', () => {
  let b: ChildProcessWithoutNullStreams, outside = ''; const say = (t: string) => b.stdin.write(t + '\n'), ask = async (t: string, r: RegExp) => { outside = ''; say(t); for (let i = 0; i < 100; i++) { const x = outside.match(r); if (x) return x; await new Promise(s => setTimeout(s, 20)) } throw Error('muto: ' + outside) }
  // One at a time: two fake DS on the same port would get in each other's way, and the second would die silently.
  const off = () => new Promise<void>(ok => { if (!b || b.exitCode !== null || b.signalCode) return ok(); b.once('exit', () => ok()); b.stdin.end('end\n') })
  let now = '0xFFFFF000'; const powerOn = async (...a: string[]) => { await off(); outside = ''; const q = b = spawn(join(gcc!, 'bench'), [...a, '127.0.0.1', '52604', now]); note = () => `[banco: uscita ${q.exitCode ?? q.signalCode ?? 'no'}, ${outside.trim() || 'muto'}]`; q.stdin.on('error', () => {}); q.stdout.on('data', x => { outside += x }); q.stderr.on('data', x => { outside += x }); q.on('exit', c => { if (c) console.error(`il banco si è fermato (${c}): ${outside}`) }); CLEANUP.push(() => q.kill()) }
  const hex = (n: number) => '0x' + (n >>> 0).toString(16)
  it('Italian: finds the game, sends everything, follows map, battle, badges and the return to the title, without ever writing', async () => {
    const B = 0x0221bacc, p = startBridge({ door: 52604, address: '127.0.0.1', heartbeat: 500 }); await p.ready; CLEANUP.push(p.close); await powerOn('IRAI', hex(B), join(gcc!, 'white.sav')); const a = await until(p, d => d.state === 'game'); expect([a.journey!.name, a.journey!.language, a.journey!.team.map(x => x.id), a.battle]).toEqual(['Zoè', 4, [499, 507, 520, 529, 551, 636], null])
    const [, i1] = await ask('hash', /hash (\w+)/); await new Promise(r => setTimeout(r, 600)); expect((await ask('hash', /hash (\w+)/))[1]).toBe(i1)
    expect([a.journey!.bag.length, a.offset]).toEqual([20, null]); const T = new Date(Date.now() + 7200e3), c2 = (n: number) => Math.floor(n / 10) * 16 + (n % 10) // clock not written yet, then two hours ahead
    say(`write 0x02fffde8 ${hex(c2(T.getFullYear() % 100) | (c2(T.getMonth() + 1) << 8) | (c2(T.getDate()) << 16))}`); say(`write 0x02fffdec ${hex(c2(T.getHours()) | (c2(T.getMinutes()) << 8) | (c2(T.getSeconds()) << 16))}`); expect(Math.abs((await until(p, d => !!d.offset)).offset! - 7200e3)).toBeLessThan(4000)
    say(`half ${hex(B + 0x33d60)} ${hex(62)}`); expect((await until(p, d => d.map === 62)).place).toBe('nimbasa-city')
    // a real battle: for each side the pointers, and behind each one the creature with its link to the team
    const monster = (o: number, id: number, max: number, hp: number, level: number) => { say(`write ${hex(o)} ${hex(o + 0x100)}`); say(`write ${hex(o + 4)} 0`); say(`write ${hex(o + 12)} ${hex(id | (max << 16))}`); say(`write ${hex(o + 16)} ${hex(hp)}`); say(`write ${hex(o + 24)} ${hex(level)}`) }
    monster(0x02300000, 499, 103, 44, 31); monster(0x02301000, 523, 80, 80, 27); say(`write ${hex(B + 0x4dc8c)} 0x02300000`); say(`write ${hex(B + 0x4dc8c + 0x1c)} 0x02301000`); const l = await until(p, d => !!d.battle); expect(l.battle!.foe).toEqual([{ id: 523, hp: 80, hpMax: 80, level: 27 }]); expect(l.journey!.team[0].hp).toBe(44)
    say(`write 0x02301010 ${hex(12)}`); await until(p, d => d.battle?.foe[0].hp === 12); say(`write 0x02301004 0x02300000`); expect((await until(p, d => d.battle?.foe.length === 0)).battle!.mine).toHaveLength(1) // an opponent with Illusion is not revealed
    say(`write ${hex(B + 0x4dc8c)} 0x12345678`); await until(p, d => !d.battle); say(`half ${hex(B + 0x21204)} 0x1f`); await until(p, d => d.journey?.badges === 31)
    say(`load ${join(gcc!, 'finished.sav')} ${hex(B)}`); await until(p, d => !!d.journey?.finished); say(`clear ${hex(B)}`); await until(p, d => d.state === 'title'); say(`load ${join(gcc!, 'white.sav')} ${hex(B)}`); await until(p, d => d.state === 'game')
    const c = await ask('count', /sent (\d+) largest (\d+)/); expect(+c[2]).toBeLessThanOrEqual(972); say('end'); p.close()
  }, 25000)
  it('if the game is not where the table says, it looks for it', async () => { const p = startBridge({ door: 52604, address: '127.0.0.1', heartbeat: 500 }); await p.ready; CLEANUP.push(p.close); await powerOn('IRAI', '0x0221c844', join(gcc!, 'white.sav')); expect((await until(p, d => d.state === 'game')).journey!.name).toBe('Zoè'); expect((await ask('count', /base (\w+)/))[1]).toBe('221c844'); say('end'); p.close() }, 15000)
  it('if the battle is not where it should be it finds it nearby, and goes back to the expected place as soon as it can', async () => {
    const B = 0x0221bacc, L = B + 0x4dc8c, p = startBridge({ door: 52604, address: '127.0.0.1', heartbeat: 500 }); await p.ready; CLEANUP.push(p.close); await powerOn('IRAI', hex(B), join(gcc!, 'white.sav')); await until(p, d => d.state === 'game')
    const monster = (o: number, id: number, max: number, level: number) => { say(`write ${hex(o)} ${hex(o + 0x100)}`); say(`write ${hex(o + 4)} 0`); say(`write ${hex(o + 12)} ${hex(id | (max << 16))}`); say(`write ${hex(o + 16)} ${hex(max)}`); say(`write ${hex(o + 24)} ${hex(level)}`) }
    monster(0x02300000, 499, 103, 31); monster(0x02301000, 523, 80, 27); monster(0x02302000, 554, 62, 21)
    for (const s of [-0x104, 0x44]) { say(`write ${hex(L + s)} 0x02300000`); say(`write ${hex(L + s + 0x1c)} 0x02301000`); expect((await until(p, d => !!d.battle, 9000)).battle!.foe[0].id).toBe(523); say(`write ${hex(L + s)} 0`); await until(p, d => !d.battle) }
    say(`write ${hex(L + 0x44)} 0x02300000`); await until(p, d => !!d.battle, 9000); say(`write ${hex(L)} 0x02300000`); say(`write ${hex(L + 0x1c)} 0x02302000`); await until(p, d => d.battle?.foe[0].id === 554); say('end'); p.close()
  }, 40000)
  it.each(['0', '0x7FFFF000', '0x80001000'])('starts right away with the clock at %s', async o => {
    const p = startBridge({ door: 52604, address: '127.0.0.1', heartbeat: 500 }); await p.ready; CLEANUP.push(p.close); now = o; try { await powerOn('IRAI', '0x0221bacc', join(gcc!, 'white.sav')); expect((await until(p, d => d.state === 'game', 3000)).journey!.name).toBe('Zoè') } finally { now = '0xFFFFF000'; p.close() }
  }, 8000)
  it('with another game it stays still and does not keep the network on', async () => { await powerOn('ADAI', '0x0221bacc', join(gcc!, 'white.sav')); await new Promise(r => setTimeout(r, 300)); expect(outside).toMatch('game 0 wanted 0 retry 0'); expect((await ask('count', /sent (\d+)/))[1]).toBe('0'); say('end') })
})
