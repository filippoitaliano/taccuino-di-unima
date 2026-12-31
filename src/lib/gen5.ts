// Lettore di Pokémon Bianco e Nero: salvataggi (.sav) e memoria di gioco, che hanno la stessa disposizione.
// Riferimenti: la documentazione di PKHeX per il formato, verificata con salvataggi generati da PKHeX (src/prove/gen5.test.ts).
import { tr } from '../i18n'
import { DEX, MOSSE, specie } from './dati'
import tavole from '../data/gen/tavole.json'
import { leggiBorsa, type Borsa } from './borsa'
import { LENTI, PEZZI } from './pezzi'

/** Una copia del salvataggio di Bianco/Nero. Il file ne contiene due, una di riserva. */
export const DIM = 0x24000
export interface Creatura { id: number; nome: string; liv: number; ps: number; psMax: number; mosse: number[]; uovo: boolean; cromatico: boolean; forma: number; sesso: 'm' | 'f' | null; stato: string | null; amicizia: number; /** strumento tenuto, 0 se nessuno */ tiene: number; natura: number; /** PP rimasti, nell'ordine di `mosse` */ pp: number[]
  /** il numero che lo distingue da tutti gli altri */ pid: number; exp: number; abilita: number; /** PS, Attacco, Difesa, Att. Sp., Dif. Sp., Velocità */ iv: number[]; ev: number[]; ball: number; incontro: { luogo: number; liv: number; data: string | null }; allenatore: string; /** 1 se ha il Pokérus, 2 se è guarito */ pokerus: 0 | 1 | 2; /** statistiche vere, nello stesso ordine */ st: number[] }
export interface Partita5 { gioco: 'bianco' | 'nero'; nome: string; /** null se il byte non è uno dei due noti */ eroe: 'm' | 'f' | null; tid: number; lingua: number; ore: number; minuti: number; soldi: number; medaglie: number; squadra: Creatura[]; borsa: Borsa; visti: number[]; presi: number[]; mappa: number; x: number; y: number; finito: boolean; /** i primi otto trionfi: chi era in squadra per ogni medaglia */ album: number[][]; /** le bandierine degli eventi, per sapere che cosa è già successo */ eventi: Uint8Array; /** falso se un Pokémon della squadra non si leggeva: il gioco lo stava scrivendo */ intera: boolean }

