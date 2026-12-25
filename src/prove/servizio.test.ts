// Il servizio della diretta sul sito, con un 3DS finto. Il modulo vero lo prova linea.test.ts.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, describe, expect, it } from 'vitest'
import { fintoDs } from '../../ponte/finto3ds.mjs'
import { avviaServizio, type Vicino } from '../../ponte/servizio'
import { leggiOnda } from '../lib/diretta'
import { differenza, scartoDi, unisci, type Onda } from '../lib/pezzi'

const FINE: (() => void)[] = []; afterAll(() => FINE.forEach(f => f()))
const prova = async <T,>(f: () => Promise<T | null | undefined | false>, ms = 6000): Promise<T> => { const t = Date.now(); for (;;) { const x = await f(); if (x) return x; if (Date.now() - t > ms) throw Error('non arriva'); await new Promise(r => setTimeout(r, 40)) } }
async function apri(o: Parameters<typeof avviaServizio>[0] = {}) { const h = createServer(), s = avviaServizio({ segreto: 's', siti: ['https://a.b'], ...o }); s.aggancia(h); await new Promise<void>(ok => h.listen(0, '127.0.0.1', ok)); FINE.push(() => { s.chiudi(); h.closeAllConnections(); h.close() }); return `http://127.0.0.1:${(h.address() as AddressInfo).port}` }
const vicini = async (u: string) => (await (await fetch(u + '/vicini')).json()) as Vicino[]

describe('la diretta sul sito', () => {
  it('riconosce il 3DS, manda tutto e poi solo ciò che cambia', async () => {
    const u = await apri(), ds = fintoDs({ sito: u, passo: 2 }); FINE.push(ds.chiudi); const v = await prova(async () => (await vicini(u)).find(x => x.nome)); expect(v).toMatchObject({ nome: 'Zoè', stato: 'gioco', gioco: 'IRAI' })
    const r = await fetch(`${u}/diretta?chiave=${v.chiave}`, { headers: { origin: 'https://a.b' } }), lettore = r.body!.getReader(), t = new TextDecoder(); let tutto = ''; expect(r.headers.get('access-control-allow-origin')).toBe('https://a.b'); void (async () => { for (;;) { const x = await lettore.read().catch(() => null); if (!x || x.done) return; tutto += t.decode(x.value) } })()
    ds.mappa(326); const poco = await prova(async () => /^event: poco\ndata: (.*)$/m.exec(tutto)?.[1]), primo = /^data: (.*)$/m.exec(tutto)![1]; expect(poco.length).toBeLessThan(primo.length / 5)
    await prova(async () => [...tutto.matchAll(/^event: poco\ndata: (.*)$/gm)].reduce((o, m) => unisci(o, JSON.parse(m[1]) as Partial<Onda>), JSON.parse(primo) as Onda).viva && leggiOnda([...tutto.matchAll(/^event: poco\ndata: (.*)$/gm)].reduce((o, m) => unisci(o, JSON.parse(m[1]) as Partial<Onda>), JSON.parse(primo) as Onda)).mappa === 326)
    ds.chiudi(); await prova(async () => tutto.includes('"stato":"perso"')); expect(await vicini(u)).toEqual([]); void lettore.cancel()
  })
  it('non risponde agli estranei', async () => {
    const u = await apri(), stato = async (via: string, o: RequestInit = {}) => (await fetch(u + via, o)).status
    expect([await stato('/salute'), await stato('/vicini', { headers: { origin: 'https://altro' } }), await stato('/diretta?chiave=x'), await stato('/cerca?nome=&id='), await stato('/altro'), await stato('/vicini', { method: 'POST' })]).toEqual([200, 403, 400, 400, 404, 405])
    for (const via of ['/3ds/corto', '/diretta']) expect(await new Promise(ok => { const w = new WebSocket(u.replace('http', 'ws') + via); w.onerror = () => ok('no'); w.onopen = () => ok('sì') })).toBe('no')
    const w = new WebSocket(u.replace('http', 'ws') + '/3ds/' + 'a'.repeat(32)); expect(await new Promise(ok => { w.onopen = () => w.send(new Uint8Array(40)); w.onclose = e => ok(e.code) })).toBe(1008) // messaggi che non sono del modulo
  })
  it('le differenze si rimettono insieme', () => {
    const pezzi = Object.fromEntries(['borsa', 'squadra', 'persona', 'posizione', 'eventi', 'medaglie', 'pokedex'].map(k => [k, k])) as NonNullable<Onda['pezzi']>, a: Onda = { stato: 'gioco', gioco: 'IRAI', pezzi, viva: 'x', orologio: null, indirizzi: [] }
    const b: Onda = { ...a, viva: 'y', pezzi: { ...pezzi, borsa: 'nuova' } }; expect(differenza(a, b)).toEqual({ viva: 'y', pezzi: { borsa: 'nuova' } }); for (const [x, y] of [[a, b], [b, { ...b, pezzi: null, stato: 'titolo' }], [{ ...b, pezzi: null }, a]] as [Onda, Onda][]) expect(unisci(x, differenza(x, y))).toEqual(y)
    expect([scartoDi({ scarto: 3600e3, certo: true }, -60), scartoDi({ scarto: 3600e3, certo: true }, 0), scartoDi({ scarto: 0, certo: false }, -60)]).toEqual([0, 3600e3, 0]) // a Roma d'inverno, a Londra, indietro senza certezza
  })
})
