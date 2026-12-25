import { useEffect, useState } from 'react'
import { luogo } from '../data/luoghi'
import { cura, OGGETTI, palline, quanti } from '../lib/borsa'
import { FERMATE } from '../data/fermate'
import { abitanti, MOSSE, TIPI, specie, UNICI, visibile } from '../lib/dati'
import { abbina, baseDi, cerca3ds, collega, fondi, lega, NIENTE_LENTO, novita, SERVIZIO, stessa, useAbbinato, useDiretta, useLegame, useLento, vicini, type Diretta, type InCampo, type Vicino } from '../lib/diretta'
import { apriSav, leggiPartita, type Creatura, type Partita5 } from '../lib/gen5'
import { efficacia, migliore, mosseConsigliate } from '../lib/lotta'
import { quanteMedaglie } from '../lib/mappe'
import { daFile, ricorda, tieni, useCartuccia } from '../lib/cartuccia'
import { istante, osserva, type Fatto } from '../lib/diario'
import { Compagni, Medagliere, Pagine } from './Compagni'
import { accogli, nuovoId, scatta, useSalva, type Scatto } from '../lib/salvataggi'
import { cieloDi, datiOra, regola, useStato, useTempo, useVista } from '../lib/stato'
import { NOMI_MOMENTO, STAGIONI } from '../lib/tempo'
import { suona } from '../lib/suoni'
import { ilMondo } from '../ui/Scena'
import { Ritratto, Tipo, Titolo } from '../ui/base'
import { Palla } from '../ui/palla'
import { arriva } from './Viaggio'

