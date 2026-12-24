import { useEffect, useRef, useState } from 'react'
import { FERMATE, medaglieA } from '../data/fermate'
import { accogli, carica, coperto, impacchetta, nomeFile, rimetti, rinomina, scatta, spacchetta, svuota, titoloDi, togli, useSalva, type Scatto } from '../lib/salvataggi'
import { inCodice, datiOra, useStato, useVista } from '../lib/stato'
import { rimettiMie, tutteMie } from '../lib/immagini'
import { suona } from '../lib/suoni'
import { daSav } from './Dal3ds'
import { Finestra } from '../ui/Cielo'
import { ilMondo } from '../ui/Scena'
import { Ritratto, Timbro, TIPO_MEDAGLIA, Titolo } from '../ui/base'

const avvisa = (testo: string, nome?: string, fai?: () => void) => useVista.getState().vai({ avviso: { testo, ...(nome && fai ? { azione: { nome, fai } } : {}) } })
/** «Oggi, 21:40», «ieri, 9:05», «24 dicembre, 18:30». */
export function quando(t: number, ora = new Date()) {
  const d = new Date(t), giorno = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), g = Math.round((giorno(ora) - giorno(d)) / 864e5), h = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
  return (g === 0 ? 'oggi' : g === 1 ? 'ieri' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', ...(d.getFullYear() !== ora.getFullYear() ? { year: 'numeric' } : {}) })) + ', ' + h
}
const PIENO = 'Non riesco a salvare: il browser non lascia spazio. Scarica un file, poi elimina qualche salvataggio.'
export function salvaOra(nome = '') {
  const s = scatta('mano', nome); if (!s) { suona.no(); avvisa(PIENO); return null }
  suona.preso(); void navigator.storage?.persist?.().catch(() => {}); avvisa(`Salvato: ${titoloDi(s)}`); return s
}
function riparti(s: Scatto) {
  const indietro = carica(s), casa = () => { useVista.getState().vai({ sez: 'viaggio', luogo: null, pkmn: null, sfida: null, cinema: null, vivo: null }); setTimeout(() => ilMondo()?.vai(FERMATE[useStato.getState().m].luogo, { dist: 46, dur: 2.6 }), 80) }
  suona.fermata(); casa(); avvisa(`Caricato: ${titoloDi(s)}`, 'Annulla', () => { indietro(); suona.tic(); casa(); avvisa('Tutto come prima.') })
}
function scarica(testo: string, nome: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([testo], { type: 'application/json' })); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); avvisa('File pronto: lo trovi tra i download.') }

