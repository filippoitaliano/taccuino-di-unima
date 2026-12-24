// Il ponte: riceve la partita dal 3DS (UDP, rete di casa) e la passa al taccuino aperto nel browser (EventSource).
// Un browser non può ricevere UDP: per questo serve un computer acceso con «npm run gioca» o «npm run dev».
import { createSocket } from 'node:dgram'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { networkInterfaces } from 'node:os'
import type { Plugin } from 'vite'
import { LENTI, PEZZI, type Lente, type NomeLento, type NomePezzo, type Onda, type StatoOnda } from '../src/lib/pezzi.ts'

export const PORTA = 52533
const TESTA = 20, CARICO = 896, CIAO = 1, PEZZO = 2, VIVA = 3, ECCOMI = 0x81, DIM_VIVA = 224
const NOMI = Object.keys(PEZZI) as NomePezzo[], LENTE = Object.keys(LENTI) as NomeLento[]
/** L'orologio della console: data e ora all'accensione (BCD, come le scrive il DS) più il tempo passato. Con il coperchio chiuso il conto si ferma. */
export interface Orologio { avvio: string; scarto: number; certo: boolean }
export function guardaOra(b: Buffer, prima: Orologio | null, adesso = Date.now()): Orologio | null {
  const n = (x: number) => (x >> 4) * 10 + (x & 15), [a, me, g, , h, mi, s] = [...b.subarray(0, 7)].map((x, i) => n(i === 4 ? x & 0x3f : x)); if (me < 1 || me > 12 || g < 1 || g > 31 || h > 23 || mi > 59 || s > 59 || a > 99) return prima
  const avvio = b.toString('hex', 0, 8), mezzi = b.readUInt32LE(8), scarto = new Date(2000 + a, me - 1, g, h, mi, s).getTime() + mezzi * 30000 - adesso, certo = mezzi < 6
  // Il conto può solo restare indietro, se il 3DS ha dormito: vale la misura più avanti.
  return prima?.avvio === avvio ? { avvio, scarto: Math.max(prima.scarto, scarto), certo: prima.certo || certo } : { avvio, scarto, certo }
}
/** Quanto fidarsi: visto dall'accensione, o avanti rispetto al computer, è giusto. Se invece è indietro forse ha solo dormito, e vale l'ora del computer. */
export const scartoDi = (o: Orologio) => (Math.abs(o.scarto) < 90000 || (!o.certo && o.scarto < 0) ? 0 : Math.round(o.scarto / 1000) * 1000)

interface Opzioni { porta?: number; indirizzo?: string; battito?: number; silenzio?: number; avvisa?: (t: string) => void }

