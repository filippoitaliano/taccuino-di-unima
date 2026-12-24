// Lettore di Pokémon Bianco e Nero: salvataggi (.sav) e memoria di gioco, che hanno la stessa disposizione.
// Riferimenti: la documentazione di PKHeX per il formato, verificata con salvataggi generati da PKHeX (src/prove/gen5.test.ts).
import { DEX, MOSSE } from './dati'
import { leggiBorsa, type Borsa } from './borsa'
import { PEZZI } from './pezzi'

/** Una copia del salvataggio di Bianco/Nero. Il file ne contiene due, una di riserva. */
export const DIM = 0x24000
export interface Creatura { id: number; nome: string; liv: number; ps: number; psMax: number; mosse: number[]; uovo: boolean; cromatico: boolean; forma: number; sesso: 'm' | 'f' | null; stato: string | null; amicizia: number; /** strumento tenuto, 0 se nessuno */ tiene: number; natura: number; /** PP rimasti, nell'ordine di `mosse` */ pp: number[] }
export interface Partita5 { gioco: 'bianco' | 'nero'; nome: string; tid: number; lingua: number; ore: number; minuti: number; soldi: number; medaglie: number; squadra: Creatura[]; borsa: Borsa; visti: number[]; presi: number[]; mappa: number; x: number; y: number; finito: boolean; /** falso se un Pokémon della squadra non si leggeva: il gioco lo stava scrivendo */ intera: boolean }

