// Il vero modulo del 3DS con una rete IP vera (TUN), che si collega da solo al servizio: DNS, TCP, TLS 1.3 e WebSocket.
// Serve essere amministratori, per la scheda di rete finta: sudo env "PATH=$PATH" BANCO=1 npx vitest run src/prove/linea.test.ts
import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createSocket, type Socket } from 'node:dgram'
import { accessSync, constants, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:https'
import { networkInterfaces, tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'
import { avviaPonte } from '../../ponte/ponte'
import { avviaServizio, type Vicino } from '../../ponte/servizio'
import { aggiungiLente, leggiOnda, NIENTE_LENTO, type Diretta } from '../lib/diretta'
import { unisci, type Lente, type Onda } from '../lib/pezzi'

const dove = (p: string) => new URL(p, import.meta.url).pathname, B = 0x0221bacc, PORTA = 8443, dorme = (ms: number) => new Promise(r => setTimeout(r, ms))
const cartella = (() => {
  if (!process.env.BANCO || process.getuid?.() !== 0) return null
  try { accessSync('/dev/net/tun', constants.W_OK) } catch { return null }
  const d = mkdtempSync(join(tmpdir(), 'linea-'))
  execFileSync('gcc', ['-m32', '-g', '-O1', '-Wall', '-Wextra', '-Werror', '-Wno-int-to-pointer-cast', '-fsanitize=undefined', '-fno-sanitize-recover', '-DSITO="diretta.prova"', `-DSITO_PORTA=${PORTA}`, dove('../../mod3ds/prove/banco.c'), '-o', join(d, 'banco')], { stdio: 'inherit' })
  execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', join(d, 'k.pem'), '-out', join(d, 'c.pem'), '-days', '2', '-subj', '/CN=diretta.prova'], { stdio: 'ignore' })
  writeFileSync(join(d, 'bianco.sav'), gunzipSync(readFileSync(dove('./campioni/bianco.sav.gz')))); return d
})()

let q: ChildProcessWithoutNullStreams | null = null, dns: Socket | null = null, web: Server | null = null, servizio: ReturnType<typeof avviaServizio> | null = null, fuori = ''
const morto = () => { if (q && (q.exitCode !== null || q.signalCode)) throw Error(`il banco si è chiuso: ${q.exitCode ?? q.signalCode} [${fuori.trim()}]`) }
const spento = () => new Promise<void>(ok => { if (!q || q.exitCode !== null || q.signalCode) return ok(); q.once('exit', () => ok()); q.kill('SIGKILL') })
afterAll(async () => { await spento(); dns?.close(); servizio?.chiudi(); web?.closeAllConnections(); web?.close(); if (cartella) rmSync(cartella, { recursive: true, force: true }) })
async function accendi(ambiente: Record<string, string> = {}) {
  await spento(); fuori = ''; const p = (q = spawn(join(cartella!, 'banco'), ['IRAI', '0x' + B.toString(16), join(cartella!, 'bianco.sav'), '127.0.0.1', '52607'], { env: { ...process.env, TUN: '1', ...ambiente } })); p.stdin.on('error', () => {}); for (const x of [p.stdout, p.stderr]) x.on('data', t => { fuori += t })
  for (let i = 0; i < 100 && !networkInterfaces().taccuino0; i++) await dorme(20)
  dns?.close(); const s = (dns = createSocket('udp4')); s.on('message', (m, da) => { // Un nome che rimanda a un altro, poi l'indirizzo: come fa Render.
    const n = m.indexOf(0, 12) + 5, r = Buffer.concat([m.subarray(0, n), Buffer.from([0xc0, 12, 0, 5, 0, 1, 0, 0, 0, 9, 0, 4, 1, 0x78, 0xc0, 12, 0xc0, 12, 0, 1, 0, 1, 0, 0, 0, 9, 0, 4, 10, 77, 0, 1])]); r[2] = 0x81; r[3] = 0x80; r[7] = 2; s.send(r, da.port, da.address)
  }); await new Promise<void>((ok, no) => { s.once('error', no); s.bind(53, '10.77.0.1', () => ok()) })
}
async function apriServizio(opzioni: Parameters<typeof avviaServizio>[0] = {}) {
  servizio?.chiudi(); web?.closeAllConnections(); await new Promise<void>(ok => (web ? web.close(() => ok()) : ok()))
  servizio = avviaServizio({ segreto: 'prova', siti: ['https://taccuino.prova'], ...opzioni }); web = createServer({ key: readFileSync(join(cartella!, 'k.pem')), cert: readFileSync(join(cartella!, 'c.pem')), ca: readFileSync(join(cartella!, 'c.pem')) }); servizio.aggancia(web as never)
  await new Promise<void>(ok => web!.listen(PORTA, '0.0.0.0', ok))
}
const chiedi = (via: string, testate: Record<string, string> = {}) => new Promise<{ stato: number; testate: Record<string, unknown>; testo: string }>((ok, no) => { import('node:https').then(({ get }) => get({ host: '127.0.0.1', port: PORTA, path: via, headers: testate, ca: readFileSync(join(cartella!, 'c.pem')), servername: 'diretta.prova' }, r => { let t = ''; r.on('data', x => { t += x }); r.on('end', () => ok({ stato: r.statusCode!, testate: r.headers, testo: t })) }).on('error', no)) })
const trova = async (ms = 20000, si = (v: Vicino) => !!v.nome): Promise<Vicino> => { const t = Date.now(); for (;;) { const v = (JSON.parse((await chiedi('/vicini', { 'cf-connecting-ip': '10.77.0.2' })).testo) as Vicino[])[0]; if (v && si(v)) return v; morto(); if (Date.now() - t > ms) throw Error(`nessun 3DS dopo ${ms} ms [${fuori.trim()}]`); await dorme(50) } }
/** Un taccuino nel browser: ascolta come fa collega(). */
async function taccuino(chiave: string) {
  const { get } = await import('node:https'), x = { d: null as Diretta | null, l: NIENTE_LENTO, poco: 0, byte: 0, chiudi: () => {} }; let o: Onda | null = null, resto = ''
  await new Promise<void>(ok => { const g = get({ host: '127.0.0.1', port: PORTA, path: '/diretta?chiave=' + chiave, headers: { origin: 'https://taccuino.prova' }, ca: readFileSync(join(cartella!, 'c.pem')), servername: 'diretta.prova' }, r => { ok(); r.on('error', () => {}); r.on('data', t => {
    resto += t; x.byte += t.length; for (let i; (i = resto.indexOf('\n\n')) >= 0; resto = resto.slice(i + 2)) { const m = resto.slice(0, i), ev = /^event: (.*)$/m.exec(m)?.[1], dati = /^data: (.*)$/m.exec(m)?.[1]; if (!dati) continue; const j = JSON.parse(dati); if (ev === 'lente') { x.l = aggiungiLente(x.l, j as Lente); continue } if (ev === 'poco') x.poco++; o = ev === 'poco' ? unisci(o!, j as Partial<Onda>) : (j as Onda); x.d = leggiOnda(o, x.d ?? undefined) }
  }) }); g.on('error', () => {}); x.chiudi = () => g.destroy() }); return x
}
const finche = async (si: () => boolean, ms = 15000) => { const t = Date.now(); while (!si()) { morto(); if (Date.now() - t > ms) throw Error(`non è arrivato dopo ${ms} ms [${fuori.trim()}]`); await dorme(20) } }

describe.skipIf(!cartella)('il 3DS si collega da solo al sito', () => {
  it('trova il servizio, si fa riconoscere e manda tutta la partita', { timeout: 60000 }, async () => {
    await apriServizio(); await accendi(); const v = await trova(); expect(v).toMatchObject({ nome: 'Zoè', gioco: 'IRAI', stato: 'gioco' })
    const t = await taccuino(v.chiave); await finche(() => t.d?.stato === 'gioco' && !!t.l.box); expect([t.d!.partita!.nome, t.d!.partita!.squadra.length, t.l.box!.dentro.length > 0]).toEqual(['Zoè', 6, true])
    const prima = t.byte; q!.stdin.write(`scrivi 0x${(B + 0x33d60).toString(16)} ${0x3e + (0 << 16)}\n`); await finche(() => t.poco > 0); expect(t.byte - prima).toBeLessThan(3000); t.chiudi()
    // Solo chi è nella stessa casa lo vede; da fuori servono nome e numero.
    expect((await chiedi('/vicini', { 'cf-connecting-ip': '9.9.9.9' })).testo).toBe('[]'); expect((await chiedi('/vicini', { origin: 'https://altro.sito' })).stato).toBe(403); expect((await chiedi('/vicini', { origin: 'https://taccuino.prova' })).testate['access-control-allow-origin']).toBe('https://taccuino.prova')
    const id = t.d!.partita!.tid & 0xffff; expect(JSON.parse((await chiedi(`/cerca?nome=zo%C3%A8&id=${id}`, { 'cf-connecting-ip': '9.9.9.9' })).testo)).toMatchObject([{ chiave: v.chiave }]); expect((await chiedi(`/cerca?nome=Altro&id=${id}`, { 'cf-connecting-ip': '9.9.9.9' })).testo).toBe('[]')
    for (let i = 0; i < 9; i++) await chiedi('/cerca?nome=a&id=1', { 'cf-connecting-ip': '9.9.9.9' }); expect((await chiedi('/cerca?nome=a&id=1', { 'cf-connecting-ip': '9.9.9.9' })).stato).toBe(429)
  })
  it('se il servizio si riavvia, si ricollega con la stessa chiave', { timeout: 60000 }, async () => {
    const prima = await trova(); await apriServizio(); const v = await trova(30000); expect(v.chiave).toBe(prima.chiave)
  })
  it('regge i pacchetti persi, e il poco tempo che gli lascia un gioco occupato', { timeout: 90000 }, async () => {
    await apriServizio(); await accendi({ PERDI: '9', CHIUSE: '1' }); const v = await trova(60000), t = await taccuino(v.chiave); await finche(() => t.d?.stato === 'gioco'); expect(t.d!.partita!.nome).toBe('Zoè'); t.chiudi()
  })
  it('se in casa si accende il ponte, la partita va lì; quando si spegne, torna al sito', { timeout: 90000 }, async () => {
    await apriServizio(); await accendi(); await trova(); const p = avviaPonte({ porta: 52607, indirizzo: '127.0.0.1', battito: 500 }); await p.pronto
    try { await finche(() => p.onda().stato === 'gioco', 20000); await finche(() => fuori !== '' || true); let v: Vicino[] = [{} as Vicino]; for (let i = 0; i < 100 && v.length; i++) { v = JSON.parse((await chiedi('/vicini', { 'cf-connecting-ip': '10.77.0.2' })).testo); await dorme(50) } expect(v).toEqual([]) } finally { p.chiudi() }
    await trova(40000)
  })
})
