import { useEffect, useState } from 'react'
import { luogo } from '../data/luoghi'
import { FERMATE } from '../data/fermate'
import { MOSSE, TIPI, specie } from '../lib/dati'
import { baseDi, collega, fondi, lega, novita, stessa, useDiretta, useLegame, type Diretta, type InCampo } from '../lib/diretta'
import { apriSav, leggiPartita, type Creatura, type Partita5 } from '../lib/gen5'
import { efficacia, migliore, mosseConsigliate } from '../lib/lotta'
import { quanteMedaglie } from '../lib/mappe'
import { accogli, nuovoId, scatta, useSalva, type Scatto } from '../lib/salvataggi'
import { cieloDi, datiOra, useStato, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { ilMondo } from '../ui/Scena'
import { Ritratto, Tipo, Titolo } from '../ui/base'
import { arriva } from './Viaggio'

const avvisa = (testo: string) => useVista.getState().vai({ avviso: { testo } })
/** Riporta nel taccuino ciò che è successo sul 3DS. */
function sincronizza(p: Partita5, mappa: number) {
  const s = useStato.getState(), { m, ...resto } = novita(s, p, mappa), nuovi = resto.presi ? p.presi.filter(i => !s.presi[i]) : []
  if (Object.keys(resto).length) s.set(resto)
  if (nuovi.length === 1) { suona.preso(); avvisa(`${specie(nuovi[0]).n} è nel Pokédex.`) }
  if (m !== undefined) arriva(m) // con salvataggio automatico
}
/** Il filo che tiene insieme 3DS e taccuino: vive finché l'app è aperta. */
export function Filo() {
  useEffect(() => {
    void collega(); let prima: string | null = null
    const f = (d: Diretta) => {
      if (d.stato !== 'gioco' || !d.partita) return; const s = useStato.getState(), { legame, segui } = useLegame.getState(); if (!s.iniziato || !segui || !stessa(legame, d.partita, s.partita)) return
      sincronizza(d.partita, d.mappa); const v = useVista.getState(); if (d.luogo && d.luogo !== prima) { if (prima && !v.cinema && !v.vivo && !v.luogo && luogo(d.luogo).m <= useStato.getState().m) ilMondo()?.vai(d.luogo, { dist: 40, dur: 2.6 }); prima = d.luogo }
    }
    f(useDiretta.getState()); const via = [useDiretta.subscribe(f), useLegame.subscribe(() => f(useDiretta.getState()))]; return () => via.forEach(x => x())
  }, [])
  return null
}
/** Il luogo del 3DS, se questo taccuino lo segue. */
export const useLuogoVivo = () => { const l = useDiretta(d => (d.stato === 'gioco' && d.partita ? d.luogo : null)), io = useSeguo(), m = useStato(s => s.m); return io && l && luogo(l).m <= m ? l : null }
export const useSeguo = () => { const p = useDiretta(d => d.partita), { legame, segui } = useLegame(), mia = useStato(s => s.partita); return !!p && segui && stessa(legame, p, mia) }
export function comincia(p: Partita5, mappa: number) {
  const s = useStato.getState(), nuovo = !s.iniziato; if (!nuovo) scatta('prima', 'Prima di seguire il 3DS')
  if (nuovo) { s.set(fondi(datiOra(), p, mappa)); scatta('tappa') } lega(p, useStato.getState().partita); suona.fermata()
  if (nuovo) { useVista.getState().vai({ sez: 'diretta' }); setTimeout(() => ilMondo()?.vai(FERMATE[useStato.getState().m].luogo, { dist: 46, dur: 3.4 }), 60) } else avvisa('Da ora il taccuino segue il 3DS.')
}

const colorePs = (ps: number, max: number) => (ps * 2 > max ? '#2f9e58' : ps * 5 > max ? '#d99412' : '#d8392a')
export const Vita = ({ c }: { c: { ps: number; psMax: number } }) => <span className="vita" role="img" aria-label={`${c.ps} PS su ${c.psMax}`}><i style={{ width: (c.psMax ? Math.max(c.ps ? 3 : 0, (c.ps / c.psMax) * 100) : 0) + '%', background: colorePs(c.ps, c.psMax) }} /></span>

function Contro({ n, squadra }: { n: InCampo; squadra: Creatura[] }) {
  const d = specie(n.id), teme = TIPI.map((_, t) => ({ t, x: efficacia(t, d.t) })).filter(x => x.x > 1).sort((a, b) => b.x - a.x), lui = { id: n.id, liv: n.liv, mosse: mosseConsigliate(n.id, n.liv) }, resta = n.psMax ? (n.ps / n.psMax) * 100 : 0
  const idee = squadra.filter(c => c.ps > 0 && !c.uovo && c.mosse.length).map(c => { const b = migliore({ id: c.id, liv: c.liv, mosse: c.mosse }, lui); return { c, b, colpi: b.d > 0 ? Math.max(1, Math.ceil(resta / b.d)) : Infinity } }).filter(x => x.colpi < Infinity).sort((a, b) => a.colpi - b.colpi || b.b.d - a.b.d).slice(0, 3)
  return <div className="contro"><button className="sfidante" onClick={() => useVista.getState().vai({ sez: 'pokedex', pkmn: n.id })} aria-label={`Apri la scheda di ${d.n}`}><Ritratto id={n.id} modo="vivo" /></button>
    <div className="dati"><h2>{d.n} <small>Lv. {n.liv}</small></h2><Vita c={n} /><div className="tipi">{d.t.map(t => <Tipo key={t} t={t} />)}</div></div>
    {n.ps > 0 && <><div className="teme"><h3>Teme</h3><div className="tipi">{teme.map(x => <Tipo key={x.t} t={x.t} x={x.x > 2 ? '×4' : undefined} />)}</div></div>
      {idee.length > 0 && <div className="mosse"><h3>I tuoi colpi migliori</h3><ul>{idee.map((x, i) => <li key={i}><Ritratto id={x.c.id} modo="vivo" /><div><b>{MOSSE[x.b.mossa][0]}</b><small>{x.c.nome || specie(x.c.id).n}</small></div><span>{x.colpi === 1 ? 'basta un colpo' : x.colpi + ' colpi'}</span></li>)}</ul></div>}</>}</div>
}
function InDiretta({ d, p }: { d: Diretta; p: Partita5 }) {
  const seguo = useSeguo(), { legame } = useLegame(), s = useStato(), med = quanteMedaglie(p.medaglie), perso = d.stato === 'perso', altra = legame && legame.partita === s.partita && !stessa(legame, p, s.partita), l = d.luogo ? luogo(d.luogo) : null
  const tel = d.indirizzi.find(x => /\/\/(192\.168|10|172)\./.test(x)) ?? d.indirizzi[0]
  return <section className="sez dal3ds"><header className="testata"><p className={'segnale' + (perso ? ' perso' : '')}>{perso ? 'Collegamento perso' : 'In diretta'}</p><h1>{l?.n ?? 'In viaggio'}</h1><p className="voce">{p.nome}, {p.ore} {p.ore === 1 ? 'ora' : 'ore'} e {p.minuti} minuti di gioco, {med === 0 ? 'nessuna medaglia' : med === 1 ? 'una medaglia' : med + ' medaglie'}.</p></header>
    {perso && <p>Il 3DS non risponde da un po’: è chiuso, lontano dal Wi-Fi, o hai lasciato il gioco. Riprendo appena torna.</p>}
    {!seguo && <div className="invito"><p>{altra ? `Questo taccuino segue già la partita di ${legame.nome}. Se passi a questa, le due si mescolano: meglio cominciare un taccuino nuovo.` : 'Se il taccuino segue questa partita, squadra, Pokédex e fermate si aggiornano da soli. Prima ne salvo una copia.'}</p><div className="scelte"><button className={altra ? '' : 'primario grande'} onClick={() => comincia(p, d.mappa)}>{altra ? 'Segui comunque questa' : 'Segui questa partita'}</button></div></div>}
    {d.lotta && d.lotta.suo.map((n, i) => <Contro key={n.id + ':' + i} n={n} squadra={p.squadra} />)}
    <h2>Con te adesso</h2><ul className="equipaggio">{p.squadra.map((c, i) => c.uovo ? <li key={i} className="uovo"><i aria-hidden /><div><b>Un uovo</b></div></li> : <li key={i} className={c.ps ? '' : 'ko'}><button onClick={() => useVista.getState().vai({ sez: 'pokedex', pkmn: c.id })}><Ritratto id={c.id} modo="vivo" /><div><b>{c.nome || specie(c.id).n}{c.cromatico && <em>cromatico</em>}</b><small>Lv. {c.liv}{c.ps === 0 ? ', esausto' : c.stato ? ', ' + c.stato : ''}</small><Vita c={c} /></div><span className="ps">{c.ps}<small>/{c.psMax}</small></span></button></li>)}</ul>
    {seguo && <p className="nota">Il taccuino segue questa partita e salva da solo a ogni fermata. <button className="testo" onClick={() => { useLegame.setState({ segui: false }); suona.tic() }}>Smetti di seguirla</button></p>}
    {tel && <p className="nota">Per tenerlo accanto al 3DS, apri dal telefono, sulla stessa rete: <b className="indirizzo">{tel}</b></p>}</section>
}
/** Legge un .sav e lo mette tra i salvataggi, senza toccare il taccuino aperto. */
export async function daSav(f: File): Promise<Scatto> {
  const p = leggiPartita(apriSav(new Uint8Array(await f.arrayBuffer()))), dati = fondi(baseDi(datiOra(), p), p), ora = new Date(), s: Scatto = { id: nuovoId(), genere: 'mano', quando: ora.getTime(), nome: 'Dalla cartuccia', cielo: cieloDi(dati, ora), dati }, r = accogli([s])
  if (!r.ok) throw Error('Il browser non lascia spazio per un altro salvataggio.'); return useSalva.getState().lista.find(x => x.id === s.id) ?? s
}
export function Dal3ds() {
  const d = useDiretta(), [passi, setPassi] = useState(false)
  if (d.partita && (d.stato === 'gioco' || d.stato === 'perso')) return <InDiretta d={d} p={d.partita} />
  return <section className="sez dal3ds"><Titolo>Dal 3DS</Titolo>
    {d.ponte ? <div className="attesa"><i aria-hidden /><div><b>{d.stato === 'titolo' ? 'Il 3DS è in rete' : d.stato === 'occupato' ? 'Il ponte è già aperto altrove' : 'Aspetto il 3DS'}</b><p>{d.stato === 'titolo' ? 'Apri la tua partita: appena si carica, la vedi qui.' : d.stato === 'occupato' ? 'Chiudi l’altra finestra in cui gira il taccuino, poi riavvia questa.' : 'Accendi Pokémon Bianco sul 3DS, sulla stessa rete Wi-Fi di questo computer. Ci mette fino a mezzo minuto.'}</p></div></div>
      : <p className="grande-testo">La tua partita vera può entrare nel taccuino: dove sei, chi hai in squadra, contro chi stai lottando.</p>}
    <h2>Subito, con il file del salvataggio</h2><p>Copia dalla scheda SD il file <b>.sav</b> di Pokémon Bianco. Con TWiLight di solito sta nella cartella «saves», accanto al gioco. Il taccuino lo legge soltanto.</p>
    <div className="scelte"><button className="primario" onClick={() => { useVista.getState().vai({ sez: 'salvataggi' }); setTimeout(() => document.querySelector('.porta')?.scrollIntoView({ block: 'center' }), 60) }}>Apri un file .sav</button></div>
    <h2>In diretta, senza fili</h2><p>Un piccolo modulo gira accanto al gioco e racconta la partita a questo computer, attraverso il Wi-Fi di casa. È sperimentale: sul 3DS vero non è ancora stato provato.</p>
    {passi ? <ol className="istruzioni"><li>Fai una copia del tuo file .sav.</li><li>Prepara i file per la scheda SD seguendo la guida <b>mod3ds/LEGGIMI.md</b>, nel progetto.</li><li>Nelle impostazioni del gioco in TWiLight scegli nds-bootstrap <b>Nightly</b> e <b>modalità DS</b>.</li><li>Sul computer avvia <b>npm run gioca</b> e lascia aperta la finestra.</li>{d.ponte ? <li>Accendi Pokémon Bianco e torna qui.</li> : <li>Su quel computer apri <b>http://localhost:5173</b> e accendi Pokémon Bianco. La diretta arriva lì, non su questa pagina: per portarci la tua partita usa «Scarica tutto» in Salvataggi.</li>}</ol> : <div className="scelte"><button onClick={() => setPassi(true)}>Come si prepara</button></div>}</section>
}
/** Striscia sulla mappa: la squadra vera, e chi hai davanti. */
export function StrisciaViva() {
  const d = useDiretta(), vai = useVista(v => v.vai), sez = useVista(v => v.sez), p = d.partita; if (d.stato !== 'gioco' || !p || sez === 'diretta') return null
  const n = d.lotta?.suo[0]
  return <button className={'striscia targa' + (n ? ' lotta' : '')} aria-label="Apri la diretta dal 3DS" onClick={() => { suona.tic(); vai({ sez: 'diretta' }) }}>
    {n ? <><span className="rivale"><Ritratto id={n.id} modo="vivo" /><span><b>{specie(n.id).n}</b><small>Lv. {n.liv}</small><Vita c={n} /></span></span></> : <b className="segnale">{d.luogo ? luogo(d.luogo).n : 'In diretta'}</b>}
    <span className="sei">{p.squadra.filter(c => !c.uovo).map((c, i) => <span key={i} className={c.ps ? '' : 'ko'}><Ritratto id={c.id} modo="vivo" /><Vita c={c} /></span>)}</span></button>
}
