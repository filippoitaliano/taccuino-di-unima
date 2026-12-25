// Rimette insieme la partita dai messaggi del 3DS e la passa ai taccuini aperti (EventSource).
// Lo usano in due: il ponte di casa (ponte.ts, via UDP) e il servizio della diretta sul sito (servizio.ts, via WebSocket).
import type { IncomingMessage, ServerResponse } from 'node:http'
import { differenza, LENTI, PEZZI, type Lente, type NomeLento, type NomePezzo, type Onda, type StatoOnda } from '../src/lib/pezzi.ts'

export const TESTA = 20
const CARICO = 896, CIAO = 1, PEZZO = 2, VIVA = 3, ECCOMI = 0x81, DIM_VIVA = 224
const NOMI = Object.keys(PEZZI) as NomePezzo[], LENTE = Object.keys(LENTI) as NomeLento[]
/** L'orologio della console: data e ora all'accensione (BCD, come le scrive il DS) più il tempo passato. Con il coperchio chiuso il conto si ferma. */
export interface Orologio { avvio: string; scarto: number; certo: boolean }
export function guardaOra(b: Buffer, prima: Orologio | null, adesso = Date.now()): Orologio | null {
  const n = (x: number) => (x >> 4) * 10 + (x & 15), [a, me, g, , h, mi, s] = [...b.subarray(0, 7)].map((x, i) => n(i === 4 ? x & 0x3f : x)); if (me < 1 || me > 12 || g < 1 || g > 31 || h > 23 || mi > 59 || s > 59 || a > 99) return prima
  const avvio = b.toString('hex', 0, 8), mezzi = b.readUInt32LE(8), scarto = Date.UTC(2000 + a, me - 1, g, h, mi, s) + mezzi * 30000 - adesso, certo = mezzi < 6
  // Il conto può solo restare indietro, se il 3DS ha dormito: vale la misura più avanti.
  return prima?.avvio === avvio ? { avvio, scarto: Math.max(prima.scarto, scarto), certo: prima.certo || certo } : { avvio, scarto, certo }
}

/** «Sono qui»; con `tutto`, anche «rimandami tutto da capo». */
export const eccomi = (tutto: boolean) => { const b = Buffer.alloc(TESTA); b.write('TUN1', 0, 'latin1'); b[4] = ECCOMI; b[5] = tutto ? 1 : 0; return b }