const u16 = (d: Uint8Array, o: number) => d[o] | (d[o + 1] << 8), u32 = (d: Uint8Array, o: number) => (u16(d, o) | (u16(d, o + 2) << 16)) >>> 0
export function crc16(d: Uint8Array, a: number, b: number) { let c = 0xffff; for (let i = a; i < b; i++) { c ^= d[i] << 8; for (let k = 0; k < 8; k++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff } return c }
/** Testo del gioco: UTF-16 chiuso da 0xFFFF, con i simboli di genere in una posizione tutta loro. */
export function testo(d: Uint8Array, o: number, max: number) { let s = ''; for (let i = 0; i < max; i++) { const c = u16(d, o + i * 2); if (c === 0xffff || c === 0) break; s += c === 0x246d ? '♂' : c === 0x246e ? '♀' : String.fromCharCode(c) } return s }

const ESP = tavole.exp as unknown as Record<string, number[]>
/** I problemi di stato, a parole. */
export const NOMI_STATO: Record<string, string> = { sonno: tr('asleep'), veleno: tr('poisoned'), scottatura: tr('burned'), gelo: tr('frozen'), paralisi: tr('paralyzed'), iperveleno: tr('badly poisoned') }
export const NATURE = (tavole.nature as [string, number, number][]).map(([n, su, giu]): [string, number, number] => [tr(n), su, giu]), ABILITA = Object.fromEntries(Object.entries(tavole.abilita).map(([k, n]) => [k, tr(n)])) as Record<string, string>
export const espPer = (id: number, liv: number) => ESP[specie(id).cr][Math.min(100, Math.max(1, liv)) - 1]
export function livelloDi(id: number, exp: number) { const t = ESP[specie(id).cr]; let l = 1; while (l < 100 && exp >= t[l]) l++; return l }
/** Statistiche esatte: base, IV, EV, livello e natura, come le calcola il gioco. */
export function statVere(c: { id: number; liv: number; iv: number[]; ev: number[]; natura: number }) {
  const [, su, giu] = NATURE[c.natura] ?? NATURE[0]; return specie(c.id).s.map((b, i) => { const x = Math.floor(((2 * b + c.iv[i] + (c.ev[i] >> 2)) * c.liv) / 100); return i === 0 ? x + c.liv + 10 : Math.floor(((x + 5) * (su === giu ? 100 : i === su ? 110 : i === giu ? 90 : 100)) / 100) })
}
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
  const iv = u32(p, 0x38), sesso = (p[0x40] >> 1) & 3, male = inSquadra ? u32(g, 0x88) : 0, exp = u32(p, 0x10), liv = inSquadra ? g[0x8c] : livelloDi(id, exp), psMax0 = inSquadra ? u16(g, 0x90) : 0; if (inSquadra && (liv < 1 || liv > 100 || !psMax0)) return null
  const ordine = [0, 1, 2, 4, 5, 3], ivs = ordine.map(i => (iv >>> (i * 5)) & 31), ev = ordine.map(i => p[0x18 + i]), natura = p[0x41] % 25, st = inSquadra ? ordine.map(i => u16(g, 0x90 + i * 2)) : statVere({ id, liv, iv: ivs, ev, natura }), psMax = st[0], due = (n: number) => String(n).padStart(2, '0'), data = p[0x7c] >= 1 && p[0x7c] <= 12 && p[0x7d] >= 1 && p[0x7d] <= 31 && p[0x7b] < 100 ? `20${due(p[0x7b])}-${due(p[0x7c])}-${due(p[0x7d])}` : null
  const mosse = [0, 1, 2, 3].map(i => [u16(p, 0x28 + i * 2), p[0x30 + i]]).filter(([m]) => m && MOSSE[m])
  return { id, nome: testo(p, 0x48, 11), liv, ps: inSquadra ? Math.min(u16(g, 0x8e), psMax) : psMax, psMax, mosse: mosse.map(x => x[0]), pp: mosse.map(x => x[1]), uovo: !!((iv >>> 30) & 1), cromatico: ((u16(p, 12) ^ u16(p, 14) ^ (pid & 0xffff) ^ (pid >>> 16)) >>> 0) < 8,
    forma: p[0x40] >> 3, sesso: sesso === 2 ? null : sesso === 1 ? 'f' : 'm', stato: male & 7 ? 'sonno' : male & 0x08 ? 'veleno' : male & 0x10 ? 'scottatura' : male & 0x20 ? 'gelo' : male & 0x40 ? 'paralisi' : male & 0x80 ? 'iperveleno' : null, amicizia: p[0x14], tiene: u16(p, 0x0a), natura,
    pid, exp, abilita: p[0x15], iv: ivs, ev, ball: p[0x83] || 4, incontro: { luogo: u16(p, 0x80), liv: p[0x84] & 127, data }, allenatore: testo(p, 0x68, 8), pokerus: p[0x82] & 15 ? 1 : p[0x82] ? 2 : 0, st }
}
const bit = (d: Uint8Array, o: number, n: number) => !!((d[o + (n >> 3)] >> (n & 7)) & 1)
/** Bandierina 2400 del gioco: storia principale conclusa. */
const FINITO = 2400, BANDIERE = 0x27c
/** Legge la partita da un'immagine del salvataggio. Lancia un errore se non è Bianco o Nero. */
export function leggiPartita(d: Uint8Array): Partita5 {
  const p = PEZZI.persona.ini, gioco = d[p + 0x1f]; if (gioco !== 20 && gioco !== 21) throw Error(gioco === 22 || gioco === 23 ? tr('This save is from Black 2 or White 2. The notebook only knows Black and White.') : tr('I don’t recognize a Pokémon White game.'))
  const quanti = Math.min(6, d[PEZZI.squadra.ini + 4]), squadra: Creatura[] = []; for (let i = 0; i < quanti; i++) { const c = creatura(d, PEZZI.squadra.ini + 8 + i * 220); if (c) squadra.push(c) }
  const dex = PEZZI.pokedex.ini, ids = [...NOTE].sort((a, b) => a - b), presi = ids.filter(i => bit(d, dex + 8, i - 1)), visti = ids.filter(i => bit(d, dex + 8, i - 1) || [0, 1, 2, 3].some(r => bit(d, dex + 0x5c + r * 0x54, i - 1)))
  const q = PEZZI.posizione.ini, m = PEZZI.medaglie.ini
  return { gioco: gioco === 20 ? 'bianco' : 'nero', nome: testo(d, p + 4, 8), eroe: d[p + 0x21] === 0 ? 'm' : d[p + 0x21] === 1 ? 'f' : null, tid: u16(d, p + 0x14), lingua: d[p + 0x1e], ore: u16(d, p + 0x24), minuti: d[p + 0x26], soldi: u32(d, m), medaglie: d[m + 4], squadra, borsa: leggiBorsa(d.subarray(PEZZI.borsa.ini, PEZZI.borsa.ini + PEZZI.borsa.lun)), visti, presi, mappa: u16(d, q + 0x80), x: u16(d, q + 0x86), y: u16(d, q + 0x8e), finito: bit(d, PEZZI.eventi.ini + BANDIERE, FINITO), eventi: d.slice(PEZZI.eventi.ini, PEZZI.eventi.ini + PEZZI.eventi.lun),
    album: Array.from({ length: 8 }, (_, b) => Array.from({ length: 6 }, (_, i) => u16(d, m + 0x58 + (b * 6 + i) * 2)).filter(i => NOTE.has(i))), intera: squadra.length === quanti }
}
/** Una bandierina o un numero degli eventi del gioco. */
export const bandierina = (eventi: Uint8Array, n: number) => bit(eventi, BANDIERE, n)
export const contatore = (eventi: Uint8Array, n: number) => u16(eventi, n * 2)
export interface InBox extends Creatura { box: number; posto: number }
export interface Deposito { nomi: string[]; sfondi: number[]; aperti: number; attuale: number; dentro: InBox[] }
/** Tutti i Pokémon nei Box. */
export function leggiBox(d: Uint8Array): Deposito {
  const o = LENTI.scatole.ini, dentro: InBox[] = []
  for (let box = 0; box < 24; box++) for (let posto = 0; posto < 30; posto++) { const c = creatura(d, o + 0x400 + box * 0x1000 + posto * 136, false); if (c) dentro.push({ ...c, box, posto }) }
  return { nomi: Array.from({ length: 24 }, (_, i) => testo(d, o + 4 + i * 0x28, 10) || tr('Box ') + (i + 1)), sfondi: [...d.subarray(o + 0x3c4, o + 0x3c4 + 24)], aperti: Math.min(24, d[o + 0x3dd] || 24), attuale: Math.min(23, d[o]), dentro }
}
export interface Pensione { ospiti: { c: Creatura; /** esperienza guadagnata */ exp: number; liv: number }[]; uovo: boolean }
export function leggiPensione(d: Uint8Array): Pensione {
  const o = LENTI.pensione.ini, ospiti = [0, 1].flatMap(i => { const q = o + i * 228; if (u32(d, q) !== 1) return []; const c = creatura(d, q + 4, false); if (!c) return []; const exp = u32(d, q + 224); return exp < 2e6 ? [{ c, exp, liv: livelloDi(c.id, c.exp + exp) }] : [] })
  return { ospiti, uovo: !!(d[o + 0x1c8] & 1) }
}
/** Quando è cominciata l'avventura, secondo l'orologio del DS. */
export function leggiInizio(d: Uint8Array): string | null { const o = LENTI.avventura.ini, s = u32(d, o + 0x34) + u32(d, o + 0x38) * 2 ** 32; if (!s || s > 3.2e9) return null; return new Date(Date.UTC(2000, 0, 1) + s * 1000).toISOString().slice(0, 16) }
/** Apre un file .sav e sceglie la copia integra. */
export function apriSav(file: Uint8Array): Uint8Array {
  const buona = (o: number) => { if (file.length < o + DIM) return false; const d = file.subarray(o, o + DIM); return crc16(d, 0x23f00, 0x23f8c) === u16(d, 0x23f9a) && Object.values(PEZZI).every(b => crc16(d, b.ini, b.ini + b.lun) === u16(d, b.ini + b.lun + 2)) }
  for (const o of [0, DIM]) if (buona(o)) return file.slice(o, o + DIM)
  if (file.length >= 0x26000 && crc16(file, 0x25f00, 0x25f94) === u16(file, 0x25fa2)) throw Error(tr('This save is from Black 2 or White 2. The notebook only knows Black and White.'))
  if (file.length < DIM) throw Error(tr('This file is too small to be a Pokémon White save.'))
  if (file.every(b => b === 0xff) || file.every(b => b === 0)) throw Error(tr('This save is empty: save once inside the game and try again.'))
  throw Error(tr('This file isn’t a Pokémon White save, or it’s damaged.'))
}
