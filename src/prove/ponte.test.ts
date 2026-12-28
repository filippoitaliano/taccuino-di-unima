import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'
import { avviaPonte } from '../../ponte/ponte'
import { guardaOra } from '../../ponte/ricevitore'
import { fintoDs } from '../../ponte/finto3ds.mjs'
import { aggiungiLente, fondi, leggiLotta, leggiOnda, NIENTE_LENTO, novita, type Diretta } from '../lib/diretta'
import { scartoDi, type Onda } from '../lib/pezzi'
import { VUOTO } from '../lib/stato'

const dove = (p: string) => new URL(p, import.meta.url).pathname, FINE: (() => void)[] = []; afterAll(() => FINE.forEach(f => f()))
type Ponte = ReturnType<typeof avviaPonte>
/** Aspetta che la diretta dica una cosa. */
let nota = () => '' // Che cosa dice il finto DS, se una prova fallisce.
const finche = (p: Ponte, ok: (d: Diretta) => boolean, ms = 6000) => new Promise<Diretta>((si, no) => { let d = leggiOnda(p.onda()); if (ok(d)) return si(d); const via = p.ascolta((o: Onda) => { d = leggiOnda(o, d); if (ok(d)) { clearTimeout(t); via(); si(d) } }), t = setTimeout(() => { via(); no(Error('non è arrivato: ' + nota() + ' ' + JSON.stringify({ ...d, partita: d.partita && { m: d.partita.medaglie, ps: d.partita.squadra.map(x => x.ps) } }))) }, ms) })

