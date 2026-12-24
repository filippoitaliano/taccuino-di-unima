// La partita sul 3DS, in diretta: legge ciò che manda il ponte (ponte/ponte.ts) e lo traduce per il taccuino.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { FERMATE } from '../data/fermate'
import { SFIDE } from '../data/sfide'
import { raccolti } from './borsa'
import { giaFatti } from './cartuccia'
import { DEX, specie } from './dati'
import { DIM, leggiBox, leggiInizio, leggiPartita, leggiPensione, type Deposito, type Partita5, type Pensione } from './gen5'
import { fermataDi, luogoDiMappa } from './mappe'
import { LENTI, PEZZI, type Lente, type NomeLento, type NomePezzo, type Onda, type StatoOnda } from './pezzi'
import { VUOTO, type Salvataggio } from './stato'

export interface InCampo { id: number; ps: number; psMax: number; liv: number }
export interface Lotta { mio: InCampo[]; suo: InCampo[]; /** davanti c'è un Pokémon solo: può essere selvatico */ solo: boolean; /** se fosse una lotta in doppio, chi altro c'è: il gioco non lo dice con certezza in tutte le lingue */ forse?: InCampo[] }
export interface Diretta { ponte: boolean; stato: StatoOnda; partita: Partita5 | null; mappa: number; luogo: string | null; lotta: Lotta | null; scarto: number | null; indirizzi: string[] }
const NIENTE: Diretta = { ponte: false, stato: 'cerco', partita: null, mappa: 0, luogo: null, lotta: null, scarto: null, indirizzi: [] }
export const useDiretta = create<Diretta>(() => NIENTE)

const byte = (b: string) => Uint8Array.from(atob(b), c => c.charCodeAt(0)), NOTE = new Set(DEX.map(d => d.id))
/** Chi è in campo adesso. `null` se non si sta lottando: la prova è che davanti ci sia davvero uno dei nostri.
 *  `certa`: l'indicatore delle lotte in doppio è al suo posto (edizione inglese). Altrimenti non si svela chi aspetta in panchina: lo si tiene in `forse`. */
export function leggiLotta(v: Uint8Array, squadra: { id: number; psMax: number }[], certa = true): Lotta | null {
  const d = new DataView(v.buffer, v.byteOffset, v.byteLength), lati = [0, 1, 2, 3].map(l => { const o = 4 + l * 52; return Array.from({ length: Math.min(3, d.getUint8(o)) }, (_, i) => { const q = o + 4 + i * 16; return { id: d.getUint16(q, true), psMax: d.getUint16(q + 2, true), ps: d.getUint16(q + 4, true), liv: d.getUint8(q + 12), finto: !!((d.getUint8(o + 1) >> i) & 1) } }) })
  const mio0 = lati[0][0]; if (!mio0 || !lati[1].length || !squadra.some(c => c.id === mio0.id && c.psMax === mio0.psMax)) return null
  const piu = d.getUint8(2), insieme = lati[2].length > 0 || lati[3].length > 0, quanti = insieme || !certa || piu < 1 || piu > 3 ? 1 : Math.min(piu + 1, 3)
  const pulito = (l: (InCampo & { finto: boolean })[], da = 0, a = quanti) => l.slice(da, a).filter(c => NOTE.has(c.id) && !c.finto).map(({ finto: _, ...c }) => { void _; return c }) // chi usa Illusione non si tradisce
  const forse = certa || insieme || lati[0].length < 2 ? [] : pulito(lati[1], 1, 2)
  return { mio: pulito(lati[0]), suo: [...pulito(lati[1]), ...pulito(lati[3])], solo: lati[1].length === 1 && !lati[3].length, ...(forse.length ? { forse } : {}) }
}
/** Traduce un'onda. Se la memoria era a metà di una scrittura restano validi i dati di prima. */
export function leggiOnda(o: Onda, prima: Diretta = NIENTE): Diretta {
  const base = { ...NIENTE, ponte: true, stato: o.stato, scarto: o.scarto ?? null, indirizzi: o.indirizzi }; if (o.stato === 'perso') return { ...prima, ...base, partita: prima.partita, mappa: prima.mappa, luogo: prima.luogo, lotta: null }
  if (o.stato !== 'gioco' || !o.pezzi) return base
  try {
    const d = new Uint8Array(DIM); for (const k of Object.keys(PEZZI) as NomePezzo[]) d.set(byte(o.pezzi[k]).subarray(0, PEZZI[k].lun), PEZZI[k].ini)
    const p = leggiPartita(d); if (!p.intera && prima.partita?.tid === p.tid && prima.partita.nome === p.nome) p.squadra = prima.partita.squadra
    const v = o.viva ? byte(o.viva) : null, viva = v ? v[0] | (v[1] << 8) : 0, mappa = luogoDiMappa(viva) ? viva : p.mappa, lotta = v ? leggiLotta(v, p.squadra, o.gioco[3] === 'O') : null
    if (lotta) p.squadra = p.squadra.map(c => { const x = lotta.mio.find(y => y.id === c.id && y.psMax === c.psMax && y.liv === c.liv); return x ? { ...c, ps: x.ps } : c })
    return { ...base, partita: p, mappa, luogo: luogoDiMappa(mappa), lotta }
  } catch { return { ...base, stato: 'titolo' } }
}

/** Ciò che arriva con calma: Box, Pensione, data d'inizio. */
export interface Lento { box: Deposito | null; pensione: Pensione | null; inizio: string | null }
export const NIENTE_LENTO: Lento = { box: null, pensione: null, inizio: null }
export const useLento = create<Lento>(() => NIENTE_LENTO)
export function aggiungiLente(prima: Lento, l: Lente): Lento {
  const d = new Uint8Array(DIM), ho = (k: NomeLento) => { const x = l[k]; if (!x) return false; const b = byte(x); if (b.length !== LENTI[k].lun) return false; d.set(b, LENTI[k].ini); return true }
  return { box: ho('scatole') ? leggiBox(d) : prima.box, pensione: ho('pensione') ? leggiPensione(d) : prima.pensione, inizio: ho('avventura') ? leggiInizio(d) : prima.inizio }
}

