import { date, time, tr } from '../i18n'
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
  const d = new Date(t), giorno = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), g = Math.round((giorno(ora) - giorno(d)) / 864e5), h = time(d)
  return (g === 0 ? tr('today') : g === 1 ? tr('yesterday') : date(d, { day: 'numeric', month: 'long', ...(d.getFullYear() !== ora.getFullYear() ? { year: 'numeric' } : {}) })) + ', ' + h
}
const PIENO = tr('I can’t save: the browser has no room. Download a file, then delete a few saves.')
export function salvaOra(nome = '') {
  const s = scatta('mano', nome); if (!s) { suona.no(); avvisa(PIENO); return null }
  suona.preso(); void navigator.storage?.persist?.().catch(() => {}); avvisa(tr('Saved: {0}', titoloDi(s))); return s
}
function riparti(s: Scatto) {
  const indietro = carica(s), casa = () => { useVista.getState().vai({ sez: 'viaggio', luogo: null, pkmn: null, sfida: null, cinema: null, vivo: null }); setTimeout(() => ilMondo()?.vai(FERMATE[useStato.getState().m].luogo, { dist: 46, dur: 2.6 }), 80) }
  suona.fermata(); casa(); avvisa(tr('Loaded: {0}', titoloDi(s)), tr('Undo'), () => { indietro(); suona.tic(); casa(); avvisa(tr('Everything as before.')) })
}
function scarica(testo: string, nome: string) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([testo], { type: 'application/json' })); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); avvisa(tr('File ready: you’ll find it in your downloads.')) }