describe('ponte e diretta, con un 3DS finto', () => {
  it('segue una partita dal titolo alla medaglia, e si accorge quando il 3DS tace', async () => {
    const p = avviaPonte({ porta: 52601, indirizzo: '127.0.0.1', battito: 150, silenzio: 700 }); await p.pronto; const ds = fintoDs({ porta: 52601, passo: 3 }); FINE.push(() => { ds.chiudi(); p.chiudi() })
    ds.mappa(28); const a = await finche(p, d => d.stato === 'gioco' && d.luogo === 'castelia-city'); expect([a.partita!.nome, a.partita!.squadra.length, a.lotta]).toEqual(['Zoè', 6, null])
    ds.lotta([[[499, 7, 103, 31], [520, 78, 78, 28]], [[554, 40, 62, 21], [551, 50, 50, 20]]]); const b = await finche(p, d => !!d.lotta); expect(b.lotta).toEqual({ mio: [{ id: 499, ps: 7, psMax: 103, liv: 31 }], suo: [{ id: 554, ps: 40, psMax: 62, liv: 21 }], solo: false, vivi: 2, tanti: false, forse: { mio: [{ id: 520, ps: 78, psMax: 78, liv: 28 }], suo: [{ id: 551, ps: 50, psMax: 50, liv: 20 }] } }); expect(b.partita!.squadra[0].ps).toBe(7) // chi è in panchina resta da parte
    ds.viva[2] = 1; const v = new Uint8Array(ds.viva), sq = b.partita!.squadra, inglese = leggiLotta(v, sq)!, italiana = leggiLotta(v, sq, false)! // in doppio: in inglese si sa, altrove lo si chiede
    expect([inglese.suo.map(x => x.id), inglese.mio.length, inglese.forse]).toEqual([[554, 551], 2, undefined]); expect([italiana.suo.map(x => x.id), italiana.mio.length, italiana.forse!.suo.map(x => x.id)]).toEqual([[554], 1, [551]])
    ds.lotta([[[499, 7, 103, 31]], [[554, 40, 62, 21]], [[520, 78, 78, 28]], [[551, 50, 50, 20]]]); const q = await finche(p, d => d.lotta?.suo.length === 2); expect([q.lotta!.suo.map(x => x.id), q.lotta!.mio.map(x => x.id), q.lotta!.forse, q.lotta!.amico]).toEqual([[554, 551], [499, 520], undefined, true]) // due allenatori: ognuno ha il suo lato, in ogni lingua
    ds.lotta([[[1, 7, 103, 31]], [[554, 40, 62, 21]]]); expect((await finche(p, d => !d.lotta)).stato).toBe('gioco') // memoria vecchia: davanti non c'è uno dei nostri
    ds.medaglie(4); expect((await finche(p, d => d.partita?.medaglie === 15)).partita!.medaglie).toBe(15)
    ds.titolo(true); await finche(p, d => d.stato === 'titolo'); ds.titolo(false); await finche(p, d => d.stato === 'gioco'); ds.zitto(true); const z = await finche(p, d => d.stato === 'perso'); expect(z.ponte).toBe(true); ds.zitto(false); await finche(p, d => d.stato === 'gioco')
  })
  it('segue la borsa e l’orologio della console', async () => {
    const p = avviaPonte({ porta: 52606, indirizzo: '127.0.0.1' }); await p.pronto; const ds = fintoDs({ porta: 52606, passo: 3 }); FINE.push(() => { ds.chiudi(); p.chiudi() })
    const a = await finche(p, d => d.stato === 'gioco' && d.scarto !== null); expect([a.scarto, a.partita!.borsa[0]]).toEqual([0, [4, 12]]); ds.oggetto(4, 11); await finche(p, d => d.partita?.borsa[0][1] === 11)
    for (let i = 0; i < 200 && !p.lente().scatole; i++) await new Promise(r => setTimeout(r, 30)); expect(aggiungiLente(NIENTE_LENTO, p.lente())).toMatchObject({ inizio: '2026-10-31T15:20', pensione: { uovo: true }, box: { nomi: { 0: 'Amici' }, dentro: { length: 9 } } })
    ds.orologio(new Date(Date.now() + 5 * 3600e3)); ds.mandaViva(); const b = await finche(p, d => !!d.scarto); expect(Math.abs(b.scarto! - 5 * 3600e3)).toBeLessThan(3000)
  })
  it('capisce l’ora del 3DS anche se ha dormito con il coperchio chiuso', () => {
    const t0 = new Date(2026, 11, 24, 21, 5, 30).getTime(), b = (mezzi: number, ...x: number[]) => { const o = Buffer.alloc(12); Buffer.from(x.length ? x : [0x26, 0x12, 0x24, 4, 0x61, 0x05, 0x30]).copy(o); o.writeUInt32LE(mezzi, 8); return o } // 0x61: le 21, con il segno del pomeriggio
    const visto = guardaOra(b(0), null, t0)!; expect(scartoDi(visto)).toBe(0); expect(scartoDi(guardaOra(b(2), visto, t0 + 3 * 3600e3)!)).toBe(0) // tre ore di sonno: resta quello di prima
    expect(scartoDi(guardaOra(b(1), null, t0 + 7200e3)!)).toBe(-7170e3) // appena acceso, e indietro di due ore davvero
    expect(scartoDi(guardaOra(b(400), null, t0 + 9e7)!)).toBe(0) // collegato tardi e indietro: non si sa se ha dormito
    expect(scartoDi(guardaOra(b(400), null, t0)!)).toBe(400 * 30000) // avanti: di certo non ha dormito
    for (const x of [[0, 0, 0, 0, 0, 0, 0], [0x26, 0x13, 0x01, 0, 0, 0, 0], [0x26, 0x12, 0x24, 0, 0x24, 0, 0]]) expect(guardaOra(b(0, ...x), null, t0)).toBeNull(); expect(guardaOra(b(0, 0, 0, 0, 0, 0, 0, 0), visto, t0)).toBe(visto)
  })
  it('scarta i messaggi che non sono suoi', async () => {
    const p = avviaPonte({ porta: 52602, indirizzo: '127.0.0.1' }); await p.pronto; FINE.push(p.chiudi); const { createSocket } = await import('node:dgram'), s = createSocket('udp4'), t = (b: Buffer) => new Promise(ok => s.send(b, 52602, '127.0.0.1', ok))
    const testa = (tipo: number, a: number, gioco = 'IRAI', n = 0) => { const b = Buffer.alloc(20 + n); b.write('TUN1', 'latin1'); b[4] = tipo; b[5] = 1; b.write(gioco, 8, 'latin1'); b.writeUInt32LE(a, 12); return b }
    await t(Buffer.from('ciao')); await t(Buffer.alloc(900)); await t(testa(1, 0, 'IREI')); await new Promise(r => setTimeout(r, 60)); expect(p.onda().stato).toBe('cerco'); await t(testa(2, 0xffffffff, 'IRAI', 900)); await t(testa(2, 0x18e07, 'IRAI', 896)); await t(testa(3, 0, 'IRAI', 5)); await new Promise(r => setTimeout(r, 60)); expect(p.onda().pezzi).toBeNull(); s.close()
  })
  it('parla al browser con EventSource e lascia passare il resto', async () => {
    const p = avviaPonte({ porta: 52603, indirizzo: '127.0.0.1' }); await p.pronto; const h = createServer((q, r) => { if (!p.gestisci(q, r)) r.writeHead(404).end() }).listen(0, '127.0.0.1'); await new Promise(r => h.once('listening', r)); FINE.push(() => { p.chiudi(); h.close() }); const u = `http://127.0.0.1:${(h.address() as { port: number }).port}`
    const via = new AbortController(), r = await fetch(u + '/diretta', { signal: via.signal }); expect(r.headers.get('content-type')).toMatch('event-stream'); const t = new TextDecoder().decode((await r.body!.getReader().read()).value); expect(JSON.parse(t.split('data: ')[1])).toMatchObject({ stato: 'cerco', pezzi: null }); via.abort()
    expect((await fetch(u + '/altro')).status).toBe(404); expect((await fetch(u + '/diretta', { method: 'POST' })).status).toBe(405)
  })
})
describe('dalla cartuccia al taccuino', () => {
  const p = async () => { const { apriSav, leggiPartita } = await import('../lib/gen5'); return leggiPartita(apriSav(new Uint8Array(gunzipSync(readFileSync(dove('./campioni/bianco.sav.gz')))))) }
  it('riempie un taccuino nuovo', async () => { const n = fondi(VUOTO, await p()); expect([n.iniziato, n.nome, n.starter, n.squadra.map(x => x.id)]).toEqual([true, 'Zoè', 'fuoco', [499, 507, 520, 529, 551]]); expect(Object.keys(n.visti)).toHaveLength(new Set([...(await p()).visti, ...(await p()).presi]).size) }) // l'uovo resta una sorpresa
  it('aggiunge soltanto, e quando non c’è niente di nuovo non scrive', async () => { const x = await p(), n = { ...fondi({ ...VUOTO, iniziato: true, nome: 'Io', m: 25, presi: { 150: 1 }, visti: { 150: 1 } }, x) }; expect([n.m, n.nome, n.presi[150], n.presi[494]]).toEqual([25, 'Io', 1, 1]); expect(novita(n, x)).toEqual({}); expect(Object.keys(novita(n, { ...x, presi: [...x.presi, 509] }))).toEqual(['presi']) })
  it('se la porta è già presa lo dice, e non resta appeso', async () => {
    const a = avviaPonte({ porta: 52605, indirizzo: '127.0.0.1' }), detto: string[] = []; expect(await a.pronto).toBe(true); FINE.push(a.chiudi)
    const b = avviaPonte({ porta: 52605, indirizzo: '127.0.0.1', avvisa: t => detto.push(t) }); expect(await b.pronto).toBe(false); expect(b.onda().stato).toBe('occupato'); expect(detto.join()).toMatch('già aperto'); b.chiudi()
  })
})

