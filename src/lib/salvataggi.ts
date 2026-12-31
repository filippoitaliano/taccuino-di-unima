// I salvataggi: istantanee del taccuino, tenute accanto alla partita in corso e mai sopra di essa.
import { tr } from '../i18n'
import { create } from 'zustand'
import { FERMATE, ULTIMA } from '../data/fermate'
import { SFIDE } from '../data/sfide'
import { cieloDi, daCodice, datiOra, pulisci, useStato, type Cielo, type Salvataggio } from './stato'
import { NOMI_METEO, NOMI_MOMENTO, type Meteo, type Momento } from './tempo'

export const POSTO = 'taccuino-di-unima-salvataggi'
/** mano = l'hai voluto tu; tappa = fermata raggiunta; prima = copia fatta un attimo prima di cambiare tutto. */
export type Genere = 'mano' | 'tappa' | 'prima'
export interface Scatto { id: string; genere: Genere; quando: number; nome: string; importato?: true; cielo: Cielo; dati: Salvataggio }
const TETTO: Record<'tappa' | 'prima', number> = { tappa: 150, prima: 6 }
const CAPIENZA = 3_500_000 // il browser offre circa 5 milioni di caratteri: il resto serve alla partita in corso
export const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

export const useSalva = create<{ lista: Scatto[] }>(() => ({ lista: leggi() }))
function pulisciScatto(x: unknown): Scatto | null {
  try {
    const o = x as Partial<Scatto>, dati = pulisci(o.dati), quando = typeof o.quando === 'number' && o.quando > 0 && o.quando < 8e15 ? o.quando : Date.now(), c = (o.cielo ?? {}) as Partial<Cielo>, base = cieloDi(dati, new Date(quando))
    return { id: typeof o.id === 'string' && /^[a-z0-9]{4,40}$/.test(o.id) ? o.id : nuovoId(), genere: o.genere === 'tappa' || o.genere === 'prima' ? o.genere : 'mano', quando, nome: typeof o.nome === 'string' ? o.nome.trim().slice(0, 40) : '', ...(o.importato ? { importato: true as const } : {}), dati,
      cielo: { stagione: [0, 1, 2, 3].includes(c.stagione!) ? c.stagione! : base.stagione, momento: Object.hasOwn(NOMI_MOMENTO, c.momento ?? '') ? (c.momento as Momento) : base.momento, meteo: Object.hasOwn(NOMI_METEO, c.meteo ?? '') ? (c.meteo as Meteo) : base.meteo } }
  } catch { return null }
}
function leggi(): Scatto[] {
  let t: string | null = null; try { t = localStorage.getItem(POSTO) } catch { return [] } if (!t) return []
  try { return ordina((JSON.parse(t) as { lista: unknown[] }).lista.map(pulisciScatto).filter(x => x !== null)) }
  catch { try { localStorage.setItem(POSTO + '-rotto', t) } catch { /* niente spazio per la copia */ } return [] } // un elenco illeggibile non si butta: si mette da parte
}
function ordina(l: Scatto[]) { return l.sort((a, b) => b.quando - a.quando) }
export const rileggi = () => useSalva.setState({ lista: leggi() })
/** Scrive l'elenco. Se lo spazio finisce lascia andare i salvataggi automatici più vecchi, mai quelli fatti a mano. */
function scrivi(l: Scatto[], proteggi: string[] = []): boolean {
  let x = ordina([...l]); for (const g of ['tappa', 'prima'] as const) { const via = new Set(x.filter(s => s.genere === g && !proteggi.includes(s.id)).slice(Math.max(0, TETTO[g] - x.filter(s => s.genere === g && proteggi.includes(s.id)).length)).map(s => s.id)); x = x.filter(s => !via.has(s.id)) }
  for (;;) {
    try { const t = JSON.stringify({ formato: 1, lista: x }); if (t.length > CAPIENZA) throw Object.assign(Error('pieno'), { name: 'QuotaExceededError' }); localStorage.setItem(POSTO, t); useSalva.setState({ lista: x }); return true }
    catch (e) { const i = /quota/i.test((e as Error)?.name ?? '') ? x.findLastIndex(s => s.genere !== 'mano' && !proteggi.includes(s.id)) : -1; if (i < 0) return false; x = x.filter((_, k) => k !== i) }
  }
}
const uguali = (a: Salvataggio, b: Salvataggio) => JSON.stringify(viaggio(a)) === JSON.stringify(viaggio(b))
/** Fotografa la partita in corso. Restituisce l'istantanea, oppure null se il browser non lascia scrivere. */
export function scatta(genere: Genere, nome = ''): Scatto | null {
  const dati = datiOra(), ora = new Date(), l = leggi(), gemello = l.find(s => s.genere === genere && s.nome === nome.trim() && uguali(s.dati, dati)) // stesso identico momento: si aggiorna l'ora, non si fa un doppione
  const s: Scatto = { id: gemello?.id ?? nuovoId(), genere, quando: ora.getTime(), nome: nome.trim().slice(0, 40), cielo: cieloDi(dati, ora), dati }
  return scrivi([s, ...l.filter(x => x !== gemello)], [s.id]) ? s : null
}
export const togli = (id: string) => scrivi(leggi().filter(s => s.id !== id))
export const rimetti = (s: Scatto) => scrivi([s, ...leggi().filter(x => x.id !== s.id)], [s.id])
export const rinomina = (id: string, nome: string) => scrivi(leggi().map(s => (s.id === id ? { ...s, nome: nome.trim().slice(0, 40) } : s)), [id])
export const svuota = () => scrivi([])