function Cartolina({ s, su, apri }: { s: Scatto; su: boolean; apri: () => void }) {
  const m = useStato(x => x.m), iniziato = useStato(x => x.iniziato), mia = useStato(x => x.partita), cop = coperto(s, m, iniziato), f = FERMATE[s.dati.m], med = medaglieA(s.dati.m), presi = Object.keys(s.dati.presi).length, [nome, setNome] = useState<string | null>(null)
  return <li className={'cartolina' + (su ? ' su' : '')}><button className="fronte" aria-expanded={su} onClick={() => { suona.tic(); apri() }}>
    <span className="veduta"><Finestra {...s.cielo} /></span>
    <span className="righe"><b>{cop ? tr('A stop further ahead than yours') : titoloDi(s)}</b><small>{!cop && s.nome ? f.nome + ', ' : ''}{quando(s.quando)}</small>{!cop && s.dati.squadra.length > 0 && <span className="fila">{s.dati.squadra.map((x, i) => <Ritratto key={i} id={x.id} />)}</span>}</span>
    {!cop && f.medaglia && <span className="annullo"><Timbro nome={f.medaglia} tipo={TIPO_MEDAGLIA[f.medaglia]} /></span>}</button>
    {su && <div className="retro"><p>{cop ? tr('It comes from a file and goes beyond where you are: if you load it, places you haven’t seen yet are revealed.') : <>{med === 1 ? tr('One Badge') : med ? tr('{0} Badges', med) : tr('No Badges yet')}, {presi === 1 ? tr('one Pokémon caught') : presi + tr(' Pokémon caught')}{s.dati.trovati.length > 0 && `, ${s.dati.trovati.length} ${s.dati.trovati.length === 1 ? tr('page found') : tr('pages found')}`}.{iniziato && s.dati.partita !== mia && tr(' {0}’s notebook, another game.', s.dati.nome)}</>}</p>
      {nome !== null ? <form className="battesimo" onSubmit={e => { e.preventDefault(); rinomina(s.id, nome); setNome(null) }}><input aria-label={tr('Name of the save')} value={nome} maxLength={40} autoFocus placeholder={f.nome} onChange={e => setNome(e.target.value)} /><button className="primario">{tr('Done')}</button></form> :
      <div className="scelte strette"><button className="primario" onClick={() => riparti(s)}>{tr('Load')}</button><button onClick={() => scarica(impacchetta([s]), cop ? 'taccuino-unima.json' : nomeFile([s]))}>{tr('Download file')}</button>{!cop && <button onClick={() => setNome(s.nome)}>{tr('Rename')}</button>}<button onClick={() => { togli(s.id); suona.tic(); avvisa(tr('Save deleted.'), tr('Undo'), () => { rimetti(s) }) }}>{tr('Delete')}</button></div>}</div>}
  </li>
}
function Elenco({ l, linea, quanti = 6 }: { l: Scatto[]; linea?: boolean; quanti?: number }) {
  const [su, setSu] = useState<string | null>(null), [tutti, setTutti] = useState(false), v = tutti ? l : l.slice(0, quanti)
  return <><ul className={'cartoline' + (linea ? ' in-linea' : '')}>{v.map(s => <Cartolina key={s.id} s={s} su={su === s.id} apri={() => setSu(su === s.id ? null : s.id)} />)}</ul>{l.length > quanti && <button className="testo" onClick={() => setTutti(!tutti)}>{tutti ? tr('Show only the latest') : tr('Show all {0}', l.length)}</button>}</>
}
/** Aprire un file o incollare un codice: finisce nell'elenco, non sopra la partita in corso. */
function Porta({ dopo }: { dopo?: (s: Scatto) => void }) {
  const file = useRef<HTMLInputElement>(null), [cod, setCod] = useState(''), [msg, setMsg] = useState<{ t: string; s?: Scatto; male?: boolean } | null>(null), [sopra, setSopra] = useState(false), esito = useRef<HTMLDivElement>(null)
  useEffect(() => { if (msg) esito.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [msg])
  const leggi = async (testo: string) => {
    try {
      const st = useStato.getState(), { scatti, immagini } = spacchetta(testo), r = accogli(scatti); if (!r.ok) throw Error(PIENO)
      const im = await rimettiMie(immagini), primo = r.nuovi[0] ?? useSalva.getState().lista.find(x => x.id === scatti[0].id); setCod(''); suona.apri()
      setMsg({ t: (r.nuovi.length ? (r.nuovi.length === 1 ? tr('Added one save.') : tr('Added {0} saves.', r.nuovi.length)) : tr('These saves were already here.')) + (r.nuovi.length && r.gia ? tr(' The other {0} were already here.', r.gia) : '') + (im ? ` ${im === 1 ? tr('Restored one of your images') : tr('Restored {0} of your images', im)}.` : '') + (primo && coperto(primo, st.m, st.iniziato) ? tr(' The most recent goes beyond where you are: if you load it, you’ll discover new places.') : ''), s: primo })
    } catch (e) { suona.no(); setMsg({ t: (e as Error).message, male: true }) }
  }
  const prendi = async (f?: File | null) => { if (!f) return; if (f.size > 60e6) { setMsg({ t: tr('This file is too large to be a notebook save.'), male: true }); return }
    if (/\.(sav|dsv|sa[0-9])$/i.test(f.name)) { try { const st = useStato.getState(), s = await daSav(f); suona.apri(); setMsg({ t: tr('Read the Pokémon White game: {0} Pokémon in the party, {1} in the Pokédex.', s.dati.squadra.length, Object.keys(s.dati.presi).length) + (coperto(s, st.m, st.iniziato) ? tr(' It goes beyond where you are in the notebook: if you load it, you’ll discover new places.') : ''), s }) } catch (e) { suona.no(); setMsg({ t: (e as Error).message, male: true }) } return }
    await leggi(await f.text()) }
  return <div className={'porta' + (sopra ? ' sopra' : '')} onDragOver={e => { e.preventDefault(); setSopra(true) }} onDragLeave={() => setSopra(false)} onDrop={e => { e.preventDefault(); setSopra(false); void prendi(e.dataTransfer.files[0]) }}>
    <input ref={file} id="f-salva" type="file" accept=".json,.sav,.dsv,application/json,text/plain" hidden onChange={e => { void prendi(e.target.files?.[0]); e.target.value = '' }} /><div className="scelte"><button className={dopo ? 'primario' : ''} onClick={() => file.current?.click()}>{tr('Open a file')}</button></div>
    <details><summary>{tr('I have a code')}</summary><textarea id="o-cod" aria-label={tr('Save code')} rows={3} placeholder={tr('Paste the code here')} value={cod} onChange={e => setCod(e.target.value)} /><div className="scelte"><button disabled={!cod.trim()} onClick={() => void leggi(cod)}>{tr('Read the code')}</button></div></details>
    {msg && <div ref={esito} className={'esito' + (msg.male ? ' male' : '')} role={msg.male ? 'alert' : 'status'}><p>{msg.t}</p>{msg.s && <button className="primario" onClick={() => { setMsg(null); (dopo ?? riparti)(msg.s!) }}>{tr('Load it now')}</button>}</div>}</div>
}
/** Dalla copertina: riprendere una partita su un taccuino ancora vuoto. */
export function Riprendi({ indietro }: { indietro: () => void }) {
  const l = useSalva(x => x.lista)
  return <div className="domanda"><h2>{tr('Resume the journey')}</h2>{l.length ? <Elenco l={l} quanti={4} /> : <p>{tr('There are no saves on this device. If you’ve downloaded one, open it here.')}</p>}<Porta dopo={riparti} /><button className="testo indietro" onClick={indietro}>{tr('Cover')}</button></div>
}
export function Salvataggi() {
  const l = useSalva(x => x.lista), mia = useStato(s => s.partita), m = useStato(s => s.m), [nome, setNome] = useState(''), [cod, setCod] = useState(''), [via, setVia] = useState(false), [attesa, setAttesa] = useState(false)
  const mano = l.filter(s => s.genere === 'mano'), tappe = l.filter(s => s.genere === 'tappa' && s.dati.partita === mia), altre = l.filter(s => s.genere === 'tappa' && s.dati.partita !== mia), prima = l.filter(s => s.genere === 'prima')
  return <section className="sez"><Titolo>{tr('Saves')}</Titolo>
    <form className="salva-ora" onSubmit={e => { e.preventDefault(); if (salvaOra(nome)) setNome('') }}><input id="n-salva" aria-label={tr('Name of the save')} value={nome} maxLength={40} autoComplete="off" placeholder={tr('A name, if you like ({0})', FERMATE[m].nome)} onChange={e => setNome(e.target.value)} /><button className="primario grande">{tr('Save now')}</button></form>
    <p className="nota">{tr('The current game is always kept by itself anyway. A save is a point to go back to. It covers the notebook: you save the DS game inside the game itself.')}</p>
    {mano.length > 0 && <><h2>{tr('Made by you')}</h2><Elenco l={mano} /></>}
    <h2>{tr('Automatic')}</h2>{tappe.length ? <Elenco l={tappe} linea /> : <p>{tr('Every time you reach a stop or win a Badge, the notebook saves by itself.')}</p>}
    {altre.length > 0 && <><h2>{tr('Other games')}</h2><Elenco l={altre} quanti={3} /></>}
    {prima.length > 0 && <><h2>{tr('Safety copies')}</h2><p>{tr('Made a moment before loading, correcting the stop or starting over.')}</p><Elenco l={prima} quanti={3} /></>}
    <h2>{tr('On another device')}</h2><p>{tr('Saves live in this browser. To take them elsewhere, or keep a copy, download a file and open it over there. The full file also includes the images you added. Here you can also open Pokémon White’s ')}<b>{tr('.sav')}</b>{tr(' file.')}</p>
    <div className="scelte"><button className="primario" disabled={attesa} onClick={async () => { setAttesa(true); const tutti = l.length ? l : [scatta('mano')].filter(x => x !== null); if (tutti.length) scarica(impacchetta(tutti, await tutteMie()), nomeFile([])); else avvisa(PIENO); setAttesa(false) }}>{tr('Download everything')}</button><button onClick={async () => { const c = inCodice(datiOra()); try { await navigator.clipboard.writeText(c); setCod(''); avvisa(tr('Code copied.')) } catch { setCod(c) } }}>{tr('Copy as code')}</button></div>
    {cod && <><p>{tr('I can’t copy it by myself: select it here.')}</p><textarea aria-label={tr('Your code')} rows={3} readOnly value={cod} onFocus={e => e.target.select()} /></>}
    <Porta />
    {l.length > 0 && (via ? <div className="conferma"><p>{tr('I’ll delete all ')}{l.length}{tr(' saves from this browser. The current game stays. This can’t be undone.')}</p><div className="scelte"><button className="pericolo" onClick={() => { svuota(); setVia(false); avvisa(tr('Saves deleted.')) }}>{tr('Delete all')}</button><button onClick={() => setVia(false)}>{tr('Keep them')}</button></div></div> : <button className="testo" onClick={() => setVia(true)}>{tr('Delete all saves')}</button>)}</section>
}