export function avviaPonte({ porta = PORTA, indirizzo = '0.0.0.0', battito = 4000, silenzio = 9000, avvisa = () => {} }: Opzioni = {}) {
  const sock = createSocket({ type: 'udp4', reuseAddr: false }), ascolto = new Set<(o: Onda) => void>(), piano = new Set<(l: Lente) => void>(), fili = new Set<ServerResponse>()
  let dove: { ip: string; porta: number } | null = null, sentito = 0, stato: StatoOnda = 'cerco', gioco = '', viva: string | null = null, ora: Orologio | null = null, tempo: NodeJS.Timeout | null = null, webPorta = 0
  let dati = new Map<NomePezzo, Buffer>(), fette = new Set<number>(), lenti = new Map<NomeLento, { b: Buffer; ho: Set<number> }>(), nuove = new Set<NomeLento>(), calma: NodeJS.Timeout | null = null
  const attese = NOMI.reduce((n, k) => n + Math.ceil(PEZZI[k].lun / CARICO), 0), intero = () => fette.size === attese
  const indirizzi = () => Object.values(networkInterfaces()).flat().filter(x => x && x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254.')).map(x => `http://${x!.address}:${webPorta}`)
  const onda = (): Onda => ({ stato: stato === 'gioco' && !intero() ? 'titolo' : stato, gioco, pezzi: intero() ? (Object.fromEntries(NOMI.map(k => [k, dati.get(k)!.toString('base64')])) as Onda['pezzi']) : null, viva, scarto: ora && scartoDi(ora), indirizzi: webPorta ? indirizzi() : [] })
  const di = () => { if (tempo) return; tempo = setTimeout(() => { tempo = null; const o = onda(), t = `data: ${JSON.stringify(o)}\n\n`; for (const f of ascolto) f(o); for (const r of fili) r.write(t) }, 90) }
  /** I pezzi lenti già completi. Con `solo`, soltanto quelli. */
  const lente = (solo?: Set<NomeLento>): Lente => Object.fromEntries([...lenti].filter(([k, x]) => (!solo || solo.has(k)) && x.ho.size === Math.ceil(LENTI[k].lun / CARICO)).map(([k, x]) => [k, x.b.toString('base64')]))
  const diLente = () => { if (calma) return; calma = setTimeout(() => { calma = null; const l = lente(nuove); if (!Object.keys(l).length) return; for (const k of Object.keys(l)) nuove.delete(k as NomeLento); const t = `event: lente\ndata: ${JSON.stringify(l)}\n\n`; for (const f of piano) f(l); for (const r of fili) r.write(t) }, 1200) }
  const cambia = (s: StatoOnda) => { if (s !== stato) { stato = s; avvisa({ cerco: 'Aspetto il 3DS…', titolo: 'Il 3DS è in rete: apri la partita.', gioco: 'Partita in diretta.', perso: 'Il 3DS non risponde più.', occupato: '' }[s]); di() } }
  const dimentica = () => { dati = new Map(); fette = new Set(); lenti = new Map(); nuove = new Set(); viva = null }
  const eccomi = (tutto: boolean) => { if (!dove) return; const b = Buffer.alloc(TESTA); b.write('TUN1', 0, 'latin1'); b[4] = ECCOMI; b[5] = tutto ? 1 : 0; sock.send(b, dove.porta, dove.ip, () => {}) }
  sock.on('message', (m, da) => {
    if (m.length < TESTA || m.toString('latin1', 0, 4) !== 'TUN1' || m[4] > 3) return
    const tipo = m[4], aperta = m[5] === 1, g = m.toString('latin1', 8, 12), a = m.readUInt32LE(12), corpo = m.subarray(TESTA); if (!/^IR[AB][A-Z]$/.test(g)) return
    const nuovo = !dove || dove.ip !== da.address || dove.porta !== da.port || g !== gioco; if (nuovo) { dimentica(); gioco = g } dove = { ip: da.address, porta: da.port }; sentito = Date.now()
    if (tipo === CIAO || nuovo) eccomi(true)
    if (!aperta) { if (stato !== 'titolo') dimentica(); cambia('titolo'); return }
    if (tipo === PEZZO) {
      const k = NOMI.find(n => a >= PEZZI[n].ini && a + corpo.length <= PEZZI[n].ini + PEZZI[n].lun)
      const l = k ? undefined : LENTE.find(n => a >= LENTI[n].ini && a + corpo.length <= LENTI[n].ini + LENTI[n].lun)
      if (l) { const o = a - LENTI[l].ini; if (o % CARICO || corpo.length !== Math.min(CARICO, LENTI[l].lun - o)) return; const x = lenti.get(l) ?? { b: Buffer.alloc(LENTI[l].lun), ho: new Set<number>() }; lenti.set(l, x); if (!x.ho.has(a) || !x.b.subarray(o, o + corpo.length).equals(corpo)) { corpo.copy(x.b, o); x.ho.add(a); nuove.add(l); diLente() } cambia('gioco'); return }
      if (!k || (a - PEZZI[k].ini) % CARICO) return
      const b = dati.get(k) ?? Buffer.alloc(PEZZI[k].lun), prima = b.subarray(a - PEZZI[k].ini, a - PEZZI[k].ini + corpo.length); dati.set(k, b)
      if (fette.has(a) && prima.equals(corpo)) { cambia('gioco'); return } corpo.copy(b, a - PEZZI[k].ini); fette.add(a); di()
    } else if (tipo === VIVA && corpo.length === DIM_VIVA) { ora = guardaOra(corpo.subarray(212), ora); const v = corpo.toString('base64'); if (v !== viva) { viva = v; di() } }
    cambia('gioco')
  })
  sock.on('error', e => { cambia('occupato'); avvisa((e as NodeJS.ErrnoException).code === 'EADDRINUSE' ? 'Il ponte è già aperto in un’altra finestra: chiudi quella e riprova.' : 'Il ponte non parte: ' + e.message); try { sock.close() } catch { /* già chiuso */ } })
  sock.bind(porta, indirizzo)
  const cuore = setInterval(() => { if (!dove) return; if (Date.now() - sentito > silenzio) { if (stato === 'gioco' || stato === 'titolo') cambia('perso'); return } eccomi(stato === 'gioco' && !intero()) }, battito); cuore.unref()
  const vita = setInterval(() => { for (const r of fili) r.write(': qui\n\n') }, 15000); vita.unref()
  return {
    onda, lente, ascoltaLente: (f: (l: Lente) => void) => { piano.add(f); return () => piano.delete(f) }, ascolta: (f: (o: Onda) => void) => { ascolto.add(f); return () => ascolto.delete(f) }, /** Vero quando ascolta, falso se non è riuscito a partire. */ pronto: new Promise<boolean>(ok => { sock.once('listening', () => ok(true)); sock.once('error', () => ok(false)) }),
    /** Risponde alle richieste del taccuino. Restituisce falso se la richiesta non è per il ponte. */
    gestisci(q: IncomingMessage, r: ServerResponse): boolean {
      if (q.url?.split('?')[0] !== '/diretta') return false
      if (q.method !== 'GET') { r.writeHead(405).end(); return true }
      webPorta = q.socket.localPort ?? 0; r.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); r.write(`retry: 2000\ndata: ${JSON.stringify(onda())}\n\n`); if (stato === 'gioco' || stato === 'perso') r.write(`event: lente\ndata: ${JSON.stringify(lente())}\n\n`); fili.add(r); q.on('close', () => fili.delete(r)); return true
    },
    chiudi() { clearInterval(cuore); clearInterval(vita); if (tempo) clearTimeout(tempo); if (calma) clearTimeout(calma); for (const r of fili) r.end(); try { sock.close() } catch { /* già chiuso */ } },
  }
}
/** Il ponte dentro Vite: si apre da solo con «npm run dev» e «npm run gioca». */
export function ponte3ds(): Plugin {
  const apri = (s: { middlewares: { use: (f: (q: IncomingMessage, r: ServerResponse, n: () => void) => void) => unknown }; httpServer: { on: (e: 'close', f: () => void) => unknown } | null }) => {
    if (process.env.VITEST) return
    const p = avviaPonte({ avvisa: t => console.log('  3DS  ' + t) }); s.middlewares.use((q, r, n) => { if (!p.gestisci(q, r)) n() }); s.httpServer?.on('close', () => p.chiudi())
  }
  return { name: 'ponte-3ds', configureServer: s => apri(s as never), configurePreviewServer: s => apri(s as never) }
}