const gcc = (() => { try { const d = mkdtempSync(join(tmpdir(), 'banco-')); FINE.push(() => rmSync(d, { recursive: true, force: true })); execFileSync('gcc', ['-m32', '-g', '-O1', '-Wall', '-Wextra', '-Werror', '-Wno-int-to-pointer-cast', '-fsanitize=undefined', '-fno-sanitize-recover', dove('../../mod3ds/prove/banco.c'), '-o', join(d, 'banco')], { stdio: 'pipe' }); for (const n of ['bianco', 'finito']) writeFileSync(join(d, n + '.sav'), gunzipSync(readFileSync(dove(`./campioni/${n}.sav.gz`)))); return d } catch (e) { if (process.env.BANCO) throw e; return null } })()
describe.skipIf(!gcc)('il vero modulo del 3DS su una memoria finta', () => {
  let b: ChildProcessWithoutNullStreams, fuori = ''; const di = (t: string) => b.stdin.write(t + '\n'), chiedi = async (t: string, r: RegExp) => { fuori = ''; di(t); for (let i = 0; i < 100; i++) { const x = fuori.match(r); if (x) return x; await new Promise(s => setTimeout(s, 20)) } throw Error('muto: ' + fuori) }
  // Uno alla volta: due finti DS sulla stessa porta si darebbero fastidio, e il secondo morirebbe in silenzio.
  const spento = () => new Promise<void>(ok => { if (!b || b.exitCode !== null || b.signalCode) return ok(); b.once('exit', () => ok()); b.stdin.end('fine\n') })
  let ora = '0xFFFFF000'; const accendi = async (...a: string[]) => { await spento(); fuori = ''; const q = b = spawn(join(gcc!, 'banco'), [...a, '127.0.0.1', '52604', ora]); nota = () => `[banco: uscita ${q.exitCode ?? q.signalCode ?? 'no'}, ${fuori.trim() || 'muto'}]`; q.stdin.on('error', () => {}); q.stdout.on('data', x => { fuori += x }); q.stderr.on('data', x => { fuori += x }); q.on('exit', c => { if (c) console.error(`il banco si è fermato (${c}): ${fuori}`) }); FINE.push(() => q.kill()) }
  const hex = (n: number) => '0x' + (n >>> 0).toString(16)
  it('italiano: trova la partita, manda tutto, segue mappa, lotta, medaglie e ritorno al titolo, senza mai scrivere', async () => {
    const B = 0x0221bacc, p = avviaPonte({ porta: 52604, indirizzo: '127.0.0.1', battito: 500 }); await p.pronto; FINE.push(p.chiudi); await accendi('IRAI', hex(B), join(gcc!, 'bianco.sav')); const a = await finche(p, d => d.stato === 'gioco'); expect([a.partita!.nome, a.partita!.lingua, a.partita!.squadra.map(x => x.id), a.lotta]).toEqual(['Zoè', 4, [499, 507, 520, 529, 551, 636], null])
    const [, i1] = await chiedi('impronta', /impronta (\w+)/); await new Promise(r => setTimeout(r, 600)); expect((await chiedi('impronta', /impronta (\w+)/))[1]).toBe(i1)
    expect([a.partita!.borsa.length, a.scarto]).toEqual([20, null]); const T = new Date(Date.now() + 7200e3), c2 = (n: number) => Math.floor(n / 10) * 16 + (n % 10) // orologio non ancora scritto, poi avanti di due ore
    di(`scrivi 0x02fffde8 ${hex(c2(T.getFullYear() % 100) | (c2(T.getMonth() + 1) << 8) | (c2(T.getDate()) << 16))}`); di(`scrivi 0x02fffdec ${hex(c2(T.getHours()) | (c2(T.getMinutes()) << 8) | (c2(T.getSeconds()) << 16))}`); expect(Math.abs((await finche(p, d => !!d.scarto)).scarto! - 7200e3)).toBeLessThan(4000)
    di(`mezza ${hex(B + 0x33d60)} ${hex(62)}`); expect((await finche(p, d => d.mappa === 62)).luogo).toBe('nimbasa-city')
    // una lotta vera: per ogni lato i puntatori, e dietro ognuno la creatura con il suo legame alla squadra
    const mostro = (o: number, id: number, max: number, ps: number, liv: number) => { di(`scrivi ${hex(o)} ${hex(o + 0x100)}`); di(`scrivi ${hex(o + 4)} 0`); di(`scrivi ${hex(o + 12)} ${hex(id | (max << 16))}`); di(`scrivi ${hex(o + 16)} ${hex(ps)}`); di(`scrivi ${hex(o + 24)} ${hex(liv)}`) }
    mostro(0x02300000, 499, 103, 44, 31); mostro(0x02301000, 523, 80, 80, 27); di(`scrivi ${hex(B + 0x4dc8c)} 0x02300000`); di(`scrivi ${hex(B + 0x4dc8c + 0x1c)} 0x02301000`); const l = await finche(p, d => !!d.lotta); expect(l.lotta!.suo).toEqual([{ id: 523, ps: 80, psMax: 80, liv: 27 }]); expect(l.partita!.squadra[0].ps).toBe(44)
    di(`scrivi 0x02301010 ${hex(12)}`); await finche(p, d => d.lotta?.suo[0].ps === 12); di(`scrivi 0x02301004 0x02300000`); expect((await finche(p, d => d.lotta?.suo.length === 0)).lotta!.mio).toHaveLength(1) // un avversario con Illusione non si svela
    di(`scrivi ${hex(B + 0x4dc8c)} 0x12345678`); await finche(p, d => !d.lotta); di(`mezza ${hex(B + 0x21204)} 0x1f`); await finche(p, d => d.partita?.medaglie === 31)
    di(`carica ${join(gcc!, 'finito.sav')} ${hex(B)}`); await finche(p, d => !!d.partita?.finito); di(`vuota ${hex(B)}`); await finche(p, d => d.stato === 'titolo'); di(`carica ${join(gcc!, 'bianco.sav')} ${hex(B)}`); await finche(p, d => d.stato === 'gioco')
    const c = await chiedi('conta', /mandati (\d+) massimo (\d+)/); expect(+c[2]).toBeLessThanOrEqual(972); di('fine'); p.chiudi()
  }, 25000)
  it('se la partita non è dove dice la tabella, la cerca', async () => { const p = avviaPonte({ porta: 52604, indirizzo: '127.0.0.1', battito: 500 }); await p.pronto; FINE.push(p.chiudi); await accendi('IRAI', '0x0221c844', join(gcc!, 'bianco.sav')); expect((await finche(p, d => d.stato === 'gioco')).partita!.nome).toBe('Zoè'); expect((await chiedi('conta', /base (\w+)/))[1]).toBe('221c844'); di('fine'); p.chiudi() }, 15000)
  it('se la lotta non è dove dovrebbe la trova lì vicino, e torna al posto previsto appena può', async () => {
    const B = 0x0221bacc, L = B + 0x4dc8c, p = avviaPonte({ porta: 52604, indirizzo: '127.0.0.1', battito: 500 }); await p.pronto; FINE.push(p.chiudi); await accendi('IRAI', hex(B), join(gcc!, 'bianco.sav')); await finche(p, d => d.stato === 'gioco')
    const mostro = (o: number, id: number, max: number, liv: number) => { di(`scrivi ${hex(o)} ${hex(o + 0x100)}`); di(`scrivi ${hex(o + 4)} 0`); di(`scrivi ${hex(o + 12)} ${hex(id | (max << 16))}`); di(`scrivi ${hex(o + 16)} ${hex(max)}`); di(`scrivi ${hex(o + 24)} ${hex(liv)}`) }
    mostro(0x02300000, 499, 103, 31); mostro(0x02301000, 523, 80, 27); mostro(0x02302000, 554, 62, 21)
    for (const s of [-0x104, 0x44]) { di(`scrivi ${hex(L + s)} 0x02300000`); di(`scrivi ${hex(L + s + 0x1c)} 0x02301000`); expect((await finche(p, d => !!d.lotta, 9000)).lotta!.suo[0].id).toBe(523); di(`scrivi ${hex(L + s)} 0`); await finche(p, d => !d.lotta) }
    di(`scrivi ${hex(L + 0x44)} 0x02300000`); await finche(p, d => !!d.lotta, 9000); di(`scrivi ${hex(L)} 0x02300000`); di(`scrivi ${hex(L + 0x1c)} 0x02302000`); await finche(p, d => d.lotta?.suo[0].id === 554); di('fine'); p.chiudi()
  }, 40000)
  it.each(['0', '0x7FFFF000', '0x80001000'])('parte subito con l’orologio a %s', async o => {
    const p = avviaPonte({ porta: 52604, indirizzo: '127.0.0.1', battito: 500 }); await p.pronto; FINE.push(p.chiudi); ora = o; try { await accendi('IRAI', '0x0221bacc', join(gcc!, 'bianco.sav')); expect((await finche(p, d => d.stato === 'gioco', 3000)).partita!.nome).toBe('Zoè') } finally { ora = '0xFFFFF000'; p.chiudi() }
  }, 8000)
  it('con un altro gioco sta fermo e non tiene accesa la rete', async () => { await accendi('ADAI', '0x0221bacc', join(gcc!, 'bianco.sav')); await new Promise(r => setTimeout(r, 300)); expect(fuori).toMatch('gioco 0 voluta 0 riprova 0'); expect((await chiedi('conta', /mandati (\d+)/))[1]).toBe('0'); di('fine') })
})
