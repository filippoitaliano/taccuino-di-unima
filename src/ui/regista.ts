// La regia automatica: ascolta la partita vera e decide che cosa mostrare, quando, e quando tirarsi indietro.
// Tre regole: non chiudere mai ciò che ha aperto chi gioca, non insistere se chi gioca ha chiuso, e fermarsi del tutto se gli automatismi sono spenti.
import { create } from 'zustand'
import { luogo } from '../data/luoghi'
import type { Sfida } from '../data/sfide'
import { puo, useAuto } from '../lib/auto'
import { arrivo, ascolta, scordaCoda } from '../lib/aralia'
import { chiSfida, vive } from '../lib/consigli'
import { daCura, daLotta, doveE, impara, useEdifici, type Dove } from '../lib/edifici'
import { concludi, useDiretta, useLento, type Diretta } from '../lib/diretta'
import { accoda, confrontaEventi, nuoviNelBox, raduna, svuotaCoda, type Evento, type Istantanea } from '../lib/eventi'
import { chiaveP, segna } from '../lib/palestra'
import { cieloDi, useStato, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { ilMondo } from './Scena'

/** `occupata`: la scena sta ancora raccontando com'è finita la lotta. `svelato`: chi c'è in campo si può mostrare; prima, sul 3DS c'è ancora la presentazione. */
export const useRegia = create<{ zona: { loc: string; n: number } | null; occupata: boolean; svelato: boolean; /** in questa lotta chi gioca ha chiesto tutti i consigli */ consigli: boolean; rivale: Sfida | null; selvatico: boolean; /** l'edificio in cui si trova chi gioca */ posto: Dove | null; /** l'ultima cura: com'era ridotta la squadra, e se è servita a capire che posto è */ cura: { n: number; t: number; prima: Record<number, number>; scoperto: boolean } | null; /** la macchina delle cure sta lavorando: si esce dopo */ guarisce: boolean }>(() => ({ zona: null, occupata: false, svelato: true, consigli: false, rivale: null, selvatico: false, posto: null, cura: null, guarisce: false }))
/** Quanto dura sul 3DS la presentazione di chi sfida, e quella di un selvatico. */
const PRESENTA = 9000, SBUCA = 1300
const cielo = () => cieloDi(useStato.getState(), useVista.getState().ora)
/** Chi gioca sta scrivendo o guardando altro: si aspetta. */
export const libero = () => { const v = useVista.getState(); return !v.cinema && !v.planetario && !v.carta && !document.activeElement?.matches('input:not([type=checkbox]),textarea,select') }

let prima: Istantanea | null = null, gia = new Set<number>(), conBox = false, timer: ReturnType<typeof setTimeout> | undefined, da = 0
let finale: Diretta['lotta'] = null, contata = false // l'ultima lotta vista, e se è già finita nel conto della palestra
let lottava = false, inMezzo = false, stremati = false, chiusa = false, noi = false, ritorno: ReturnType<typeof setTimeout> | undefined
let inizio = { presi: new Set<number>(), pid: new Set<number>() }, zona: string | null = null, viste = new Map<string, number>(), attesa: ReturnType<typeof setTimeout> | undefined, conta = 0, ora: { momento: string; stagione: number } | null = null

const sola = () => { const v = useVista.getState().vivo; return v?.modo === 'diretta' && !!v.sola }
/** Richiude la scena, ma solo se l'aveva aperta il taccuino. */
export const chiudi = () => { clearTimeout(ritorno); if (sola()) { noi = true; useVista.getState().vai({ vivo: null }); noi = false } }
let velo: ReturnType<typeof setTimeout> | undefined, vuoto: ReturnType<typeof setTimeout> | undefined, fermo = 0, dovera = 0, vivaDa = ''
/** Da qui in poi si vede chi è in campo. */
export const svela = () => { clearTimeout(velo); if (!useRegia.getState().svelato) useRegia.setState({ svelato: true }) }
/** È stato preso durante questa lotta? */
export const catturato = (id: number) => { const p = useDiretta.getState().partita; return !!p && ((p.presi.includes(id) && !inizio.presi.has(id)) || p.squadra.some(c => c.id === id && !inizio.pid.has(c.pid))) }

function scena(d: Diretta) {
  const L = d.lotta, s = useStato.getState()
  if (L && !lottava) {
    chiusa = false; clearTimeout(ritorno); inizio = { presi: new Set(d.partita!.presi), pid: new Set(d.partita!.squadra.map(c => c.pid)) }
    const aula = daLotta(d.mappa, useEdifici.getState().imparati); if (aula) impara(d.mappa, aula)
    const n = L.suo[0], selvatico = !!n && (L.solo || !!L.coppia) && !useRegia.getState().posto && vive(n.id, d.luogo, cielo().stagione, s.m, n.liv), riprende = Date.now() - fermo < 60000 && dovera === d.mappa && !selvatico // chi sfida manda in campo un altro dopo una pausa lunga
    dovera = d.mappa; vivaDa = campo(L); clearTimeout(velo); useRegia.setState({ svelato: riprende, ...(!riprende && { consigli: false }) }); if (!riprende) velo = setTimeout(svela, selvatico ? SBUCA : PRESENTA)
    const rivale = n && !selvatico ? chiSfida(n, d.luogo, s.m, s.starter) : null; useRegia.setState({ zona: null, selvatico, rivale })
    const q = useRegia.getState().posto, capo = !!rivale?.premio?.startsWith('Medaglia'); if (capo && q && !q.certo && q.tipo !== 'palestra') impara(d.mappa, 'palestra') // dove c'è chi comanda, è la palestra
    if (capo && d.luogo) segna(chiaveP(s.partita, d.luogo), c => ({ ...c, capo: true, battuto: false })); if (riprende && contata && d.luogo) segna(chiaveP(s.partita, d.luogo), c => ({ ...c, vinti: Math.max(0, c.vinti - 1) })); contata = false // non era finita: era solo una pausa
  }
  if (L && d.partita!.squadra.some(c => !c.uovo) && d.partita!.squadra.every(c => c.uovo || !c.ps)) stremati = true
  if (L && !useRegia.getState().svelato && campo(L) !== vivaDa) svela() // qualcuno ha già colpito: sul 3DS si vedono tutti
  if (L) finale = L; else if (lottava) contata = contaVinta(d)
  if (!L && lottava) { clearTimeout(velo); if (sola()) torna(6000) }
  // la fine della lotta: tutti a terra da un po', oppure si sta già camminando altrove
  clearTimeout(vuoto); if (L && d.mappa !== dovera) { queueMicrotask(concludi) } else if (L && !L.vivi) vuoto = setTimeout(() => { fermo = Date.now(); concludi() }, L.tanti ? 20000 : useRegia.getState().rivale ? 13000 : 8500)
  lottava = !!L; if (L) inMezzo = true
  if (L) fuoriDaQui()
  entra()
}
/** Una sfida vinta in palestra contro chi non la comanda va nel conto. */
function contaVinta(d: Diretta) { const { posto, rivale, selvatico } = useRegia.getState(), sq = d.partita?.squadra.filter(c => !c.uovo) ?? []; if (posto?.tipo !== 'palestra' || selvatico || !finale || finale.vivi || !sq.some(c => c.ps > 0)) return false; const k = chiaveP(useStato.getState().partita, posto.loc); if (rivale) { if (rivale.premio?.startsWith('Medaglia')) segna(k, c => ({ ...c, battuto: true })); return false } segna(k, c => ({ ...c, vinti: c.vinti + 1 })); return true }
const campo = (l: NonNullable<Diretta['lotta']>) => [...l.mio, ...l.suo].map(x => x.id + ':' + x.ps).join()
/** Se la scena non si congeda da sola, ci si pensa qui. */
function torna(tra: number) { clearTimeout(ritorno); ritorno = setTimeout(() => (useRegia.getState().occupata ? torna(2000) : chiudi()), tra) }
/** Se si sta lottando e nessuno guarda altro, si entra nella scena. */
function entra() { if (lottava && !chiusa && puo('scene') && !useVista.getState().vivo && libero()) { suona.balzo(); useVista.getState().vai({ vivo: { modo: 'diretta', sola: true }, cielo: false }) } }

// ── gli edifici ──
let chiave = '', rifiutato = '', porta: ReturnType<typeof setTimeout> | undefined, gesto = 0, curate = 0
if (typeof document !== 'undefined') for (const k of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(k, () => { gesto = Date.now() }, { capture: true, passive: true })
const interno = () => useVista.getState().vivo?.modo === 'interno'
/** Lascia l'edificio, senza contarlo come un rifiuto di chi gioca. */
function fuoriDaQui() { if (interno()) { noi = true; useVista.getState().vai({ vivo: null }); noi = false } }
/** Entra, se lo schermo è tranquillo. Chi sta toccando il taccuino in quel momento viene lasciato in pace. */
function visita(tra = 650) { clearTimeout(porta); porta = setTimeout(() => {
  const { posto: q, occupata } = useRegia.getState(), v = useVista.getState(); if (!q || rifiutato === chiave || !puo('scene') || lottava || v.vivo || (q.dubbio && !q.tipo) || luogo(q.loc).m > useStato.getState().m) return
  if (!libero() || occupata || Date.now() - gesto < 5000) { visita(1500); return } suona.porta(); v.vai({ vivo: { modo: 'interno', mappa: q.mappa }, cielo: false })
}, tra) }
/** Chi gioca tocca «Entra»: si va subito, e non è più un rifiuto. */
export const entraQui = () => { const q = useRegia.getState().posto; if (!q) return; rifiutato = ''; suona.porta(); useVista.getState().vai({ vivo: { modo: 'interno', mappa: q.mappa }, cielo: false }) }
function esci() { clearTimeout(porta); porta = setTimeout(() => { if (useRegia.getState().posto) return; if (useRegia.getState().guarisce) esci(); else fuoriDaQui() }, 900) }
function edificio(d: Diretta) {
  const q = d.stato === 'gioco' && d.partita ? doveE(d.mappa, useEdifici.getState().imparati) : null, era = useRegia.getState().posto; if (q?.mappa === era?.mappa && q?.tipo === era?.tipo) return
  const k = q ? q.loc + ':' + (q.tipo ?? q.mappa) : '', altrove = k !== chiave && !(era && q?.mappa === era.mappa); if (rifiutato && !altrove) rifiutato = k; else if (altrove) rifiutato = ''
  chiave = k; useRegia.setState({ posto: q }); if (!q) { esci(); return } if (!altrove && !q.tipo) return
  const v = useVista.getState().vivo; if (v?.modo === 'interno' && v.mappa !== q.mappa && altrove) fuoriDaQui(); visita()
}
useEdifici.subscribe(() => edificio(useDiretta.getState()))

useVista.subscribe((a, b) => {
  if (b.vivo?.modo === 'interno' && !a.vivo && !noi) rifiutato = chiave // chiuso a mano: per questa visita non si riapre
  if (b.vivo && !a.vivo && useRegia.getState().posto) visita(900) // finita la lotta si è ancora qui dentro
  if (b.vivo?.modo === 'diretta' && !a.vivo && !noi) { clearTimeout(ritorno); if (lottava) chiusa = true } // chiusa a mano: per questa lotta non si riapre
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
  if (prima && e.some(x => x.k === 'cura')) {
    const q = useRegia.getState().posto, tipo = daCura(d.mappa, useEdifici.getState().imparati); useRegia.setState({ cura: { n: ++curate, t: Date.now(), prima: Object.fromEntries(prima.squadra.map(c => [c.pid, c.psMax ? c.ps / c.psMax : 1])), scoperto: !!tipo } }); if (tipo) impara(d.mappa, tipo)
    if (interno() && (tipo ?? q?.tipo) === 'centro') e = e.filter(x => x.k !== 'cura') // la si guarda dal vivo
  }
  prima = adesso; inMezzo = stremati = false; annuncia(raduna(e)); ascolta(e, p.presi.length)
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
export function segui(d: Diretta) { scena(d); guarda(d); scatole(); cammina(d); edificio(d); orologio(); arrivo(d.luogo) }
/** Il 3DS non c'è più, o il taccuino ha smesso di seguirlo. */
export function lascia() { clearTimeout(timer); clearTimeout(attesa); clearTimeout(velo); clearTimeout(vuoto); da = 0; lottava = inMezzo = stremati = false; if (sola()) chiudi(); clearTimeout(porta); chiave = rifiutato = ''; useRegia.setState({ posto: null }); fuoriDaQui() }
/** Un'altra partita, un altro taccuino: si ricomincia da zero. */
export function dimenticaTutto() { lascia(); prima = null; gia = new Set(); conBox = false; zona = null; viste = new Map(); ora = null; svuotaCoda(); scordaCoda(); useRegia.setState({ zona: null, occupata: false, svelato: true, rivale: null, selvatico: false, cura: null, guarisce: false }) }