// ── dalla cartuccia al taccuino ──
const STARTER = [['erba', 495], ['fuoco', 498], ['acqua', 501]] as const
/** Unisce una partita vera a un taccuino. Aggiunge soltanto: non richiude fermate e non toglie Pokémon già segnati. */
export function fondi(s: Salvataggio, p: Partita5, mappa = p.mappa): Salvataggio {
  const m = Math.max(s.m, fermataDi({ ...p, mappa })), segna = (gia: Record<number, 1>, ids: number[]) => { const nuovi = ids.filter(i => !gia[i]); return nuovi.length ? { ...gia, ...Object.fromEntries(nuovi.map(i => [i, 1 as const])) } : gia }
  const squadra = p.squadra.filter(c => !c.uovo).map(c => ({ id: c.id, liv: c.liv, mosse: c.mosse, ...(c.tiene ? { tiene: c.tiene } : {}) })), radice = (id: number) => { let r = specie(id); while (r.f) r = specie(r.f); return r.id }
  const suoi = STARTER.filter(([, id]) => p.presi.includes(id) || squadra.some(c => radice(c.id) === id)), presi = segna(s.presi, p.presi), vinte = SFIDE.filter(x => x.fine <= m && !s.vinte.includes(x.id)).map(x => x.id)
  const presa = [...new Set([...raccolti(p.borsa), ...giaFatti(p.eventi)])].filter(k => !s.fatti[k])
  return {
    ...s, m, presi, visti: segna(s.visti, [...p.visti, ...p.presi]), squadra: !p.intera || !squadra.length || JSON.stringify(squadra) === JSON.stringify(s.squadra) ? s.squadra : squadra, vinte: vinte.length ? [...s.vinte, ...vinte] : s.vinte,
    fatti: presa.length ? { ...s.fatti, ...Object.fromEntries(presa.map(k => [k, 1 as const])) } : s.fatti,
    borsa: JSON.stringify(p.borsa) === JSON.stringify(s.borsa) ? s.borsa : p.borsa, // questa sì che si aggiorna in tutti i sensi: gli oggetti si consumano
    ...(s.iniziato ? {} : { iniziato: true, nome: p.nome.slice(0, 14) || 'Viandante', partita: 'cartuccia-' + p.tid.toString(36) + Date.now().toString(36) }), ...(!s.iniziato && suoi.length === 1 ? { starter: suoi[0][0] } : {}),
  }
}
/** Solo i campi che cambiano davvero, per non riscrivere il taccuino a ogni secondo di gioco. */
export function novita(s: Salvataggio, p: Partita5, mappa?: number): Partial<Salvataggio> { const n = fondi(s, p, mappa); return Object.fromEntries((['visti', 'presi', 'squadra', 'borsa', 'fatti', 'vinte', 'm'] as const).filter(k => n[k] !== s[k]).map(k => [k, n[k]])) }

/** Quale partita della cartuccia segue quale taccuino. */
export interface Legame { tid: number; nome: string; partita: string }
export const useLegame = create<{ legame: Legame | null; segui: boolean }>()(persist(() => ({ legame: null as Legame | null, segui: true as boolean }), { name: 'taccuino-di-unima-3ds', version: 1 }))
export const lega = (p: Partita5, partita: string) => useLegame.setState({ legame: { tid: p.tid, nome: p.nome, partita }, segui: true })
export const stessa = (l: Legame | null, p: Partita5, partita: string) => !!l && l.tid === p.tid && l.nome === p.nome && l.partita === partita
/** Il taccuino da cui partire per una partita letta da un file: quello aperto, a meno che non segua già un'altra cartuccia. */
export const baseDi = (s: Salvataggio, p: Partita5): Salvataggio => { const l = useLegame.getState().legame; return !s.iniziato || (l && l.partita === s.partita && (l.tid !== p.tid || l.nome !== p.nome)) ? { ...VUOTO, immagini: s.immagini, audio: s.audio, calmo: s.calmo, effetti: s.effetti, tema: s.tema } : s }
export const doveSono = (d: Diretta, m: number) => (d.stato === 'gioco' && d.luogo ? d.luogo : FERMATE[m].luogo)

/** Cerca il ponte. Se il taccuino è su un sito qualunque non c'è, e la cosa finisce lì. */
let filo: EventSource | null = null
export async function collega() {
  if (filo || typeof EventSource === 'undefined' || !/^https?:$/.test(location.protocol)) return
  const via = new AbortController(); try { const r = await fetch('./diretta', { signal: via.signal, headers: { Accept: 'text/event-stream' } }), si = r.ok && !!r.headers.get('content-type')?.startsWith('text/event-stream'); via.abort(); if (!si || filo) return } catch { return }
  filo = new EventSource('./diretta'); filo.onmessage = e => { try { useDiretta.setState(leggiOnda(JSON.parse(e.data as string) as Onda, useDiretta.getState()), true) } catch { /* un messaggio storto non ferma la diretta */ } }
  filo.addEventListener('lente', e => { try { useLento.setState(aggiungiLente(useLento.getState(), JSON.parse((e as MessageEvent<string>).data) as Lente)) } catch { /* si riproverà al prossimo giro */ } })
  filo.onerror = () => { const d = useDiretta.getState(); if (d.stato !== 'cerco') useDiretta.setState({ ...d, stato: d.partita ? 'perso' : 'cerco', lotta: null }) }
}
