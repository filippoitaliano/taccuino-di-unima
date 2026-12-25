// Un 3DS finto, per vedere la diretta senza installare niente: «npm run finto3ds» in un secondo terminale, mentre gira «npm run dev».
// Racconta una breve avventura inventata partendo dalla partita di prova in src/prove/campioni.
import { createSocket } from 'node:dgram'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const PORTA = +(process.env.PORTA ?? 52533), CARICO = 896, DIM_VIVA = 224
export const PARTI = [[0x18400, 0x9c0], [0x19400, 0x68], [0x18e00, 0x534], [0x19500, 0x9c], [0x21200, 0xec], [0x20100, 0x3ec], [0x21600, 0x4d4], [0x1d900, 0x5c], [0x20e00, 0x1cc], [0, 0x18400]]
export function fintoDs({ porta = PORTA, ponte = '127.0.0.1', passo = 12, sito = '' } = {}) {
  const ram = gunzipSync(readFileSync(new URL('../src/prove/campioni/bianco.sav.gz', import.meta.url))).subarray(0, 0x24000), sock = createSocket('udp4'), viva = Buffer.alloc(DIM_VIVA); let aperta = true, seq = 0, coda = [], muto = false
  const manda = (tipo, a, corpo = Buffer.alloc(0)) => { if (muto) return; const t = Buffer.alloc(20); t.write('TUN1', 0, 'latin1'); t[4] = tipo; t[5] = aperta ? 1 : 0; t.writeUInt16LE(seq++ & 0xffff, 6); t.write('IRAI', 8, 'latin1'); t.writeUInt32LE(a, 12); const b = Buffer.concat([t, corpo]); if (!sito) sock.send(b, porta, ponte, () => {}); else if (filo.readyState === 1) filo.send(b) }
  // Con `sito` si collega al servizio della diretta, come fa il modulo vero quando in casa non c'è un ponte.
  const filo = sito ? new WebSocket(`${sito.replace(/^http/, 'ws')}/3ds/${randomBytes(16).toString('hex')}`) : null, sente = m => { if (m.toString('latin1', 0, 4) === 'TUN1' && m[4] === 0x81 && m[5] & 1 && aperta) { coda = []; for (const [i] of PARTI) pezzo(i); mandaViva() } }
  if (filo) { filo.binaryType = 'arraybuffer'; filo.onopen = () => manda(1, 0); filo.onmessage = e => sente(Buffer.from(e.data)); filo.onerror = () => console.log('Il servizio non risponde: ' + sito) }
  /** L'orologio della console: avvio `minuti` fa, di norma adesso. */
  const orologio = (d = new Date(), mezzi = 0) => { const n = x => Math.floor(x / 10) * 16 + (x % 10); Buffer.from([n(d.getFullYear() % 100), n(d.getMonth() + 1), n(d.getDate()), d.getDay(), n(d.getHours()), n(d.getMinutes()), n(d.getSeconds()), 0]).copy(viva, 212); viva.writeUInt32LE(mezzi, 220) }; orologio()
  const pezzo = ini => { const p = PARTI.find(x => x[0] === ini); for (let i = 0; i < p[1]; i += CARICO) coda.push([2, ini + i, () => ram.subarray(ini + i, ini + Math.min(p[1], i + CARICO))]) }, mandaViva = () => coda.push([3, 0, () => viva])
  sock.on('message', sente)
  const t = setInterval(() => { const x = coda.shift(); if (x) manda(x[0], x[1], Buffer.from(x[2]())) }, passo), b = setInterval(() => (aperta ? mandaViva() : manda(1, 0)), 1500); manda(1, 0)
  return {
    ram, viva, pezzo, mandaViva, sock, orologio,
    /** Cambia quanti ne hai di un oggetto già in borsa. */
    oggetto(id, n) { for (let o = 0x18400; o < 0x18d98; o += 4) if (ram.readUInt16LE(o) === id) { ram.writeUInt16LE(n, o + 2); pezzo(0x18400) } },
    titolo(x) { aperta = !x; coda = []; manda(1, 0) }, zitto(x) { muto = x },
    mappa(n) { viva.writeUInt16LE(n, 0); mandaViva() }, medaglie(n) { ram[0x21204] = (1 << n) - 1; pezzo(0x21200) },
    /** lati: per ogni parte della lotta, [specie, ps, psMax, livello] di chi è davanti. */
    lotta(lati, doppia = 0) { viva.fill(0, 2, 212); viva[2] = doppia; lati.forEach((l, i) => { const o = 4 + i * 52; viva[o] = l.length; l.forEach(([id, ps, max, liv], k) => { const q = o + 4 + k * 16; viva.writeUInt16LE(id, q); viva.writeUInt16LE(max, q + 2); viva.writeUInt16LE(ps, q + 4); viva.writeUInt32LE(liv, q + 12) }) }); mandaViva() },
    chiudi() { clearInterval(t); clearInterval(b); filo?.close(); try { sock.close() } catch { /* già chiuso */ } },
  }
}
if (process.argv[1]?.endsWith('finto3ds.mjs')) {
  const d = fintoDs({ sito: process.argv[2] ?? '' }), dopo = s => new Promise(ok => setTimeout(ok, s * 1000)), mio = (ps = 11) => [[499, ps, 103, 31]]; d.medaglie(3); d.mappa(28)
  console.log('Un 3DS finto sta giocando. Guarda «Dal 3DS» nel taccuino. Ctrl+C per smettere.')
  for (;;) {
    d.medaglie(3); d.mappa(326); await dopo(6); d.mappa(157); await dopo(4)
    for (const ps of [62, 40, 17]) { d.lotta([mio(ps === 62 ? 11 : 8), [[554, ps, 62, 21]]]); await dopo(3) } d.lotta([]); await dopo(4)
    d.mappa(62); await dopo(6); d.mappa(63); await dopo(3)
    for (const ps of [80, 55, 21, 0]) { d.lotta([mio(ps === 80 ? 11 : 6), [[523, ps, 80, 27]]]); await dopo(3) } d.lotta([]); d.medaglie(4); await dopo(14)
  }
}
