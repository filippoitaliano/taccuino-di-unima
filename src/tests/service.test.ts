// The live service on the site, with a fake 3DS. The real module is tested by line.test.ts.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, describe, expect, it } from 'vitest'
import { fakeDs } from '../../bridge/fake3ds.mjs'
import { startService, type Nearby } from '../../bridge/service'
import { readWave } from '../lib/live'
import { difference, offsetOf, mergeGeo, type Wave } from '../lib/pieces'

const CLEANUP: (() => void)[] = []; afterAll(() => CLEANUP.forEach(f => f()))
const trial = async <T,>(f: () => Promise<T | null | undefined | false>, ms = 6000): Promise<T> => { const t = Date.now(); for (;;) { const x = await f(); if (x) return x; if (Date.now() - t > ms) throw Error('non arriva'); await new Promise(r => setTimeout(r, 40)) } }
async function open(o: Parameters<typeof startService>[0] = {}) { const h = createServer(), s = startService({ secret: 's', sites: ['https://a.b'], ...o }); s.attach(h); await new Promise<void>(ok => h.listen(0, '127.0.0.1', ok)); CLEANUP.push(() => { s.close(); h.closeAllConnections(); h.close() }); return `http://127.0.0.1:${(h.address() as AddressInfo).port}` }
const nearbyList = async (u: string) => (await (await fetch(u + '/nearby')).json()) as Nearby[]

describe('the live feed on the site', () => {
  it('recognises the 3DS, sends everything and then only what changes', async () => {
    const u = await open(), ds = fakeDs({ site: u, step: 2 }); CLEANUP.push(ds.close); const v = await trial(async () => (await nearbyList(u)).find(x => x.name)); expect(v).toMatchObject({ name: 'Zoè', state: 'game', game: 'IRAI' })
    const r = await fetch(`${u}/live?key=${v.key}`, { headers: { origin: 'https://a.b' } }), reader = r.body!.getReader(), t = new TextDecoder(); let everything = ''; expect(r.headers.get('access-control-allow-origin')).toBe('https://a.b'); void (async () => { for (;;) { const x = await reader.read().catch(() => null); if (!x || x.done) return; everything += t.decode(x.value) } })()
    ds.map(326); const bitOf = await trial(async () => /^event: change\ndata: (.*)$/m.exec(everything)?.[1]), first = /^data: (.*)$/m.exec(everything)![1]; expect(bitOf.length).toBeLessThan(first.length / 5)
    await trial(async () => [...everything.matchAll(/^event: change\ndata: (.*)$/gm)].reduce((o, m) => mergeGeo(o, JSON.parse(m[1]) as Partial<Wave>), JSON.parse(first) as Wave).liveData && readWave([...everything.matchAll(/^event: change\ndata: (.*)$/gm)].reduce((o, m) => mergeGeo(o, JSON.parse(m[1]) as Partial<Wave>), JSON.parse(first) as Wave)).map === 326)
    ds.close(); await trial(async () => everything.includes('"state":"lost"')); expect(await nearbyList(u)).toEqual([]); void reader.cancel()
  })
  it('does not answer strangers', async () => {
    const u = await open(), state = async (gone: string, o: RequestInit = {}) => (await fetch(u + gone, o)).status
    expect([await state('/health'), await state('/nearby', { headers: { origin: 'https://altro' } }), await state('/live?key=x'), await state('/find?name=&id='), await state('/altro'), await state('/nearby', { method: 'POST' })]).toEqual([200, 403, 400, 400, 404, 405])
    for (const gone of ['/3ds/corto', '/live']) expect(await new Promise(ok => { const w = new WebSocket(u.replace('http', 'ws') + gone); w.onerror = () => ok('no'); w.onopen = () => ok('sì') })).toBe('no')
    const w = new WebSocket(u.replace('http', 'ws') + '/3ds/' + 'a'.repeat(32)); expect(await new Promise(ok => { w.onopen = () => w.send(new Uint8Array(40)); w.onclose = e => ok(e.code) })).toBe(1008) // messages that do not come from the module
  })
  it('a page opened before the change to English still gets the names it knows', async () => {
    const u = await open(), ds = fakeDs({ site: u, step: 2 }); CLEANUP.push(ds.close); const v = await trial(async () => ((await (await fetch(u + '/vicini')).json()) as Record<string, unknown>[]).find(x => x.nome)); expect(v).toMatchObject({ stato: 'gioco', gioco: 'IRAI', nome: 'Zoè' }); expect(Object.keys(v).sort()).toEqual(['chiave', 'gioco', 'minuti', 'nome', 'ore', 'stato'])
    expect(((await (await fetch(u + '/cerca?nome=Zo%C3%A8&id=12345')).json()) as Record<string, unknown>[])[0]).toEqual(v); expect((await fetch(u + '/salute')).status).toBe(200)
    const r = await fetch(`${u}/diretta?chiave=${v.chiave as string}`), reader = r.body!.getReader(), t = new TextDecoder(); let all = ''; void (async () => { for (;;) { const x = await reader.read().catch(() => null); if (!x || x.done) return; all += t.decode(x.value) } })()
    const lines = await trial(async () => { const l = [...all.matchAll(/^data: (.*)$/gm)]; return l.length > 1 && /^event: lente$/m.test(all) ? l : null }), first = JSON.parse(lines[0][1]) as Record<string, Record<string, unknown>>
    expect(Object.keys(first).sort()).toEqual(['gioco', 'indirizzi', 'orologio', 'pezzi', 'stato', 'viva']); expect(Object.keys(first.pezzi).sort()).toEqual(['borsa', 'eventi', 'medaglie', 'persona', 'pokedex', 'posizione', 'squadra']); expect(first.stato).toBe('gioco'); if (first.orologio) expect(Object.keys(first.orologio).sort()).toEqual(['certo', 'scarto'])
    const slow = JSON.parse(/^event: lente\ndata: (.*)$/m.exec(all)![1]) as object; expect(Object.keys(slow).every(k => ['scatole', 'avventura', 'pensione'].includes(k))).toBe(true); ds.map(326); const few = await trial(async () => /^event: poco\ndata: (.*)$/m.exec(all)?.[1]); expect(few).not.toMatch(/"(state|pieces|liveData|clock)"/); void reader.cancel()
  })
  it('the differences add up again', () => {
    const pieces = Object.fromEntries(['bag', 'team', 'person', 'position', 'events', 'badges', 'pokedex'].map(k => [k, k])) as NonNullable<Wave['pieces']>, a: Wave = { state: 'game', game: 'IRAI', pieces, liveData: 'x', clock: null, addresses: [] }
    const b: Wave = { ...a, liveData: 'y', pieces: { ...pieces, bag: 'new' } }; expect(difference(a, b)).toEqual({ liveData: 'y', pieces: { bag: 'new' } }); for (const [x, y] of [[a, b], [b, { ...b, pieces: null, state: 'title' }], [{ ...b, pieces: null }, a]] as [Wave, Wave][]) expect(mergeGeo(x, difference(x, y))).toEqual(y)
    expect([offsetOf({ offset: 3600e3, certain: true }, -60), offsetOf({ offset: 3600e3, certain: true }, 0), offsetOf({ offset: 0, certain: false }, -60)]).toEqual([0, 3600e3, 0]) // in Rome in winter, in London, behind without certainty
  })
})