const avvisa = (testo: string) => useVista.getState().vai({ avviso: { testo } })
/** Riporta nel taccuino ciò che è successo sul 3DS. */
function sincronizza(p: Partita5, mappa: number) {
  const s = useStato.getState(), { m, ...resto } = novita(s, p, mappa), nuovi = resto.presi ? p.presi.filter(i => !s.presi[i]) : []
  if (Object.keys(resto).length) s.set(resto)
  if (nuovi.length === 1) { suona.preso(); avvisa(`${specie(nuovi[0]).n} è nel Pokédex.`) }
  if (m !== undefined) arriva(m) // con salvataggio automatico
}
/** Se quel Pokémon vive proprio lì, può essere selvatico. */
const vive = (id: number, loc: string | null) => !!loc && (abitanti(loc, 30, cieloDi(useStato.getState(), useVista.getState().ora).stagione).some(x => x.id === id) || UNICI.some(u => u[0] === id && u[1] === loc && u[2] <= useStato.getState().m))
/** Fa festa, con discrezione, quando succede qualcosa di grande. */
function festeggia(l: Fatto[]) {
  const f = l.find(x => x.k === 'cromatico') ?? l.find(x => x.k === 'evolve'); if (!f?.id || useVista.getState().cinema) return
  suona.fermata(); useVista.getState().vai({ avviso: { testo: f.k === 'cromatico' ? `Un ${specie(f.id).n} cromatico! Uno su ottomila.` : `${specie(f.da!).n} si è evoluto in ${specie(f.id).n}!`, azione: { nome: 'Guardalo', fai: () => useVista.getState().vai({ vivo: { modo: 'vero', id: f.id! } }) } } })
}
/** Il filo che tiene insieme 3DS e taccuino: vive finché l'app è aperta. */
export function Filo() {
  useEffect(() => {
    void collega(); let prima: string | null = null, messo = 0, ultimo = ''
    const f = (d: Diretta) => {
      const s = useStato.getState(), { legame, segui } = useLegame.getState(); if (d.stato !== 'gioco' || !d.partita || !s.iniziato || !segui || !stessa(legame, d.partita, s.partita)) return regola(null, null)
      regola(d.scarto, d.luogo)
      sincronizza(d.partita, d.mappa); festeggia(osserva(istante(d, vive)))
      const l = useLento.getState(), p = d.partita, firma = [p.squadra.map(c => c.pid + ':' + c.exp + ':' + c.st[0]).join(), p.medaglie, p.soldi, p.eventi.length, l.box?.dentro.length, l.pensione?.uovo].join('|'), t = Date.now(); if (firma !== ultimo && t - messo > 4000) { tieni(p, l); messo = t; ultimo = firma }
      const v = useVista.getState(); if (d.luogo && d.luogo !== prima) { if (prima && !v.cinema && !v.vivo && !v.luogo && luogo(d.luogo).m <= useStato.getState().m) ilMondo()?.vai(d.luogo, { dist: 40, dur: 2.6 }); prima = d.luogo }
    }
    f(useDiretta.getState()); const via = [useStato.subscribe((a, b) => { if (a.partita !== b.partita) f(useDiretta.getState()) }), useDiretta.subscribe(f), useLegame.subscribe(() => f(useDiretta.getState())), useLento.subscribe(() => { messo = 0; ultimo = ''; f(useDiretta.getState()) })]; return () => via.forEach(x => x())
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
/** Fuori dall'edizione inglese il gioco non dice con certezza se la lotta è in doppio: lo dice chi gioca, così la panchina resta una sorpresa. */
function InDoppio({ forse, squadra }: { forse: InCampo[]; squadra: Creatura[] }) {
  const [si, setSi] = useState(false)
  return <>{si && forse.map(n => <Contro key={n.id} n={n} squadra={squadra} />)}<div className="scelte strette"><button className="testo" aria-pressed={si} onClick={() => { suona.tic(); setSi(!si) }}>{si ? 'Non è una lotta in doppio' : 'È una lotta in doppio? Mostra anche l’altro'}</button></div></>
}
/** Se chi hai davanti vive proprio qui, quale Ball tirare. */
function QualeBall({ n, p, loc }: { n: InCampo; p: Partita5; loc: string | null }) {
  const { stagione, momento } = useTempo(), m = useStato(s => s.m); if (!loc || !n.ps || !(abitanti(loc, 30, stagione).some(x => x.id === n.id) || UNICI.some(u => u[0] === n.id && u[1] === loc && u[2] <= m))) return null
  const preso = p.presi.includes(n.id), l = palline(p.borsa, n, { preso, buio: momento === 'notte' || luogo(loc).k === 'grotta' }), v = l.filter(x => !x.primo).slice(0, 3), velox = l.find(x => x.primo)
  return <div className={'lancio' + (preso ? '' : ' nuovo')}><h3>{preso ? 'Se è selvatico, ce l’hai già' : 'Se è selvatico, non ce l’hai ancora!'}</h3>{v.length ? <ul>{v.map((x, i) => <li key={x.id} className={i ? '' : 'primo'}><Palla id={x.id} gira={!i && !preso} /><b>{OGGETTI[x.id]}</b><em>{x.p >= 0.995 ? 100 : (x.p * 100).toFixed(x.p < 0.1 ? 1 : 0)}%</em><small>{x.n === 1 ? 'ultima' : 'ne hai ' + x.n}</small></li>)}</ul> : <p>Non hai Ball in borsa.</p>}{velox && <p className="nota">Al primo turno la Velox Ball: {Math.round(velox.p * 100)}%.</p>}{v.length > 0 && v[0].p < 0.5 && n.ps * 2 > n.psMax && <p className="nota">Indeboliscilo, o addormentalo: sale di molto.</p>}</div>
}
/** Quello che resta da fare nel posto in cui sei. */
function QuiIntorno({ loc, p }: { loc: string; p: Partita5 }) {
  const { stagione } = useTempo(), m = useStato(s => s.m), fatti = useStato(s => s.fatti), vai = useVista(v => v.vai), l = luogo(loc); if (l.m > m) return null
  const tutti = abitanti(loc, m, stagione).filter(x => visibile(x.id, m)), manca = tutti.filter(x => !p.presi.includes(x.id)), tot = tutti.reduce((a, x) => a + x.peso, 0), note = l.p.map((x, i) => ({ x, k: loc + ':' + i })).filter(({ x, k }) => x[0] <= m && (x[1] === 'oggetto' || x[1] === 'leggenda' || x[1] === 'segreto') && !fatti[k])
  if (!tutti.length && !note.length) return null
  return <div className="qui-intorno"><h2>Qui intorno</h2>{tutti.length > 0 && (manca.length ? <><p>Ti {manca.length === 1 ? 'manca ancora uno' : `mancano ancora ${manca.length}`} dei {tutti.length} Pokémon che vivono qui in {STAGIONI[stagione].toLowerCase()}.</p><ul className="mancano">{manca.slice(0, 8).map(x => <li key={x.id}><button onClick={() => vai({ sez: 'pokedex', pkmn: x.id })}><Ritratto id={x.id} modo="vivo" /><b>{specie(x.id).n}</b><small>{x.peso / tot > 0.15 ? 'comune' : x.peso / tot > 0.05 ? 'non comune' : 'raro'}</small></button></li>)}</ul></> : <p>Hai già preso tutti i Pokémon che vivono qui in {STAGIONI[stagione].toLowerCase()}. Bel lavoro!</p>)}
    {note.length > 0 && <ul className="puntini">{note.map(({ x, k }) => <li key={k}>{x[2]}</li>)}</ul>}<div className="scelte strette"><button className="testo" onClick={() => vai({ sez: 'luoghi', luogo: loc })}>Tutto su {l.n}</button></div></div>
}
function Orario() {
  const dal3ds = useVista(v => v.dal3ds), dove = useVista(v => v.dove), { ora, stagione, momento } = useTempo(); if (!dal3ds) return null
  return <p className="orario"><b>{ora.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</b> <span>{STAGIONI[stagione]}, {NOMI_MOMENTO[momento].toLowerCase()}{dove === 'desert-resort' || dove === 'route-4' ? ', tempesta di sabbia' : ''}</span></p>
}
/** Che cosa conviene fare per questo compagno: cura, PP, strumento. */
function Consiglio({ c, p }: { c: Creatura; p: Partita5 }) {
  const x = cura(p.borsa, c), secca = c.mosse.map((q, i) => ({ q, pp: c.pp[i] })).filter(y => y.pp <= 3)
  const v = [x && (x.che === 'ps' ? `${OGGETTI[x.id]}: torna a ${x.ps} PS` : x.che === 'rianima' ? `${OGGETTI[x.id]} per rianimarlo` : `${OGGETTI[x.id]} per curarlo`), ...(c.ps ? secca.map(y => (y.pp ? `${MOSSE[y.q][0]}: ${y.pp === 1 ? 'resta 1 PP' : `restano ${y.pp} PP`}` : `${MOSSE[y.q][0]}: PP finiti`)) : [])].filter(Boolean)
  return v.length ? <ul className="aiuti">{v.map(t => <li key={t as string}>{t}</li>)}</ul> : null
}
function InDiretta({ d, p, schede }: { d: Diretta; p: Partita5; schede: React.ReactNode }) {
  const seguo = useSeguo(), { legame } = useLegame(), s = useStato(), med = quanteMedaglie(p.medaglie), perso = d.stato === 'perso', altra = legame && legame.partita === s.partita && !stessa(legame, p, s.partita), l = d.luogo ? luogo(d.luogo) : null
  const tel = d.indirizzi.find(x => /\/\/(192\.168|10|172)\./.test(x)) ?? d.indirizzi[0]
  return <section className="sez dal3ds"><header className="testata"><p className={'segnale' + (perso ? ' perso' : '')}>{perso ? 'Collegamento perso' : 'In diretta'}</p><h1>{l?.n ?? 'In viaggio'}</h1><p className="voce">{p.nome}, {p.ore} {p.ore === 1 ? 'ora' : 'ore'} e {p.minuti} minuti di gioco, {p.soldi.toLocaleString('it-IT')} ₽, {med === 0 ? 'nessuna medaglia' : med === 1 ? 'una medaglia' : med + ' medaglie'}.</p>{!perso && <Orario />}</header>{seguo && schede}
    {!perso && seguo && <div className="scelte"><button className="primario" onClick={() => { suona.apri(); useVista.getState().vai({ vivo: { modo: 'diretta' } }) }}>{d.lotta ? 'Guarda la lotta dal vivo' : 'Entra nella scena'}</button></div>}
    {perso && <p>Il 3DS non risponde da un po’: è chiuso, lontano dal Wi-Fi, o hai lasciato il gioco. Riprendo appena torna.</p>}
    {!seguo && <div className="invito"><p>{altra ? `Questo taccuino segue già la partita di ${legame.nome}. Se passi a questa, le due si mescolano: meglio cominciare un taccuino nuovo.` : 'Se il taccuino segue questa partita, squadra, Pokédex e fermate si aggiornano da soli. Prima ne salvo una copia.'}</p><div className="scelte"><button className={altra ? '' : 'primario grande'} onClick={() => comincia(p, d.mappa)}>{altra ? 'Segui comunque questa' : 'Segui questa partita'}</button></div></div>}
    {d.lotta && d.lotta.suo.map((n, i) => <Contro key={n.id + ':' + i} n={n} squadra={p.squadra} />)}{d.lotta?.forse && <InDoppio forse={d.lotta.forse} squadra={p.squadra} />}{d.lotta?.solo && d.lotta.suo[0] && <QualeBall n={d.lotta.suo[0]} p={p} loc={d.luogo} />}
    <h2>Con te adesso</h2><ul className="equipaggio">{p.squadra.map((c, i) => c.uovo ? <li key={i} className="uovo"><i aria-hidden /><div><b>Un uovo</b></div></li> : <li key={i} className={c.ps ? '' : 'ko'}><button onClick={() => { suona.apri(); useVista.getState().vai({ carta: { c, dove: null } }) }}><Ritratto id={c.id} modo="vivo" cromatico={c.cromatico} /><div><b>{c.nome || specie(c.id).n}{c.cromatico && <em>cromatico</em>}</b><small>Lv. {c.liv}{c.ps === 0 ? ', esausto' : c.stato ? ', ' + c.stato : ''}{c.tiene && OGGETTI[c.tiene] ? ', tiene ' + OGGETTI[c.tiene] : ''}</small><Vita c={c} /><Consiglio c={c} p={p} /></div><span className="ps">{c.ps}<small>/{c.psMax}</small></span></button></li>)}</ul>
    {!d.lotta && d.luogo && seguo && <QuiIntorno loc={d.luogo} p={p} />}
    {seguo && p.borsa.length > 0 && <div className="scelte"><button onClick={() => useVista.getState().vai({ sez: 'strumenti' })}>Apri la borsa</button>{quanti(p.borsa, 421) > 0 && <button onClick={() => useVista.getState().vai({ sez: 'viaggio' })}>Dove andare adesso</button>}</div>}
    {seguo && <p className="nota">Il taccuino segue questa partita e salva da solo a ogni fermata. <button className="testo" onClick={() => { useLegame.setState({ segui: false }); suona.tic() }}>Smetti di seguirla</button></p>}
    {tel && <p className="nota">Per tenerlo accanto al 3DS, apri dal telefono, sulla stessa rete: <b className="indirizzo">{tel}</b></p>}{SERVIZIO && !tel && <p className="nota">Per tenerlo accanto al 3DS, apri questo sito anche dal telefono. <button className="testo" onClick={() => { suona.tic(); abbina(null) }}>Non è il tuo 3DS?</button></p>}</section>
}
/** Legge un .sav e lo mette tra i salvataggi, senza toccare il taccuino aperto. */
export async function daSav(f: File): Promise<Scatto> {
  const grezzo = apriSav(new Uint8Array(await f.arrayBuffer())), p = leggiPartita(grezzo), dati = fondi(baseDi(datiOra(), p), p), ora = new Date(), s: Scatto = { id: nuovoId(), genere: 'mano', quando: ora.getTime(), nome: 'Dalla cartuccia', cielo: cieloDi(dati, ora), dati }, r = accogli([s])
  tieni(p, daFile(grezzo)); if (!r.ok) throw Error('Il browser non lascia spazio per un altro salvataggio.'); return useSalva.getState().lista.find(x => x.id === s.id) ?? s
}
const PAGINE = [['adesso', 'Adesso'], ['compagni', 'Compagni'], ['medaglie', 'Medagliere'], ['diario', 'Diario']] as const
export function Dal3ds() {
  const d = useDiretta(), l = useLento(), ferma = useCartuccia(s => s.c), viva = !!d.partita && (d.stato === 'gioco' || d.stato === 'perso'), [pag, setPag] = useState<(typeof PAGINE)[number][0]>('adesso')
  // finché il gioco è aperto si guarda quello che arriva adesso; altrimenti l'ultima cosa che si è saputa
  const k = viva && !(ferma && ferma.tid === d.partita!.tid && ferma.nome === d.partita!.nome) ? ricorda(d.partita!, l ?? NIENTE_LENTO) : ferma
  const schede = k && <div className="schede" role="tablist">{PAGINE.map(([x, n]) => <button key={x} role="tab" aria-selected={pag === x} onClick={() => { suona.tic(); setPag(x) }}>{n}</button>)}</div>
  if (k && pag !== 'adesso') return <section className="sez dal3ds"><header className="testata"><h1>{pag === 'compagni' ? 'Compagni' : pag === 'medaglie' ? 'Medagliere' : 'Diario'}</h1>{!viva && <p className="nota">La partita di {k.nome}, vista l’ultima volta il {new Date(k.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}.</p>}</header>{schede}{pag === 'compagni' ? <Compagni k={k} key={k.tid} /> : pag === 'medaglie' ? <Medagliere k={k} /> : <Pagine k={k} />}</section>
  if (viva) return <InDiretta d={d} p={d.partita!} schede={schede} />
  return <Attesa d={d} schede={schede} />
}
/** Sul sito vero: riconoscere il proprio 3DS tra quelli collegati. */
function Trova() {
  const [l, setL] = useState<Vicino[] | null>(null), [lontano, setLontano] = useState(false), [nome, setNome] = useState(''), [id, setId] = useState(''), [esito, setEsito] = useState(''), scelgo = (x: Vicino) => { suona.fermata(); abbina(x.chiave) }
  useEffect(() => { const via = new AbortController(); let t: ReturnType<typeof setTimeout>; const giro = async () => { if (!document.hidden) try { setL(await vicini(via.signal)) } catch { if (!via.signal.aborted) setL(null) } if (!via.signal.aborted) t = setTimeout(giro, 4000) }; void giro(); return () => { via.abort(); clearTimeout(t) } }, [])
  const cerca = async (e: React.FormEvent) => { e.preventDefault(); setEsito('Cerco…'); try { const x = await cerca3ds(nome, id); if (x[0]) scelgo(x[0]); else setEsito('Nessun 3DS collegato con questo nome e questo numero. Controlla che la partita sia aperta.') } catch (x) { setEsito((x as Error).message) } }
  return <>
    {l?.length ? <ul className="trovati">{l.map(x => <li key={x.chiave}><Palla id={4} /><div><b>{x.nome ? `La partita di ${x.nome}` : 'Un 3DS con Pokémon acceso'}</b><small>{x.nome ? `${x.ore} ${x.ore === 1 ? 'ora' : 'ore'} e ${x.minuti} minuti di gioco` : 'La partita non è ancora aperta'}</small></div><button className="primario" onClick={() => scelgo(x)}>È il mio</button></li>)}</ul>
      : <div className="attesa"><i aria-hidden /><div role="status"><b>{l ? 'Cerco il tuo 3DS' : 'Sveglio la diretta'}</b><p>{l ? 'Accendi Pokémon Bianco sul 3DS, sulla stessa rete Wi-Fi di questo dispositivo. Ci mette fino a un minuto.' : 'Se non la usi da un po’ si addormenta: può volerci un minuto.'}</p></div></div>}
    {lontano ? <form className="lontano" onSubmit={cerca}><p>Apri la Scheda Allenatore nel gioco e copia nome e numero ID.</p><label>Nome<input value={nome} onChange={e => setNome(e.target.value)} maxLength={8} required autoComplete="off" /></label><label>Numero ID<input value={id} onChange={e => setId(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={5} required autoComplete="off" /></label><button className="primario">Cerca</button>{esito && <p role="status">{esito}</p>}</form>
      : <div className="scelte strette"><button className="testo" onClick={() => { suona.tic(); setLontano(true) }}>Sei su un’altra rete? Cerca con la Scheda Allenatore</button></div>}</>
}
function Attesa({ d, schede }: { d: Diretta; schede: React.ReactNode }) {
  const [passi, setPassi] = useState(false), sito = !!SERVIZIO && !(d.ponte && d.indirizzi.length), abbinato = useAbbinato(x => x.chiave)
  return <section className="sez dal3ds"><Titolo>Dal 3DS</Titolo>{schede}
    {sito && !abbinato ? <Trova /> : d.ponte || (sito && abbinato) ? <div className="attesa"><i aria-hidden /><div role="status"><b>{d.stato === 'titolo' ? 'Il 3DS è in rete' : d.stato === 'occupato' ? 'Il ponte è già aperto altrove' : 'Aspetto il 3DS'}</b><p>{d.stato === 'titolo' ? 'Apri la tua partita: appena si carica, la vedi qui.' : d.stato === 'occupato' ? 'Chiudi l’altra finestra in cui gira il taccuino, poi riavvia questa.' : sito ? 'Accendi Pokémon Bianco. Il 3DS si collega da solo, ma la prima volta può volerci un minuto.' : 'Accendi Pokémon Bianco sul 3DS, sulla stessa rete Wi-Fi di questo computer. Ci mette fino a mezzo minuto.'}</p></div></div>
      : <p className="grande-testo">La tua partita vera può entrare nel taccuino: dove sei, chi hai in squadra, contro chi stai lottando.</p>}
    {sito && abbinato && <div className="scelte strette"><button className="testo" onClick={() => { suona.tic(); abbina(null) }}>Cerca un altro 3DS</button></div>}
    <h2>In diretta, senza fili</h2><p>{sito ? 'Un piccolo modulo gira accanto al gioco e racconta la partita a questo sito, attraverso il Wi-Fi di casa. Non serve un computer acceso.' : 'Un piccolo modulo gira accanto al gioco e racconta la partita a questo computer, attraverso il Wi-Fi di casa.'} È sperimentale: sul 3DS vero non è ancora stato provato.</p>
    {passi ? <ol className="istruzioni"><li>Fai una copia del tuo file .sav.</li><li>Prepara i file per la scheda SD seguendo la guida <b>mod3ds/LEGGIMI.md</b>, nel progetto.</li><li>Nelle impostazioni del gioco in TWiLight scegli nds-bootstrap <b>Nightly</b> e <b>modalità DS</b>.</li>{sito ? <li>Accendi Pokémon Bianco e torna qui: quando il 3DS si collega, tocca «È il mio».</li> : <><li>Sul computer avvia <b>npm run gioca</b> e lascia aperta la finestra.</li>{d.ponte ? <li>Accendi Pokémon Bianco e torna qui.</li> : <li>Su quel computer apri <b>http://localhost:5173</b> e accendi Pokémon Bianco. La diretta arriva lì, non su questa pagina: per portarci la tua partita usa «Scarica tutto» in Salvataggi.</li>}</>}</ol> : <div className="scelte"><button onClick={() => setPassi(true)}>Come si prepara</button></div>}
    <h2>Subito, con il file del salvataggio</h2><p>Copia dalla scheda SD il file <b>.sav</b> di Pokémon Bianco. Con TWiLight di solito sta nella cartella «saves», accanto al gioco. Il taccuino lo legge soltanto.</p>
    <div className="scelte"><button className={sito ? '' : 'primario'} onClick={() => { useVista.getState().vai({ sez: 'salvataggi' }); setTimeout(() => document.querySelector('.porta')?.scrollIntoView({ block: 'center' }), 60) }}>Apri un file .sav</button></div></section>
}
/** Striscia sulla mappa: la squadra vera, e chi hai davanti. */
export function StrisciaViva() {
  const d = useDiretta(), vai = useVista(v => v.vai), sez = useVista(v => v.sez), p = d.partita; if (d.stato !== 'gioco' || !p || sez === 'diretta') return null
  const n = d.lotta?.suo[0]
  return <button className={'striscia targa' + (n ? ' lotta' : '')} aria-label="Apri la diretta dal 3DS" onClick={() => { suona.tic(); vai({ sez: 'diretta' }) }}>
    {n ? <><span className="rivale"><Ritratto id={n.id} modo="vivo" /><span><b>{specie(n.id).n}</b><small>Lv. {n.liv}</small><Vita c={n} /></span></span></> : <b className="segnale">{d.luogo ? luogo(d.luogo).n : 'In diretta'}</b>}
    <span className="sei">{p.squadra.filter(c => !c.uovo).map((c, i) => <span key={i} className={c.ps ? '' : 'ko'}><Ritratto id={c.id} modo="vivo" cromatico={c.cromatico} /><Vita c={c} /></span>)}</span></button>
}
