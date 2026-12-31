// Quando parla la Professoressa Aralia, e che cosa dice. Regole: niente che anticipi la storia, niente due volte, mai una dietro l'altra.
import { tr } from '../i18n'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CURIOSITA, DA_LONTANO, FAMIGLIE, MOMENTI, NEI_LUOGHI, NELLE_TAPPE, SPECIE, STRUMENTI, type Detto } from '../data/aralia'
import { voce } from '../data/enciclopedia'
import { luogo, LUOGHI } from '../data/luoghi'
import { puo } from './auto'
import { specie, visibile } from './dati'
import type { Evento } from './eventi'
import { useStato } from './stato'

/** Il bottone in fondo al fumetto: porta alla pagina che ne parla. */
export type Meta = { t: 'voce'; id: string } | { t: 'luogo'; id: string } | { t: 'pokemon'; id: number }
export interface Battuta { /** così non si ripete */ k: string; d: Detto; /** più è alto, prima parla */ peso: number; /** quando è successo */ quando: number; /** parla di questo posto: se ne sei uscito, tace */ loc?: string; pk?: number; /** l'hai chiamata tu: risponde subito */ chiesta?: boolean }

/** Le cose già dette, partita per partita, dalla più vecchia. Si tengono le ultime quattro partite. */
export const useMemoria = create<{ dette: Record<string, string[]> }>()(persist((): { dette: Record<string, string[]> } => ({ dette: {} }), { name: 'taccuino-di-unima-aralia', version: 1 }))
const NESSUNA: string[] = []
export const dettePer = (partita: string) => useMemoria.getState().dette[partita] ?? NESSUNA
const segna = (k: string) => { const p = useStato.getState().partita, d = useMemoria.getState().dette, l = d[p] ?? []; if (l.includes(k)) return; const { [p]: _, ...altre } = d; void _; useMemoria.setState({ dette: Object.fromEntries([...Object.entries(altre).slice(-3), [p, [...l, k]]]) }) }

// ── le battute, ritrovate dalla loro chiave ──
export const base = (id: number) => { let s = specie(id); while (s.f) s = specie(s.f); return s.id }
export function dettoDi(k: string): Detto | undefined {
  const [t, a, b] = k.split(':')
  return t === 'l' ? NEI_LUOGHI[a]?.[+b] : t === 't' ? NELLE_TAPPE[+a] : t === 'o' ? STRUMENTI[+a] : t === 'f' ? FAMIGLIE.find(f => f.k === a)?.d : t === 's' ? (SPECIE[+a] ? { t: SPECIE[+a], u: 'felice' } : undefined) : t === 'c' ? CURIOSITA[+a] : k === 'k:lontano' ? DA_LONTANO : t === 'k' ? MOMENTI[a] : undefined
}
/** Dove porta il bottone, se la fermata permette già di aprire quella pagina. */
export function metaDi(b: Pick<Battuta, 'k' | 'd' | 'loc' | 'pk'>, m: number): Meta | null {
  const v = b.d.v ? voce(b.d.v) : undefined; if (b.pk && visibile(b.pk, m)) return { t: 'pokemon', id: b.pk }
  return v && v.m <= m ? { t: 'voce', id: v.id } : b.loc && luogo(b.loc).m <= m ? { t: 'luogo', id: b.loc } : null
}
export const conNome = (t: string, nome: string) => t.replaceAll('{nome}', nome || tr('Wayfarer'))

/** La prossima cosa da dire su un posto, tra quelle che si possono già sapere. */
export function delLuogo(loc: string, m: number, dette: string[]): { k: string; d: Detto } | null {
  if (!LUOGHI.some(l => l.id === loc) || luogo(loc).m > m) return null
  const l = (NEI_LUOGHI[loc] ?? []).map((d, i) => ({ k: `l:${loc}:${i}`, d })).filter(x => (x.d.m ?? 0) <= m); return l.find(x => !dette.includes(x.k)) ?? null
}
/** Da quello che è appena successo alle battute possibili, senza quelle già sentite. `presi`: quante specie ci sono nel Pokédex adesso. */
export function battutePer(e: Evento[], presi: number, m: number, dette: string[], quando: number): Battuta[] {
  const out: Battuta[] = [], si = (k: string, peso: number, altro: Partial<Battuta> = {}) => { const d = dettoDi(k); if (!d || (d.m ?? 0) > m || dette.includes(k) || out.some(x => x.k === k)) return false; out.push({ k, d, peso, quando, ...altro }); return true }
  const conosci = (id: number, peso: number) => { const b = base(id); if (SPECIE[b]) { if (visibile(b, m)) si('s:' + b, peso, { pk: id }) } else si('k:lontano', 2, { pk: id }) }
  let nuove = 0
  for (const x of e) {
    if (x.k === 'oggetti') { for (const c of x.cose) if (!si('o:' + c.id, x.soldi ? 2 : 4)) { const f = !Object.hasOwn(STRUMENTI, c.id) && FAMIGLIE.find(q => q.v(c.id)); if (f) si('f:' + f.k, x.soldi ? 1 : 2) } }
    else if (x.k === 'preso') { if (x.c.cromatico) si('k:cromatico', 6, { pk: x.c.id }); if (x.nuovo) { nuove++; if (presi <= 2) si('k:presoPrimo', 5); conosci(x.c.id, 4) } }
    else if (x.k === 'nato') { if (x.c.cromatico) si('k:cromatico', 6, { pk: x.c.id }); si('k:nato', 5); conosci(x.c.id, 3) }
    else if (x.k === 'dex') { nuove++; conosci(x.id, 4) }
    else if (x.k === 'evolve') { if (!si('k:evolve', 5)) si('k:evolveSolo', 3) }
    else if (x.k === 'ko') si('k:ko', 2)
    else if (x.k === 'stremati') { if (!si('k:stremati', 5)) si('k:stremati2', 4) }
    else if (x.k === 'ora') { if (x.momento === 'notte' || x.momento === 'mattino') si('k:' + x.momento, 1) }
    else if (x.k === 'stagione') si('k:stagione' + x.stagione, 3)
  }
  for (const n of [150, 100, 50, 25, 10]) if (nuove && presi >= n && presi - nuove < n) { si('k:dex' + n, 5); break }
  return out
}