function Cartolina({ s, su, apri }: { s: Scatto; su: boolean; apri: () => void }) {
  const m = useStato(x => x.m), iniziato = useStato(x => x.iniziato), mia = useStato(x => x.partita), cop = coperto(s, m, iniziato), f = FERMATE[s.dati.m], med = medaglieA(s.dati.m), presi = Object.keys(s.dati.presi).length, [nome, setNome] = useState<string | null>(null)
  return <li className={'cartolina' + (su ? ' su' : '')}><button className="fronte" aria-expanded={su} onClick={() => { suona.tic(); apri() }}>
    <span className="veduta"><Finestra {...s.cielo} /></span>
    <span className="righe"><b>{cop ? 'Una fermata più avanti della tua' : titoloDi(s)}</b><small>{!cop && s.nome ? f.nome + ', ' : ''}{quando(s.quando)}</small>{!cop && s.dati.squadra.length > 0 && <span className="fila">{s.dati.squadra.map((x, i) => <Ritratto key={i} id={x.id} />)}</span>}</span>
    {!cop && f.medaglia && <span className="annullo"><Timbro nome={f.medaglia} tipo={TIPO_MEDAGLIA[f.medaglia]} /></span>}</button>
    {su && <div className="retro"><p>{cop ? 'Arriva da un file e va oltre il punto in cui sei: se lo carichi, si scoprono posti che non hai ancora visto.' : <>{med === 1 ? 'Una medaglia' : med ? med + ' medaglie' : 'Ancora nessuna medaglia'}, {presi === 1 ? 'un Pokémon preso' : presi + ' Pokémon presi'}{s.dati.trovati.length > 0 && `, ${s.dati.trovati.length} ${s.dati.trovati.length === 1 ? 'foglio trovato' : 'fogli trovati'}`}.{iniziato && s.dati.partita !== mia && ` Taccuino di ${s.dati.nome}, un’altra partita.`}</>}</p>
      {nome !== null ? <form className="battesimo" onSubmit={e => { e.preventDefault(); rinomina(s.id, nome); setNome(null) }}><input aria-label="Nome del salvataggio" value={nome} maxLength={40} autoFocus placeholder={f.nome} onChange={e => setNome(e.target.value)} /><button className="primario">Fatto</button></form> :
      <div className="scelte strette"><button className="primario" onClick={() => riparti(s)}>Carica</button><button onClick={() => scarica(impacchetta([s]), cop ? 'taccuino-unima.json' : nomeFile([s]))}>Scarica file</button>{!cop && <button onClick={() => setNome(s.nome)}>Rinomina</button>}<button onClick={() => { togli(s.id); suona.tic(); avvisa('Salvataggio eliminato.', 'Annulla', () => { rimetti(s) }) }}>Elimina</button></div>}</div>}
  </li>
}
function Elenco({ l, linea, quanti = 6 }: { l: Scatto[]; linea?: boolean; quanti?: number }) {
  const [su, setSu] = useState<string | null>(null), [tutti, setTutti] = useState(false), v = tutti ? l : l.slice(0, quanti)
  return <><ul className={'cartoline' + (linea ? ' in-linea' : '')}>{v.map(s => <Cartolina key={s.id} s={s} su={su === s.id} apri={() => setSu(su === s.id ? null : s.id)} />)}</ul>{l.length > quanti && <button className="testo" onClick={() => setTutti(!tutti)}>{tutti ? 'Mostra solo gli ultimi' : `Mostra tutti e ${l.length}`}</button>}</>
}
/** Aprire un file o incollare un codice: finisce nell'elenco, non sopra la partita in corso. */
function Porta({ dopo }: { dopo?: (s: Scatto) => void }) {
  const file = useRef<HTMLInputElement>(null), [cod, setCod] = useState(''), [msg, setMsg] = useState<{ t: string; s?: Scatto; male?: boolean } | null>(null), [sopra, setSopra] = useState(false), esito = useRef<HTMLDivElement>(null)
  useEffect(() => { if (msg) esito.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [msg])
  const leggi = async (testo: string) => {
    try {
      const st = useStato.getState(), { scatti, immagini } = spacchetta(testo), r = accogli(scatti); if (!r.ok) throw Error(PIENO)
      const im = await rimettiMie(immagini), primo = r.nuovi[0] ?? useSalva.getState().lista.find(x => x.id === scatti[0].id); setCod(''); suona.apri()
      setMsg({ t: (r.nuovi.length ? (r.nuovi.length === 1 ? 'Aggiunto un salvataggio.' : `Aggiunti ${r.nuovi.length} salvataggi.`) : 'Questi salvataggi c’erano già.') + (r.nuovi.length && r.gia ? ` Gli altri ${r.gia} c’erano già.` : '') + (im ? ` ${im === 1 ? 'Rimessa un’immagine tua' : `Rimesse ${im} immagini tue`}.` : '') + (primo && coperto(primo, st.m, st.iniziato) ? ' Il più recente va oltre il punto in cui sei: se lo carichi, scopri posti nuovi.' : ''), s: primo })
    } catch (e) { suona.no(); setMsg({ t: (e as Error).message, male: true }) }
  }
  const prendi = async (f?: File | null) => { if (!f) return; if (f.size > 60e6) { setMsg({ t: 'Questo file è troppo grande per essere un salvataggio del taccuino.', male: true }); return }
    if (/\.(sav|dsv|sa[0-9])$/i.test(f.name)) { try { const st = useStato.getState(), s = await daSav(f); suona.apri(); setMsg({ t: `Letta la partita di Pokémon Bianco: ${s.dati.squadra.length} Pokémon in squadra, ${Object.keys(s.dati.presi).length} nel Pokédex.` + (coperto(s, st.m, st.iniziato) ? ' Va oltre il punto in cui sei nel taccuino: se la carichi, scopri posti nuovi.' : ''), s }) } catch (e) { suona.no(); setMsg({ t: (e as Error).message, male: true }) } return }
    await leggi(await f.text()) }
  return <div className={'porta' + (sopra ? ' sopra' : '')} onDragOver={e => { e.preventDefault(); setSopra(true) }} onDragLeave={() => setSopra(false)} onDrop={e => { e.preventDefault(); setSopra(false); void prendi(e.dataTransfer.files[0]) }}>
    <input ref={file} id="f-salva" type="file" accept=".json,.sav,.dsv,application/json,text/plain" hidden onChange={e => { void prendi(e.target.files?.[0]); e.target.value = '' }} /><div className="scelte"><button className={dopo ? 'primario' : ''} onClick={() => file.current?.click()}>Apri un file</button></div>
    <details><summary>Ho un codice</summary><textarea id="o-cod" aria-label="Codice del salvataggio" rows={3} placeholder="Incolla qui il codice" value={cod} onChange={e => setCod(e.target.value)} /><div className="scelte"><button disabled={!cod.trim()} onClick={() => void leggi(cod)}>Leggi il codice</button></div></details>
    {msg && <div ref={esito} className={'esito' + (msg.male ? ' male' : '')} role={msg.male ? 'alert' : 'status'}><p>{msg.t}</p>{msg.s && <button className="primario" onClick={() => { setMsg(null); (dopo ?? riparti)(msg.s!) }}>Caricalo adesso</button>}</div>}</div>
}
/** Dalla copertina: riprendere una partita su un taccuino ancora vuoto. */
export function Riprendi({ indietro }: { indietro: () => void }) {
  const l = useSalva(x => x.lista)
  return <div className="domanda"><h2>Riprendi il viaggio</h2>{l.length ? <Elenco l={l} quanti={4} /> : <p>Su questo dispositivo non ci sono salvataggi. Se ne hai scaricato uno, aprilo qui.</p>}<Porta dopo={riparti} /><button className="testo indietro" onClick={indietro}>Copertina</button></div>
}
export function Salvataggi() {
  const l = useSalva(x => x.lista), mia = useStato(s => s.partita), m = useStato(s => s.m), [nome, setNome] = useState(''), [cod, setCod] = useState(''), [via, setVia] = useState(false), [attesa, setAttesa] = useState(false)
  const mano = l.filter(s => s.genere === 'mano'), tappe = l.filter(s => s.genere === 'tappa' && s.dati.partita === mia), altre = l.filter(s => s.genere === 'tappa' && s.dati.partita !== mia), prima = l.filter(s => s.genere === 'prima')
  return <section className="sez"><Titolo>Salvataggi</Titolo>
    <form className="salva-ora" onSubmit={e => { e.preventDefault(); if (salvaOra(nome)) setNome('') }}><input id="n-salva" aria-label="Nome del salvataggio" value={nome} maxLength={40} autoComplete="off" placeholder={`Un nome, se vuoi (${FERMATE[m].nome})`} onChange={e => setNome(e.target.value)} /><button className="primario grande">Salva adesso</button></form>
    <p className="nota">La partita in corso resta comunque in memoria da sola. Un salvataggio è un punto a cui tornare. Vale per il taccuino: quello del DS lo fai sulla cartuccia.</p>
    {mano.length > 0 && <><h2>Fatti da te</h2><Elenco l={mano} /></>}
    <h2>Automatici</h2>{tappe.length ? <Elenco l={tappe} linea /> : <p>Ogni volta che raggiungi una fermata o vinci una medaglia, il taccuino salva da solo.</p>}
    {altre.length > 0 && <><h2>Altre partite</h2><Elenco l={altre} quanti={3} /></>}
    {prima.length > 0 && <><h2>Copie di sicurezza</h2><p>Fatte un attimo prima di caricare, correggere la fermata o ricominciare.</p><Elenco l={prima} quanti={3} /></>}
    <h2>Su un altro dispositivo</h2><p>I salvataggi vivono in questo browser. Per portarli altrove, o tenerne una copia, scarica un file e riaprilo di là. Il file completo comprende anche le immagini aggiunte da te. Qui puoi aprire anche il <b>.sav</b> di Pokémon Bianco.</p>
    <div className="scelte"><button className="primario" disabled={attesa} onClick={async () => { setAttesa(true); const tutti = l.length ? l : [scatta('mano')].filter(x => x !== null); if (tutti.length) scarica(impacchetta(tutti, await tutteMie()), nomeFile([])); else avvisa(PIENO); setAttesa(false) }}>Scarica tutto</button><button onClick={async () => { const c = inCodice(datiOra()); try { await navigator.clipboard.writeText(c); setCod(''); avvisa('Codice copiato.') } catch { setCod(c) } }}>Copia come codice</button></div>
    {cod && <><p>Non posso copiarlo da solo: selezionalo qui.</p><textarea aria-label="Il tuo codice" rows={3} readOnly value={cod} onFocus={e => e.target.select()} /></>}
    <Porta />
    {l.length > 0 && (via ? <div className="conferma"><p>Elimino tutti e {l.length} i salvataggi da questo browser. La partita in corso resta. Non si può annullare.</p><div className="scelte"><button className="pericolo" onClick={() => { svuota(); setVia(false); avvisa('Salvataggi eliminati.') }}>Elimina tutti</button><button onClick={() => setVia(false)}>Tienili</button></div></div> : <button className="testo" onClick={() => setVia(true)}>Elimina tutti i salvataggi</button>)}</section>
}
