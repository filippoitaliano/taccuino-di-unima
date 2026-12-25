// La diretta sul sito vero: il 3DS si collega qui da solo (WebSocket cifrato, mod3ds/modulo/linea.h) e il taccuino, ovunque sia aperto, ascolta.
// Gira su Render come servizio gratuito: node ponte/servizio.ts. Non scrive niente su disco: se si riavvia, il 3DS rimanda tutto.
import { createHmac, randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { pathToFileURL } from 'node:url'
import { WebSocketServer, type WebSocket } from 'ws'
import { avviaRicevitore, eccomi, type Ricevitore } from './ricevitore.ts'

interface Canale { r: Ricevitore; console: WebSocket | null; ip: string; visto: number }
/** Un 3DS collegato, come lo vede chi deve riconoscerlo. */
export interface Vicino { chiave: string; stato: string; gioco: string; nome: string | null; ore: number; minuti: number }
interface Opzioni { segreto?: string; siti?: string[]; silenzio?: number; dimentica?: number; avvisa?: (t: string) => void }
const MAX_CANALI = 100, MAX_FILI = 8, MAX_3DS_PER_IP = 6, IN_CASA = /^http:\/\/(localhost|127\.0\.0\.1|10\.[\d.]+|192\.168\.[\d.]+|172\.(1[6-9]|2\d|3[01])\.[\d.]+)(:\d+)?$/

export function avviaServizio({ segreto = randomBytes(16).toString('hex'), siti = [], silenzio = 20000, dimentica = 600000, avvisa = () => {} }: Opzioni = {}) {
  const canali = new Map<string, Canale>(), prove = new Map<string, number>(), porta = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false })
  // Dal nome del 3DS alla chiave per ascoltarlo: chi conosce l'uno non ricava l'altra.
  const chiaveDi = (nome: string) => createHmac('sha256', segreto).update(nome).digest('hex').slice(0, 32)
  // Cloudflare, davanti a Render, dice da dove viene davvero la richiesta.
  const ipDi = (q: IncomingMessage) => { const x = q.headers['cf-connecting-ip'] ?? q.headers['x-forwarded-for']; return ((Array.isArray(x) ? x[0] : x)?.split(',')[0].trim() || q.socket.remoteAddress || '').replace(/^::ffff:/, '') }
  const canale = (chiave: string): Canale | null => {
    const c = canali.get(chiave); if (c) return c; if (canali.size >= MAX_CANALI) return null
    const n: Canale = { r: avviaRicevitore({ avvisa: t => t && avvisa(`${chiave.slice(0, 6)}  ${t}`) }), console: null, ip: '', visto: Date.now() }; canali.set(chiave, n); return n
  }
  const scheda = (chiave: string, c: Canale): Vicino => {
    const p = c.r.pezzo('persona'); let nome: string | null = null
    if (p) { nome = ''; for (let i = 0; i < 8; i++) { const x = p.readUInt16LE(4 + i * 2); if (x === 0xffff) break; nome += String.fromCharCode(x) } }
    return { chiave, stato: c.r.onda().stato, gioco: c.r.onda().gioco, nome, ore: p?.readUInt16LE(0x24) ?? 0, minuti: p?.[0x26] ?? 0 }
  }
  const vivi = () => [...canali].filter(([, c]) => c.console)

  function richiesta(q: IncomingMessage, r: ServerResponse) {
    const u = new URL(q.url ?? '/', 'http://qui'), da = q.headers.origin, amico = !da || siti.includes(da) || IN_CASA.test(da), testate: Record<string, string> = { 'Cache-Control': 'no-store', Vary: 'Origin', 'X-Robots-Tag': 'noindex', ...(da && amico ? { 'Access-Control-Allow-Origin': da } : {}) }
    const di = (n: number, x: unknown) => { r.writeHead(n, { 'Content-Type': 'application/json; charset=utf-8', ...testate }).end(JSON.stringify(x)) }
    if (q.method !== 'GET') return di(405, { errore: 'Qui si legge soltanto.' })
    if (u.pathname === '/' || u.pathname === '/salute') return di(200, { servizio: 'La diretta del Taccuino di Unima' })
    if (!amico) return di(403, { errore: 'Questo servizio risponde solo al suo taccuino.' })
    if (u.pathname === '/vicini') { const ip = ipDi(q); return di(200, vivi().filter(([, c]) => c.ip === ip).map(([k, c]) => scheda(k, c))) }
    if (u.pathname === '/cerca') { // Da un'altra rete: nome e numero ID, come stanno sulla Scheda Allenatore.
      const ip = ipDi(q), n = (prove.get(ip) ?? 0) + 1; prove.set(ip, n); if (n > 10) return di(429, { errore: 'Troppi tentativi: aspetta un minuto.' })
      const nome = (u.searchParams.get('nome') ?? '').trim().toLowerCase(), id = Number(u.searchParams.get('id') || NaN); if (!nome || !Number.isInteger(id)) return di(400, { errore: 'Servono nome e numero ID.' })
      return di(200, vivi().filter(([, c]) => c.r.pezzo('persona')?.readUInt16LE(0x14) === id).map(([k, c]) => scheda(k, c)).filter(x => x.nome?.toLowerCase() === nome))
    }
    if (u.pathname === '/diretta') {
      const k = u.searchParams.get('chiave') ?? ''; if (!/^[0-9a-f]{32}$/.test(k)) return di(400, { errore: 'Manca la chiave.' })
      const c = canale(k); if (!c || c.r.quanti() >= MAX_FILI) return di(503, { errore: 'Troppi collegamenti.' })
      c.visto = Date.now(); q.on('close', () => { c.visto = Date.now() }); return c.r.apri(q, r, testate)
    }
    di(404, { errore: 'Qui non c’è niente.' })
  }

  function accogli(ws: WebSocket, nome: string, ip: string) {
    const chiave = chiaveDi(nome), c = canale(chiave); if (!c) return ws.close(1013)
    c.console?.terminate(); c.console = ws; c.ip = ip; c.visto = Date.now(); avvisa(`${chiave.slice(0, 6)}  Un 3DS si è collegato.`)
    ws.on('message', (m, binario) => {
      if (!binario || c.console !== ws) return
      const x = c.r.ricevi(m as Buffer); if (x === null) return ws.close(1008); c.visto = Date.now(); if (x) ws.send(eccomi(true))
    })
    ws.on('error', () => {}); ws.on('close', () => { if (c.console !== ws) return; c.console = null; if (c.r.stato() !== 'cerco') c.r.cambia('perso') })
  }
  const giro = setInterval(() => {
    const t = Date.now()
    for (const [k, c] of canali) {
      if (c.console && t - c.visto > silenzio) { c.console.terminate(); continue }
      if (!c.console && !c.r.quanti() && t - c.visto > dimentica) { c.r.chiudi(); canali.delete(k) }
    }
  }, Math.min(5000, silenzio)), vita = setInterval(() => { for (const c of canali.values()) c.r.batti() }, 15000), minuto = setInterval(() => prove.clear(), 60000)
  for (const x of [giro, vita, minuto]) x.unref()

  return {
    chiaveDi, richiesta,
    /** Mette il servizio su un server web, cifrato o no. */
    aggancia(s: Server) {
      s.on('request', richiesta); s.on('upgrade', (q, presa, testa) => {
        const nome = /^\/3ds\/([0-9a-f]{32})$/.exec(q.url ?? '')?.[1], ip = ipDi(q); presa.on('error', () => {})
        if (!nome || vivi().filter(([k, c]) => c.ip === ip && k !== chiaveDi(nome)).length >= MAX_3DS_PER_IP) return void presa.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
        porta.handleUpgrade(q, presa, testa, ws => accogli(ws, nome, ip))
      })
    },
    chiudi() { for (const x of [giro, vita, minuto]) clearInterval(x); for (const c of canali.values()) { c.console?.terminate(); c.r.chiudi() } canali.clear(); porta.close() },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = createServer(), x = avviaServizio({ segreto: process.env.SEGRETO, siti: (process.env.SITI ?? '').split(',').filter(Boolean), avvisa: t => console.log(t) }), porta = Number(process.env.PORT) || 10000
  x.aggancia(s); s.listen(porta, '0.0.0.0', () => console.log(`La diretta ascolta sulla porta ${porta}.`))
  process.on('SIGTERM', () => { x.chiudi(); s.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref() })
}