// ── la coda ──
/** `ora`: quello che sta dicendo. `muta`: fino a quando non disturba. */
export const useAralia = create<{ ora: Battuta | null; coda: Battuta[]; muta: number }>(() => ({ ora: null, coda: [], muta: 0 }))
const VECCHIA = 100000, PAUSA = 22000, ZITTA = 90000
/** Che cosa dire adesso: la cosa più importante, tra quelle ancora fresche e ancora vere. */
export function prossima(coda: Battuta[], qui: string | null, ora: number, muta: number): Battuta | null {
  const l = coda.filter(b => ora - b.quando < VECCHIA && (!b.loc || b.loc === qui) && (ora >= muta || b.peso >= 5)); return l.sort((a, b) => b.peso - a.peso || b.quando - a.quando)[0] ?? null
}
let qui: string | null = null
function metti(l: Battuta[]) { if (!l.length || !puo('aralia')) return; const { coda, ora } = useAralia.getState(); useAralia.setState({ coda: [...coda, ...l.filter(b => ora?.k !== b.k && !coda.some(x => x.k === b.k))].slice(-12) }) }
const cose = () => { const s = useStato.getState(); return { m: s.m, dette: dettePer(s.partita) } }
/** Notizie dalla partita vera. */
export const ascolta = (e: Evento[], presi: number) => { const { m, dette } = cose(); metti(battutePer(e, presi, m, dette, Date.now())) }
let fatto = ''
/** Dove si trova chi gioca. Si chiama a ogni notizia: parla solo se il posto è cambiato, o se la storia ci ha appena portati lì. */
export function arrivo(loc: string | null) {
  const { m, dette } = cose(), k = loc + '@' + (loc && luogo(loc).m <= m); qui = loc; if (!loc || k === fatto) return; fatto = k
  const x = delLuogo(loc, m, dette); if (x) metti([{ ...x, peso: 3, quando: Date.now(), loc }])
}
export const scordaCoda = () => { fatto = ''; qui = null; useAralia.setState({ ora: null, coda: [], muta: 0 }) }
/** Prova a farla parlare. Va chiamata solo quando lo schermo è libero. */
export function parla() {
  const { ora, coda, muta } = useAralia.getState(); if (ora || !puo('aralia')) return; const t = Date.now(), s = useStato.getState(), b: Battuta | null = s.iniziato && !dettePer(s.partita).includes('t:0') ? { k: 't:0', d: NELLE_TAPPE[0], peso: 7, quando: t } : prossima(coda, qui, t, muta); if (!b) return
  segna(b.k); useAralia.setState({ ora: b, coda: coda.filter(x => x !== b && t - x.quando < VECCHIA) })
}
/** Ha finito, o è stata congedata: in quel caso sta zitta più a lungo. */
export const zitta = (congedata: boolean) => useAralia.setState({ ora: null, muta: Date.now() + (congedata ? ZITTA : PAUSA) })
/** L'ha chiamata chi gioca: prima il posto in cui si trova, poi una curiosità alla volta. */
export function chiama(dove: string) {
  const { m, dette } = cose(), l = delLuogo(dove, m, dette), libere = CURIOSITA.map((d, i) => ({ k: 'c:' + i, d })).filter(x => (x.d.m ?? 0) <= m), ultima = useAralia.getState().ora?.k
  const nuove = libere.filter(x => !dette.includes(x.k)), giro = (nuove.length ? nuove : [...libere, ...(NEI_LUOGHI[dove] ?? []).map((d, i) => ({ k: `l:${dove}:${i}`, d })).filter(x => luogo(dove).m <= m && (x.d.m ?? 0) <= m)]).filter(x => x.k !== ultima), x = l ?? (nuove.length ? giro[0] : giro[Math.floor(Math.random() * giro.length)])
  segna(x.k); useAralia.setState(s => ({ ora: { ...x, peso: 9, quando: Date.now(), chiesta: true, ...(x.k.startsWith('l:') ? { loc: dove } : {}) }, coda: s.coda.filter(b => b.k !== x.k) }))
}
/** Quello che ha già raccontato in questa partita, dal più recente. */
export const appunti = (dette: string[]) => dette.map(k => ({ k, d: dettoDi(k), ...(k.startsWith('l:') ? { loc: k.split(':')[1] } : {}), ...(k.startsWith('s:') ? { pk: +k.slice(2) } : {}) })).filter((x): x is typeof x & { d: Detto } => !!x.d).reverse()

// Si presenta da sola una volta per partita, e ha qualcosa da dire a ogni tappa raggiunta. Caricare un salvataggio non è raggiungere una tappa.
useStato.subscribe((a, b) => {
  if (a.partita !== b.partita || a.iniziato !== b.iniziato) { if (a.partita !== b.partita) scordaCoda(); return }
  if (a.m === b.m + 1 && NELLE_TAPPE[a.m] && !dettePer(a.partita).includes('t:' + a.m)) metti([{ k: 't:' + a.m, d: NELLE_TAPPE[a.m], peso: 6, quando: Date.now() }])
})