export function avviaRicevitore({ avvisa = () => {}, indirizzi = () => [] }: { avvisa?: (t: string) => void; indirizzi?: () => string[] } = {}) {
  const ascolto = new Set<(o: Onda) => void>(), piano = new Set<(l: Lente) => void>(), fili = new Set<ServerResponse>()
  let stato: StatoOnda = 'cerco', gioco = '', viva: string | null = null, ora: Orologio | null = null, tempo: NodeJS.Timeout | null = null, calma: NodeJS.Timeout | null = null, detta: Onda | null = null
  let dati = new Map<NomePezzo, Buffer>(), fette = new Set<number>(), lenti = new Map<NomeLento, { b: Buffer; ho: Set<number> }>(), nuove = new Set<NomeLento>()
  const attese = NOMI.reduce((n, k) => n + Math.ceil(PEZZI[k].lun / CARICO), 0), intero = () => fette.size === attese
  const onda = (): Onda => ({ stato: stato === 'gioco' && !intero() ? 'titolo' : stato, gioco, pezzi: intero() ? (Object.fromEntries(NOMI.map(k => [k, dati.get(k)!.toString('base64')])) as Onda['pezzi']) : null, viva, orologio: ora && { scarto: ora.scarto, certo: ora.certo }, indirizzi: indirizzi() })
  // Solo ciò che è cambiato: mentre si cammina sono poche centinaia di byte invece di novemila.
  const di = () => { if (tempo) return; tempo = setTimeout(() => { tempo = null; const o = onda(), t = detta ? `event: poco\ndata: ${JSON.stringify(differenza(detta, o))}\n\n` : `data: ${JSON.stringify(o)}\n\n`; detta = o; for (const f of ascolto) f(o); for (const r of fili) r.write(t) }, 90) }
  /** I pezzi lenti già completi. Con `solo`, soltanto quelli. */
  const lente = (solo?: Set<NomeLento>): Lente => Object.fromEntries([...lenti].filter(([k, x]) => (!solo || solo.has(k)) && x.ho.size === Math.ceil(LENTI[k].lun / CARICO)).map(([k, x]) => [k, x.b.toString('base64')]))
  const diLente = () => { if (calma) return; calma = setTimeout(() => { calma = null; const l = lente(nuove); if (!Object.keys(l).length) return; for (const k of Object.keys(l)) nuove.delete(k as NomeLento); const t = `event: lente\ndata: ${JSON.stringify(l)}\n\n`; for (const f of piano) f(l); for (const r of fili) r.write(t) }, 1200) }
  const cambia = (s: StatoOnda) => { if (s !== stato) { stato = s; avvisa({ cerco: 'Aspetto il 3DS…', titolo: 'Il 3DS è in rete: apri la partita.', gioco: 'Partita in diretta.', perso: 'Il 3DS non risponde più.', occupato: '' }[s]); di() } }
  const dimentica = () => { dati = new Map(); fette = new Set(); lenti = new Map(); nuove = new Set(); viva = null }
  const pezzo = (a: number, corpo: Buffer) => {
    const k = NOMI.find(n => a >= PEZZI[n].ini && a + corpo.length <= PEZZI[n].ini + PEZZI[n].lun)
    if (k) {
      if ((a - PEZZI[k].ini) % CARICO) return false
      const b = dati.get(k) ?? Buffer.alloc(PEZZI[k].lun), o = a - PEZZI[k].ini; dati.set(k, b)
      if (!fette.has(a) || !b.subarray(o, o + corpo.length).equals(corpo)) { corpo.copy(b, o); fette.add(a); di() }
      return true
    }
    const l = LENTE.find(n => a >= LENTI[n].ini && a + corpo.length <= LENTI[n].ini + LENTI[n].lun); if (!l) return false
    const o = a - LENTI[l].ini; if (o % CARICO || corpo.length !== Math.min(CARICO, LENTI[l].lun - o)) return false
    const x = lenti.get(l) ?? { b: Buffer.alloc(LENTI[l].lun), ho: new Set<number>() }; lenti.set(l, x)
    if (!x.ho.has(a) || !x.b.subarray(o, o + corpo.length).equals(corpo)) { corpo.copy(x.b, o); x.ho.add(a); nuove.add(l); diLente() }
    return true
  }
  return {
    onda, lente, intero, cambia, stato: () => stato, quanti: () => fili.size, /** Un pezzo della partita, se c'è già tutta. */ pezzo: (k: NomePezzo) => (intero() ? dati.get(k)! : null),
    ascolta: (f: (o: Onda) => void) => { ascolto.add(f); return () => ascolto.delete(f) }, ascoltaLente: (f: (l: Lente) => void) => { piano.add(f); return () => piano.delete(f) },
    /** Un messaggio del 3DS. `altro`: viene da una console diversa da prima. Dice cosa rispondere: rimanda tutto (vero), niente (falso); `null` se il messaggio non è nostro. */
    ricevi(m: Buffer, altro = false): boolean | null {
      if (m.length < TESTA || m.toString('latin1', 0, 4) !== 'TUN1' || m[4] < CIAO || m[4] > VIVA) return null
      const tipo = m[4], g = m.toString('latin1', 8, 12), corpo = m.subarray(TESTA); if (!/^IR[AB][A-Z]$/.test(g)) return null
      const nuovo = altro || g !== gioco; if (nuovo) { dimentica(); gioco = g }
      if (m[5] !== 1) { if (stato !== 'titolo') dimentica(); cambia('titolo'); return tipo === CIAO || nuovo }
      if (tipo === PEZZO) { if (pezzo(m.readUInt32LE(12), corpo)) cambia('gioco') }
      else { if (tipo === VIVA && corpo.length === DIM_VIVA) { ora = guardaOra(corpo.subarray(212), ora); const v = corpo.toString('base64'); if (v !== viva) { viva = v; di() } } cambia('gioco') }
      return tipo === CIAO || nuovo
    },
    /** Apre il filo con un taccuino. */
    apri(q: IncomingMessage, r: ServerResponse, testate: Record<string, string> = {}) {
      r.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', ...testate }); r.write(`retry: 2000\ndata: ${JSON.stringify(onda())}\n\n`)
      if (stato === 'gioco' || stato === 'perso') r.write(`event: lente\ndata: ${JSON.stringify(lente())}\n\n`)
      fili.add(r); q.on('close', () => fili.delete(r))
    },
    /** Tiene svegli i fili: senza traffico, chi sta in mezzo li chiuderebbe. */
    batti() { for (const r of fili) r.write(': qui\n\n') },
    chiudi() { if (tempo) clearTimeout(tempo); if (calma) clearTimeout(calma); for (const r of fili) r.end(); fili.clear() },
  }
}
export type Ricevitore = ReturnType<typeof avviaRicevitore>
