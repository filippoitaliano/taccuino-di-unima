// Il ponte: riceve la partita dal 3DS (UDP, rete di casa) e la passa al taccuino aperto nel browser (EventSource).
// Un browser non può ricevere UDP: per questo serve un computer acceso con «npm run gioca» o «npm run dev».
import { createSocket } from 'node:dgram'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { networkInterfaces } from 'node:os'
import type { Plugin } from 'vite'
import { avviaRicevitore, eccomi, TESTA } from './ricevitore.ts'

export const PORTA = 52533

interface Opzioni { porta?: number; indirizzo?: string; battito?: number; silenzio?: number; avvisa?: (t: string) => void }

export function avviaPonte({ porta = PORTA, indirizzo = '0.0.0.0', battito = 4000, silenzio = 9000, avvisa = () => {} }: Opzioni = {}) {
  let dove: { ip: string; porta: number } | null = null, sentito = 0, webPorta = 0
  const sock = createSocket({ type: 'udp4', reuseAddr: false })
  const indirizzi = () => (webPorta ? Object.values(networkInterfaces()).flat().filter(x => x && x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254.')).map(x => `http://${x!.address}:${webPorta}`) : [])
  const c = avviaRicevitore({ avvisa, indirizzi }), rispondi = (tutto: boolean) => { if (dove) sock.send(eccomi(tutto), dove.porta, dove.ip, () => {}) }
  sock.on('message', (m, da) => {
    if (m.length < TESTA) return
    const r = c.ricevi(m, !!dove && (dove.ip !== da.address || dove.porta !== da.port)); if (r === null) return
    dove = { ip: da.address, porta: da.port }; sentito = Date.now(); if (r) rispondi(true)
  })
  sock.on('error', e => { c.cambia('occupato'); avvisa((e as NodeJS.ErrnoException).code === 'EADDRINUSE' ? 'Il ponte è già aperto in un’altra finestra: chiudi quella e riprova.' : 'Il ponte non parte: ' + e.message); try { sock.close() } catch { /* già chiuso */ } })
  sock.bind(porta, indirizzo)
  const cuore = setInterval(() => { if (!dove) return; if (Date.now() - sentito > silenzio) { if (c.stato() === 'gioco' || c.stato() === 'titolo') c.cambia('perso'); return } rispondi(c.stato() === 'gioco' && !c.intero()) }, battito); cuore.unref()
  const vita = setInterval(c.batti, 15000); vita.unref()
  return {
    onda: c.onda, lente: c.lente, ascolta: c.ascolta, ascoltaLente: c.ascoltaLente, /** Vero quando ascolta, falso se non è riuscito a partire. */ pronto: new Promise<boolean>(ok => { sock.once('listening', () => ok(true)); sock.once('error', () => ok(false)) }),
    /** Risponde alle richieste del taccuino. Restituisce falso se la richiesta non è per il ponte. */
    gestisci(q: IncomingMessage, r: ServerResponse): boolean {
      if (q.url?.split('?')[0] !== '/diretta') return false
      if (q.method !== 'GET') { r.writeHead(405).end(); return true }
      webPorta = q.socket.localPort ?? 0; c.apri(q, r); return true
    },
    chiudi() { clearInterval(cuore); clearInterval(vita); c.chiudi(); try { sock.close() } catch { /* già chiuso */ } },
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