const u16 = (d: Uint8Array, o: number) => d[o] | (d[o + 1] << 8), u32 = (d: Uint8Array, o: number) => (u16(d, o) | (u16(d, o + 2) << 16)) >>> 0
export function crc16(d: Uint8Array, a: number, b: number) { let c = 0xffff; for (let i = a; i < b; i++) { c ^= d[i] << 8; for (let k = 0; k < 8; k++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff } return c }
/** Testo del gioco: UTF-16 chiuso da 0xFFFF, con i simboli di genere in una posizione tutta loro. */
export function testo(d: Uint8Array, o: number, max: number) { let s = ''; for (let i = 0; i < max; i++) { const c = u16(d, o + i * 2); if (c === 0xffff || c === 0) break; s += c === 0x246d ? '♂' : c === 0x246e ? '♀' : String.fromCharCode(c) } return s }

const NOTE = new Set(DEX.map(x => x.id)), ORDINI = (() => { const v: number[][] = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) if (a !== b && a !== c && b !== c) v.push([a, b, c, 6 - a - b - c]); return v })()
function decifra(d: Uint8Array, a: number, b: number, seme: number) { let s = seme >>> 0; for (let i = a; i < b; i += 2) { s = (Math.imul(s, 0x41c64e6d) + 0x6073) >>> 0; const v = u16(d, i) ^ (s >>> 16); d[i] = v; d[i + 1] = v >> 8 } }
/** Decifra un Pokémon di quinta generazione. `null` se il posto è vuoto o i dati non tornano (il gioco li stava scrivendo). */
export function creatura(dati: Uint8Array, o: number, inSquadra = true): Creatura | null {
  if (o + (inSquadra ? 220 : 136) > dati.length) return null
  const g = dati.slice(o, o + (inSquadra ? 220 : 136)), pid = u32(g, 0), somma = u16(g, 6); if (!pid && !somma) return null
  decifra(g, 8, 136, somma); let t = 0; for (let i = 8; i < 136; i += 2) t = (t + u16(g, i)) & 0xffff; if (t !== somma) return null
  const ord = ORDINI[((pid >>> 13) & 31) % 24], p = new Uint8Array(136); p.set(g.subarray(0, 8)); ord.forEach((blocco, i) => p.set(g.subarray(8 + i * 32, 40 + i * 32), 8 + blocco * 32))
  const id = u16(p, 8); if (!NOTE.has(id)) return null
  if (inSquadra) decifra(g, 136, 220, pid)
  const iv = u32(p, 0x38), sesso = (p[0x40] >> 1) & 3, st = inSquadra ? u32(g, 0x88) : 0, liv = inSquadra ? g[0x8c] : 0, psMax = inSquadra ? u16(g, 0x90) : 0; if (inSquadra && (liv < 1 || liv > 100 || !psMax)) return null
  const mosse = [0, 1, 2, 3].map(i => [u16(p, 0x28 + i * 2), p[0x30 + i]]).filter(([m]) => m && MOSSE[m])
  return { id, nome: testo(p, 0x48, 11), liv, ps: inSquadra ? Math.min(u16(g, 0x8e), psMax) : 0, psMax, mosse: mosse.map(x => x[0]), pp: mosse.map(x => x[1]), uovo: !!((iv >>> 30) & 1), cromatico: ((u16(p, 12) ^ u16(p, 14) ^ (pid & 0xffff) ^ (pid >>> 16)) >>> 0) < 8,
    forma: p[0x40] >> 3, sesso: sesso === 2 ? null : sesso === 1 ? 'f' : 'm', stato: st & 7 ? 'sonno' : st & 0x08 ? 'veleno' : st & 0x10 ? 'scottatura' : st & 0x20 ? 'gelo' : st & 0x40 ? 'paralisi' : st & 0x80 ? 'iperveleno' : null, amicizia: p[0x14], tiene: u16(p, 0x0a), natura: p[0x41] }
}
const bit = (d: Uint8Array, o: number, n: number) => !!((d[o + (n >> 3)] >> (n & 7)) & 1)
/** Bandierina 2400 del gioco: storia principale conclusa. */
const FINITO = 2400, BANDIERE = 0x27c
/** Legge la partita da un'immagine del salvataggio. Lancia un errore se non è Bianco o Nero. */
export function leggiPartita(d: Uint8Array): Partita5 {
  const p = PEZZI.persona.ini, gioco = d[p + 0x1f]; if (gioco !== 20 && gioco !== 21) throw Error(gioco === 22 || gioco === 23 ? 'Questo salvataggio è di Nero 2 o Bianco 2. Il taccuino conosce solo Bianco e Nero.' : 'Non riconosco una partita di Pokémon Bianco.')
  const quanti = Math.min(6, d[PEZZI.squadra.ini + 4]), squadra: Creatura[] = []; for (let i = 0; i < quanti; i++) { const c = creatura(d, PEZZI.squadra.ini + 8 + i * 220); if (c) squadra.push(c) }
  const dex = PEZZI.pokedex.ini, ids = [...NOTE].sort((a, b) => a - b), presi = ids.filter(i => bit(d, dex + 8, i - 1)), visti = ids.filter(i => bit(d, dex + 8, i - 1) || [0, 1, 2, 3].some(r => bit(d, dex + 0x5c + r * 0x54, i - 1)))
  const q = PEZZI.posizione.ini, m = PEZZI.medaglie.ini
  return { gioco: gioco === 20 ? 'bianco' : 'nero', nome: testo(d, p + 4, 8), tid: u16(d, p + 0x14), lingua: d[p + 0x1e], ore: u16(d, p + 0x24), minuti: d[p + 0x26], soldi: u32(d, m), medaglie: d[m + 4], squadra, borsa: leggiBorsa(d.subarray(PEZZI.borsa.ini, PEZZI.borsa.ini + PEZZI.borsa.lun)), visti, presi, mappa: u16(d, q + 0x80), x: u16(d, q + 0x86), y: u16(d, q + 0x8e), finito: bit(d, PEZZI.eventi.ini + BANDIERE, FINITO), intera: squadra.length === quanti }
}
/** Apre un file .sav e sceglie la copia integra. */
export function apriSav(file: Uint8Array): Uint8Array {
  const buona = (o: number) => { if (file.length < o + DIM) return false; const d = file.subarray(o, o + DIM); return crc16(d, 0x23f00, 0x23f8c) === u16(d, 0x23f9a) && Object.values(PEZZI).every(b => crc16(d, b.ini, b.ini + b.lun) === u16(d, b.ini + b.lun + 2)) }
  for (const o of [0, DIM]) if (buona(o)) return file.slice(o, o + DIM)
  if (file.length >= 0x26000 && crc16(file, 0x25f00, 0x25f94) === u16(file, 0x25fa2)) throw Error('Questo salvataggio è di Nero 2 o Bianco 2. Il taccuino conosce solo Bianco e Nero.')
  if (file.length < DIM) throw Error('Questo file è troppo piccolo per essere un salvataggio di Pokémon Bianco.')
  if (file.every(b => b === 0xff) || file.every(b => b === 0)) throw Error('Questo salvataggio è vuoto: salva una volta dentro il gioco e riprova.')
  throw Error('Questo file non è un salvataggio di Pokémon Bianco, oppure è rovinato.')
}
