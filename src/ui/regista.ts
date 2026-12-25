// La regia automatica: ascolta la partita vera e decide che cosa mostrare, quando, e quando tirarsi indietro.
// Tre regole: non chiudere mai ciò che ha aperto chi gioca, non insistere se chi gioca ha chiuso, e fermarsi del tutto se gli automatismi sono spenti.
import { create } from 'zustand'
import { luogo } from '../data/luoghi'
import type { Sfida } from '../data/sfide'
import { puo, useAuto } from '../lib/auto'
import { arrivo, ascolta, scordaCoda } from '../lib/aralia'
import { chiSfida, vive } from '../lib/consigli'
import { useDiretta, useLento, type Diretta } from '../lib/diretta'
import { accoda, confrontaEventi, nuoviNelBox, svuotaCoda, type Evento, type Istantanea } from '../lib/eventi'
import { cieloDi, useStato, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { ilMondo } from './Scena'

/** `occupata`: la scena sta ancora raccontando com'è finita la lotta. `erba`: l'ultimo incontro era selvatico, e si resta tra l'erba fino a quel momento. */
export const useRegia = create<{ zona: { loc: string; n: number } | null; occupata: boolean; erba: { loc: string; dal: number; fino: number } | null; rivale: Sfida | null; selvatico: boolean }>(() => ({ zona: null, occupata: false, erba: null, rivale: null, selvatico: false }))
const RESTA = 30000, SALUTA = 7000
const cielo = () => cieloDi(useStato.getState(), useVista.getState().ora)
/** Chi gioca sta scrivendo o guardando altro: si aspetta. */
export const libero = () => { const v = useVista.getState(); return !v.cinema && !v.planetario && !v.carta && !document.activeElement?.matches('input:not([type=checkbox]),textarea,select') }

let prima: Istantanea | null = null, gia = new Set<number>(), conBox = false, timer: ReturnType<typeof setTimeout> | undefined, da = 0
let lottava = false, inMezzo = false, stremati = false, chiusa = false, noi = false, ritorno: ReturnType<typeof setTimeout> | undefined
let inizio = { presi: new Set<number>(), pid: new Set<number>() }, zona: string | null = null, viste = new Map<string, number>(), attesa: ReturnType<typeof setTimeout> | undefined, conta = 0, ora: { momento: string; stagione: number } | null = null

const sola = () => { const v = useVista.getState().vivo; return v?.modo === 'diretta' && !!v.sola }
/** Richiude la scena, ma solo se l'aveva aperta il taccuino. */
export const chiudi = () => { clearTimeout(ritorno); useRegia.setState({ erba: null }); if (sola()) { noi = true; useVista.getState().vai({ vivo: null }); noi = false } }
/** È stato preso durante questa lotta? */
export const catturato = (id: number) => { const p = useDiretta.getState().partita; return !!p && ((p.presi.includes(id) && !inizio.presi.has(id)) || p.squadra.some(c => c.id === id && !inizio.pid.has(c.pid))) }

function scena(d: Diretta) {
  const L = d.lotta, s = useStato.getState()
  if (L && !lottava) {
    chiusa = false; clearTimeout(ritorno); inizio = { presi: new Set(d.partita!.presi), pid: new Set(d.partita!.squadra.map(c => c.pid)) }
    const n = L.suo[0], selvatico = !!n && L.solo && vive(n.id, d.luogo, cielo().stagione, s.m); useRegia.setState({ erba: null, zona: null, selvatico, rivale: n && !selvatico ? chiSfida(n, d.luogo, s.m, s.starter) : null })
  }
  if (L && d.partita!.squadra.some(c => !c.uovo) && d.partita!.squadra.every(c => c.uovo || !c.ps)) stremati = true
  if (!L && lottava && sola()) torna(useRegia.getState().selvatico && d.luogo ? RESTA : SALUTA, d.luogo)
  lottava = !!L; if (L) inMezzo = true
  const e = useRegia.getState().erba; if (e && d.luogo !== e.loc) chiudi()
  entra()
}
function torna(tra: number, loc: string | null) { clearTimeout(ritorno); const t = Date.now(); if (loc && tra === RESTA) useRegia.setState({ erba: { loc, dal: t, fino: t + tra } }); ritorno = setTimeout(() => (useRegia.getState().occupata ? torna(2000, null) : chiudi()), tra) }
/** Se si sta lottando e nessuno guarda altro, si entra nella scena. */
function entra() { if (lottava && !chiusa && puo('scene') && !useVista.getState().vivo && libero()) { suona.balzo(); useVista.getState().vai({ vivo: { modo: 'diretta', sola: true }, cielo: false }) } }
useVista.subscribe((a, b) => {
  if (b.vivo?.modo === 'diretta' && !a.vivo && !noi) { clearTimeout(ritorno); useRegia.setState({ erba: null }); if (lottava) chiusa = true } // chiusa a mano: per questa lotta non si riapre
  if (lottava && (a.vivo !== b.vivo || a.cinema !== b.cinema || a.carta !== b.carta || a.planetario !== b.planetario)) queueMicrotask(entra)
})

if (typeof document !== 'undefined') document.addEventListener('focusout', () => setTimeout(entra)) // appena smette di scrivere
useAuto.subscribe((a, b) => { if (a.acceso && !b.acceso) { entra(); if (zona && !lottava && a.mappa) ilMondo()?.visita(zona) } })

/** I pezzi della partita arrivano uno dopo l'altro: si aspetta un attimo di calma, poi si guarda che cosa è cambiato. */
function guarda(d: Diretta) {
  if (d.lotta) { clearTimeout(timer); da = 0; return }
  const t = Date.now(); if (!da) da = t; clearTimeout(timer); timer = setTimeout(tira, inMezzo ? 1900 : Math.max(60, Math.min(800, 2500 - (t - da))))
}
function tira() {
  da = 0; const d = useDiretta.getState(), p = d.partita; if (d.stato !== 'gioco' || !p?.intera || d.lotta) return
  const adesso: Istantanea = { tid: p.tid, nome: p.nome, tempo: p.ore * 60 + p.minuti, borsa: p.borsa, soldi: p.soldi, squadra: p.squadra, presi: p.presi, lotta: inMezzo }, nuovo = !prima || prima.tid !== p.tid || prima.nome !== p.nome || adesso.tempo < prima.tempo
  let e = confrontaEventi(prima, adesso, gia); if (!conBox) e = e.filter(x => x.k !== 'preso' || x.nuovo) // finché non si conoscono i Box, chi ne esce sembrerebbe appena preso
  if (nuovo) gia = new Set((useLento.getState().box?.dentro ?? []).map(c => c.pid)); p.squadra.forEach(c => { if (!c.uovo) gia.add(c.pid) })
  if (stremati && !nuovo && !e.some(x => x.k === 'stremati')) e = [{ k: 'stremati' }, ...e.filter(x => x.k !== 'ko')]
  prima = adesso; inMezzo = stremati = false; annuncia(e); ascolta(e, p.presi.length)
}
const annuncia = (e: Evento[]) => { if (puo('annunci')) accoda(e) }
function scatole() {
  const b = useLento.getState().box; if (!b) return; if (conBox && prima) { const e = nuoviNelBox(b.dentro, b.nomi, gia, new Set(prima.presi)); annuncia(e); if (e.length) ascolta(e, prima.presi.length) }
  conBox = true; b.dentro.forEach(c => { if (!c.uovo) gia.add(c.pid) })
}
/** La mappa segue chi gioca, e il cartello dice dove si è arrivati. */
function cammina(d: Diretta) {
  if (!d.luogo || d.luogo === zona) return
  const era = zona, loc = d.luogo, v = useVista.getState(); zona = loc; clearTimeout(attesa); if (!puo('mappa') || luogo(loc).m > useStato.getState().m) return
  if (!v.cinema) ilMondo()?.visita(loc)
  if (era && v.aperta && v.sez === 'luoghi' && v.luogo === era) v.vai({ luogo: loc }) // chi leggeva del posto di prima ora legge di questo
  if (era) attesa = setTimeout(() => { const t = Date.now(); if (zona === loc && t - (viste.get(loc) ?? 0) > 90000) { viste.set(loc, t); useRegia.setState({ zona: { loc, n: ++conta } }) } }, 1100) // avanti e indietro sul confine non basta
}
function orologio() {
  const s = useStato.getState(); if (s.momento !== null || s.stagione !== null || !useVista.getState().dal3ds) { ora = null; return }
  const c = cielo(), e: Evento[] = !ora ? [] : ora.stagione !== c.stagione ? [{ k: 'stagione', stagione: c.stagione }] : ora.momento !== c.momento ? [{ k: 'ora', momento: c.momento }] : []; if (e.length) { annuncia(e); ascolta(e, 0) } ora = { momento: c.momento, stagione: c.stagione }
}
/** A ogni notizia dal 3DS, quando il taccuino segue quella partita. */
export function segui(d: Diretta) { scena(d); guarda(d); scatole(); cammina(d); orologio(); arrivo(d.luogo) }
/** Il 3DS non c'è più, o il taccuino ha smesso di seguirlo. */
export function lascia() { clearTimeout(timer); clearTimeout(attesa); da = 0; lottava = inMezzo = stremati = false; if (sola()) chiudi() }
/** Un'altra partita, un altro taccuino: si ricomincia da zero. */
export function dimenticaTutto() { lascia(); prima = null; gia = new Set(); conBox = false; zona = null; viste = new Map(); ora = null; svuotaCoda(); scordaCoda(); useRegia.setState({ zona: null, occupata: false, erba: null, rivale: null, selvatico: false }) }