// ── il viaggio e le preferenze sono due cose diverse: caricare riporta indietro il primo, non tocca le seconde ──
const VIAGGIO = ['partita', 'nome', 'eroe', 'starter', 'm', 'visti', 'presi', 'squadra', 'fatti', 'trovati', 'letti', 'vinte'] as const
function viaggio(d: Salvataggio) { return Object.fromEntries(VIAGGIO.map(k => [k, d[k] ?? null])) as Pick<Salvataggio, (typeof VIAGGIO)[number]> }
/** Carica un'istantanea. Restituisce come tornare esattamente a com'era. */
export function carica(s: Scatto): () => void {
  const prima = datiOra(), copia = prima.iniziato && !leggi().some(x => uguali(x.dati, prima)) ? scatta('prima', tr('Before loading')) : null, d = structuredClone(s.dati)
  useStato.setState(prima.iniziato ? { ...viaggio(d), record: Math.max(prima.record, d.record) } : { ...d, iniziato: true, calmo: prima.calmo || d.calmo }) // su un taccuino nuovo arrivano anche le preferenze
  return () => { useStato.setState(prima.iniziato ? { ...viaggio(prima), record: prima.record } : prima); if (copia) togli(copia.id) }
}
/** Avanza a una fermata e lascia un salvataggio automatico. */
export function avanza(m: number): Scatto | null {
  const s = useStato.getState(); if (m <= s.m || m > ULTIMA) return null
  s.set({ m, vinte: [...new Set([...s.vinte, ...SFIDE.filter(x => x.fine <= m).map(x => x.id)])] }); return scatta('tappa')
}
/** Un salvataggio arrivato da fuori può parlare di posti non ancora visti: finché non lo si carica, resta coperto. */
export const coperto = (s: Scatto, m: number, iniziato: boolean) => !!s.importato && iniziato && s.dati.m > m
export const titoloDi = (s: Scatto) => s.nome || FERMATE[s.dati.m].nome

// ── file ──
export const nomeFile = (l: Scatto[]) => 'taccuino-unima-' + (l.length === 1 ? `${titoloDi(l[0])}-${new Date(l[0].quando).toISOString().slice(0, 10)}` : 'tutto-' + new Date().toISOString().slice(0, 10)).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-') + '.json'
export const impacchetta = (l: Scatto[], immagini?: Record<string, string>) => JSON.stringify({ app: 'taccuino-di-unima', formato: 1, creato: new Date().toISOString(), salvataggi: l.map(({ importato: _, ...s }) => { void _; return s }), ...(immagini && Object.keys(immagini).length ? { immagini } : {}) })
/** Legge un file del taccuino o un codice copiato. Lancia un errore con una frase da mostrare. */
export function spacchetta(t: string): { scatti: Scatto[]; immagini: Record<string, string> } {
  const x = t.trim().replace(/^\uFEFF/, '')
  if (!x.startsWith('{')) { try { const dati = daCodice(x); return { scatti: [{ id: nuovoId(), genere: 'mano', quando: Date.now(), nome: '', cielo: cieloDi(dati, new Date()), dati }], immagini: {} } } catch { throw Error(tr('This code isn’t valid. Copy all of it again.')) } }
  let o: { app?: unknown; formato?: unknown; salvataggi?: unknown; immagini?: unknown }; try { o = JSON.parse(x) } catch { throw Error(tr('The file is damaged or incomplete. Try downloading it again.')) }
  if (o.app !== 'taccuino-di-unima' || !Array.isArray(o.salvataggi)) throw Error(tr('This file doesn’t come from the Unova Notebook.'))
  if (typeof o.formato === 'number' && o.formato > 1) throw Error(tr('This file comes from a newer version of the notebook. Update the app and try again.'))
  const scatti = o.salvataggi.slice(0, 500).map(pulisciScatto).filter(s => s !== null); if (!scatti.length) throw Error(tr('There’s no readable save in this file.'))
  return { scatti, immagini: Object.fromEntries(Object.entries((o.immagini ?? {}) as Record<string, unknown>).filter((e): e is [string, string] => /^[ps]-?[a-z0-9-]{1,30}$/.test(e[0]) && typeof e[1] === 'string' && /^data:image\/(png|jpeg|gif|webp|avif|svg\+xml|bmp);base64,/.test(e[1]))) }
}
/** Aggiunge salvataggi arrivati da fuori, senza toccare quelli che ci sono già. */
export function accogli(scatti: Scatto[]): { nuovi: Scatto[]; gia: number; ok: boolean } {
  const l = leggi(), nuovi: Scatto[] = []; for (const s of scatti) { const stesso = l.find(x => x.id === s.id); if (stesso && uguali(stesso.dati, s.dati)) continue; nuovi.push({ ...s, id: stesso ? nuovoId() : s.id, importato: true }) }
  return { nuovi: ordina(nuovi), gia: scatti.length - nuovi.length, ok: !nuovi.length || scrivi([...nuovi, ...l], nuovi.map(s => s.id)) }
}
if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === POSTO) rileggi() }) // un'altra scheda ha salvato
