import { date, money, time, tr } from '../i18n'
import { useEffect, useState } from 'react'
import { luogo } from '../data/luoghi'
import { cura, OGGETTI, quanti } from '../lib/borsa'
import { puo } from '../lib/auto'
import { ballPer, colpiMigliori, vive } from '../lib/consigli'
import { FERMATE } from '../data/fermate'
import { abitanti, MOSSE, TIPI, specie, visibile } from '../lib/dati'
import { abbina, baseDi, cerca3ds, collega, fondi, inDoppio, lega, NIENTE_LENTO, novita, SERVIZIO, stessa, useAbbinato, useDiretta, useLegame, useLento, vicini, type Diretta, type InCampo, type Lotta, type Vicino } from '../lib/diretta'
import { apriSav, leggiPartita, NOMI_STATO, type Creatura, type Partita5 } from '../lib/gen5'
import { efficacia } from '../lib/lotta'
import { quanteMedaglie } from '../lib/mappe'
import { daFile, ricorda, tieni, useCartuccia } from '../lib/cartuccia'
import { istante, osserva, type Fatto } from '../lib/diario'
import { Compagni, Medagliere, Pagine } from './Compagni'
import { accogli, nuovoId, scatta, useSalva, type Scatto } from '../lib/salvataggi'
import { cieloDi, datiOra, regola, useStato, useTempo, useVista } from '../lib/stato'
import { NOMI_MOMENTO, STAGIONI } from '../lib/tempo'
import { suona } from '../lib/suoni'
import { ilMondo } from '../ui/Scena'
import { ChiediAralia } from '../ui/Chiedi'
import { chiudi, dimenticaTutto, lascia, segui as segueLaPartita, useRegia } from '../ui/regista'
import { Ritratto, Tipo, Titolo } from '../ui/base'
import { Palla } from '../ui/palla'
import { arriva } from './Viaggio'

const avvisa = (testo: string) => useVista.getState().vai({ avviso: { testo } })
/** Riporta nel taccuino ciò che è successo sul 3DS. */
function sincronizza(p: Partita5, mappa: number) {
  const s = useStato.getState(), { m, ...resto } = novita(s, p, mappa), nuovi = resto.presi ? p.presi.filter(i => !s.presi[i]) : []
  if (Object.keys(resto).length) s.set(resto)
  if (nuovi.length === 1 && !puo('annunci')) avvisa(tr('{0} is in the Pokédex.', specie(nuovi[0]).n)) // altrimenti ci pensano gli annunci
  if (m !== undefined) { if (puo('annunci')) chiudi(); arriva(m, puo('annunci')) } // con salvataggio automatico
}
const viveQui = (id: number, loc: string | null) => { const s = useStato.getState(); return vive(id, loc, cieloDi(s, useVista.getState().ora).stagione, s.m) }
/** Fa festa, con discrezione, quando succede qualcosa di grande. */
function festeggia(l: Fatto[]) {
  const f = l.find(x => x.k === 'cromatico') ?? l.find(x => x.k === 'evolve'); if (!f?.id || useVista.getState().cinema || puo('annunci')) return
  suona.fermata(); useVista.getState().vai({ avviso: { testo: f.k === 'cromatico' ? tr('A shiny {0}! One in eight thousand.', specie(f.id).n) : tr('{0} evolved into {1}!', specie(f.da!).n, specie(f.id).n), azione: { nome: tr('Look at it'), fai: () => useVista.getState().vai({ vivo: { modo: 'vero', id: f.id! } }) } } })
}
/** Il filo che tiene insieme 3DS e taccuino: vive finché l'app è aperta. */
export function Filo() {
  useEffect(() => {
    void collega(); let messo = 0, ultimo = '', chi = ''
    const f = (d: Diretta) => {
      const s = useStato.getState(), { legame, segui } = useLegame.getState(); if (d.stato !== 'gioco' || !d.partita || !s.iniziato || !segui || !stessa(legame, d.partita, s.partita)) { lascia(); return regola(null, null) }
      if (chi !== s.partita + d.partita.tid) { if (chi) dimenticaTutto(); chi = s.partita + d.partita.tid }
      regola(d.scarto, d.luogo)
      sincronizza(d.partita, d.mappa); festeggia(osserva(istante(d, viveQui))); segueLaPartita(d)
      const l = useLento.getState(), p = d.partita, firma = [p.squadra.map(c => c.pid + ':' + c.exp + ':' + c.st[0]).join(), p.medaglie, p.soldi, p.eventi.length, l.box?.dentro.length, l.pensione?.uovo].join('|'), t = Date.now(); if (firma !== ultimo && t - messo > 4000) { tieni(p, l); messo = t; ultimo = firma }
    }
    f(useDiretta.getState()); const via = [useStato.subscribe((a, b) => { if (a.partita !== b.partita) f(useDiretta.getState()) }), useDiretta.subscribe(f), useLegame.subscribe(() => f(useDiretta.getState())), useLento.subscribe(() => { messo = 0; ultimo = ''; f(useDiretta.getState()) })]; return () => via.forEach(x => x())
  }, [])
  return null
}
/** Il luogo del 3DS, se questo taccuino lo segue. */
export const useLuogoVivo = () => { const l = useDiretta(d => (d.stato === 'gioco' && d.partita ? d.luogo : null)), io = useSeguo(), m = useStato(s => s.m); return io && l && luogo(l).m <= m ? l : null }
export const useSeguo = () => { const p = useDiretta(d => d.partita), { legame, segui } = useLegame(), mia = useStato(s => s.partita); return !!p && segui && stessa(legame, p, mia) }
export function comincia(p: Partita5, mappa: number) {
  const s = useStato.getState(), nuovo = !s.iniziato; if (!nuovo) scatta('prima', tr('Before following the 3DS'))
  if (nuovo) { s.set(fondi(datiOra(), p, mappa)); scatta('tappa') } lega(p, useStato.getState().partita); suona.fermata()
  if (nuovo) { useVista.getState().vai({ sez: 'diretta' }); setTimeout(() => ilMondo()?.vai(FERMATE[useStato.getState().m].luogo, { dist: 46, dur: 3.4 }), 60) } else avvisa(tr('From now on the notebook follows the 3DS.'))
}

const colorePs = (ps: number, max: number) => (ps * 2 > max ? '#2f9e58' : ps * 5 > max ? '#d99412' : '#d8392a')
export const Vita = ({ c }: { c: { ps: number; psMax: number } }) => <span className="vita" role="img" aria-label={tr('{0} HP out of {1}', c.ps, c.psMax)}><i style={{ width: (c.psMax ? Math.max(c.ps ? 3 : 0, (c.ps / c.psMax) * 100) : 0) + '%', background: colorePs(c.ps, c.psMax) }} /></span>

function Contro({ n, squadra }: { n: InCampo; squadra: Creatura[] }) {
  const d = specie(n.id), teme = TIPI.map((_, t) => ({ t, x: efficacia(t, d.t) })).filter(x => x.x > 1).sort((a, b) => b.x - a.x), idee = colpiMigliori(n, squadra)
  return <div className="contro"><button className="sfidante" onClick={() => useVista.getState().vai({ sez: 'pokedex', pkmn: n.id })} aria-label={tr('Open {0}’s page', d.n)}><Ritratto id={n.id} modo="vivo" /></button>
    <div className="dati"><h2>{d.n} <small>{tr('Lv. ')}{n.liv}</small></h2><Vita c={n} /><div className="tipi">{d.t.map(t => <Tipo key={t} t={t} />)}</div></div>
    {n.ps > 0 && <><div className="teme"><h3>{tr('Fears')}</h3><div className="tipi">{teme.map(x => <Tipo key={x.t} t={x.t} x={x.x > 2 ? '×4' : undefined} />)}</div></div>
      {idee.length > 0 && <div className="mosse"><h3>{tr('Your best hits')}</h3><ul>{idee.map((x, i) => <li key={i}><Ritratto id={x.c.id} modo="vivo" /><div><b>{MOSSE[x.mossa][0]}</b><small>{x.c.nome || specie(x.c.id).n}</small></div><span>{x.colpi === 1 ? tr('one hit is enough') : tr('{0} hits', x.colpi)}</span></li>)}</ul></div>}</>}</div>
}
/** Fuori dall'edizione inglese il gioco non dice se la lotta è in doppio: finché non c'è la prova, lo può dire chi gioca. */
const InDoppio = ({ l }: { l: Lotta }) => (l.forse || l.incerta ? <div className="scelte strette"><button className="testo" onClick={() => { suona.tic(); inDoppio(!l.doppia) }}>{l.doppia ? tr('It’s not a double battle') : tr('Is it a double battle? Show the other one too')}</button></div> : null)
/** Se chi hai davanti vive proprio qui, quale Ball tirare. */
function QualeBall({ n, p, loc }: { n: InCampo; p: Partita5; loc: string | null }) {
  const { stagione, momento } = useTempo(), m = useStato(s => s.m); if (!loc || !n.ps || !vive(n.id, loc, stagione, m)) return null
  const { preso, v, velox } = ballPer(n, p, loc, momento)
  return <div className={'lancio' + (preso ? '' : ' nuovo')}><h3>{preso ? tr('If it’s wild, you already have it') : tr('If it’s wild, you don’t have it yet!')}</h3>{v.length ? <ul>{v.map((x, i) => <li key={x.id} className={i ? '' : 'primo'}><Palla id={x.id} gira={!i && !preso} /><b>{OGGETTI[x.id]}</b><em>{x.p >= 0.995 ? 100 : (x.p * 100).toFixed(x.p < 0.1 ? 1 : 0)}%</em><small>{x.n === 1 ? tr('last one') : tr('you have ') + x.n}</small></li>)}</ul> : <p>{tr('You have no Balls in your bag.')}</p>}{velox && <p className="nota">{tr('On the first turn the Quick Ball: ')}{Math.round(velox.p * 100)}%.</p>}{v.length > 0 && v[0].p < 0.5 && n.ps * 2 > n.psMax && <p className="nota">{tr('Weaken it, or put it to sleep: it goes up a lot.')}</p>}</div>
}
/** Quello che resta da fare nel posto in cui sei. */
function QuiIntorno({ loc, p }: { loc: string; p: Partita5 }) {
  const { stagione } = useTempo(), m = useStato(s => s.m), fatti = useStato(s => s.fatti), vai = useVista(v => v.vai), l = luogo(loc); if (l.m > m) return null
  const tutti = abitanti(loc, m, stagione).filter(x => visibile(x.id, m)), manca = tutti.filter(x => !p.presi.includes(x.id)), tot = tutti.reduce((a, x) => a + x.peso, 0), note = l.p.map((x, i) => ({ x, k: loc + ':' + i })).filter(({ x, k }) => x[0] <= m && (x[1] === 'oggetto' || x[1] === 'leggenda' || x[1] === 'segreto') && !fatti[k])
  if (!tutti.length && !note.length) return null
  return <div className="qui-intorno"><h2>{tr('Around here')}</h2>{tutti.length > 0 && (manca.length ? <><p>{tr('You’re ')}{manca.length === 1 ? tr('still missing one') : tr('still missing {0}', manca.length)}{tr(' of the ')}{tutti.length}{tr(' Pokémon that live here in ')}{STAGIONI[stagione].toLowerCase()}.</p><ul className="mancano">{manca.slice(0, 8).map(x => <li key={x.id}><button onClick={() => vai({ sez: 'pokedex', pkmn: x.id })}><Ritratto id={x.id} modo="vivo" /><b>{specie(x.id).n}</b><small>{x.peso / tot > 0.15 ? tr('common') : x.peso / tot > 0.05 ? tr('uncommon') : tr('rare')}</small></button></li>)}</ul></> : <p>{tr('You’ve already caught all the Pokémon that live here in ')}{STAGIONI[stagione].toLowerCase()}{tr('. Great work!')}</p>)}
    {note.length > 0 && <ul className="puntini">{note.map(({ x, k }) => <li key={k}>{x[2]}</li>)}</ul>}<div className="scelte strette"><button className="testo" onClick={() => vai({ sez: 'luoghi', luogo: loc })}>{tr('All about ')}{l.n}</button></div></div>
}
function Orario() {
  const dal3ds = useVista(v => v.dal3ds), dove = useVista(v => v.dove), { ora, stagione, momento } = useTempo(); if (!dal3ds) return null
  return <p className="orario"><b>{time(ora)}</b> <span>{STAGIONI[stagione]}, {NOMI_MOMENTO[momento].toLowerCase()}{dove === 'desert-resort' || dove === 'route-4' ? tr(', sandstorm') : ''}</span></p>
}
/** Che cosa conviene fare per questo compagno: cura, PP, strumento. */
function Consiglio({ c, p }: { c: Creatura; p: Partita5 }) {
  const x = cura(p.borsa, c), secca = c.mosse.map((q, i) => ({ q, pp: c.pp[i] })).filter(y => y.pp <= 3)
  const v = [x && (x.che === 'ps' ? tr('{0}: back to {1} HP', OGGETTI[x.id], x.ps) : x.che === 'rianima' ? tr('{0}: back on its feet', OGGETTI[x.id]) : tr('{0} to cure it', OGGETTI[x.id])), ...(c.ps ? secca.map(y => (y.pp ? `${MOSSE[y.q][0]}: ${y.pp === 1 ? tr('1 PP left') : tr('{0} PP left', y.pp)}` : tr('{0}: out of PP', MOSSE[y.q][0]))) : [])].filter(Boolean)
  return v.length ? <ul className="aiuti">{v.map(t => <li key={t as string}>{t}</li>)}</ul> : null
}
function InDiretta({ d, p, schede }: { d: Diretta; p: Partita5; schede: React.ReactNode }) {
  const consigli = useRegia(r => r.consigli && r.svelato), seguo = useSeguo(), { legame } = useLegame(), s = useStato(), med = quanteMedaglie(p.medaglie), perso = d.stato === 'perso', altra = legame && legame.partita === s.partita && !stessa(legame, p, s.partita), l = d.luogo ? luogo(d.luogo) : null
  const tel = d.indirizzi.find(x => /\/\/(192\.168|10|172)\./.test(x)) ?? d.indirizzi[0]
  return <section className="sez dal3ds"><header className="testata"><p className={'segnale' + (perso ? ' perso' : '')}>{perso ? tr('Connection lost') : tr('Live')}</p><h1>{l?.n ?? tr('Traveling')}</h1><p className="voce">{p.nome}, {p.ore} {p.ore === 1 ? tr('hour') : tr('hours')}{tr(' and ')}{p.minuti}{tr(' minutes played, ')}{money(p.soldi)}, {med === 0 ? tr('no Badges') : med === 1 ? tr('one Badge') : tr('{0} Badges', med)}.</p>{!perso && <Orario />}</header>{seguo && schede}
    {!perso && seguo && <div className="scelte"><button className="primario" onClick={() => { suona.apri(); useVista.getState().vai({ vivo: { modo: 'diretta' } }) }}>{d.lotta ? tr('Watch the battle live') : tr('Step into the scene')}</button></div>}
    {perso && <p>{tr('The 3DS hasn’t answered for a while: it’s closed, out of Wi-Fi range, or you left the game. I’ll pick up as soon as it’s back.')}</p>}
    {!seguo && <div className="invito"><p>{altra ? tr('This notebook already follows {0}’s game. If you switch to this one, the two get mixed up: better to start a new notebook.', legame.nome) : tr('If the notebook follows this game, your team, Pokédex and stops update by themselves. I’ll save a copy first.')}</p><div className="scelte"><button className={altra ? '' : 'primario grande'} onClick={() => comincia(p, d.mappa)}>{altra ? tr('Follow this one anyway') : tr('Follow this game')}</button></div></div>}
    {d.lotta && !consigli && <ChiediAralia fai={() => useRegia.setState({ consigli: true, svelato: true })} testo={tr('You’re in a battle: ask Juniper')} />}{consigli && d.lotta && d.lotta.suo.map((n, i) => <Contro key={n.id + ':' + i} n={n} squadra={p.squadra} />)}{consigli && d.lotta && <InDoppio l={d.lotta} />}{consigli && d.lotta?.solo && d.lotta.suo[0] && <QualeBall n={d.lotta.suo[0]} p={p} loc={d.luogo} />}
    <h2>{tr('With you now')}</h2><ul className="equipaggio">{p.squadra.map((c, i) => c.uovo ? <li key={i} className="uovo"><i aria-hidden /><div><b>{tr('An egg')}</b></div></li> : <li key={i} className={c.ps ? '' : 'ko'}><button onClick={() => { suona.apri(); useVista.getState().vai({ carta: { c, dove: null } }) }}><Ritratto id={c.id} modo="vivo" cromatico={c.cromatico} /><div><b>{c.nome || specie(c.id).n}{c.cromatico && <em>{tr('shiny')}</em>}</b><small>{tr('Lv. ')}{c.liv}{c.ps === 0 ? tr(', fainted') : c.stato ? ', ' + (NOMI_STATO[c.stato] ?? c.stato) : ''}{c.tiene && OGGETTI[c.tiene] ? tr(', holding {0}', OGGETTI[c.tiene]) : ''}</small><Vita c={c} /><Consiglio c={c} p={p} /></div><span className="ps">{c.ps}<small>/{c.psMax}</small></span></button></li>)}</ul>
    {!d.lotta && d.luogo && seguo && <QuiIntorno loc={d.luogo} p={p} />}
    {seguo && p.borsa.length > 0 && <div className="scelte"><button onClick={() => useVista.getState().vai({ sez: 'strumenti' })}>{tr('Open the bag')}</button>{quanti(p.borsa, 421) > 0 && <button onClick={() => useVista.getState().vai({ sez: 'viaggio' })}>{tr('Where to go now')}</button>}</div>}
    {seguo && <p className="nota">{tr('The notebook follows this game and saves by itself at every stop. ')}<button className="testo" onClick={() => { useLegame.setState({ segui: false }); suona.tic() }}>{tr('Stop following it')}</button></p>}
    {tel && <p className="nota">{tr('To keep it next to your 3DS, open this on your phone, on the same network: ')}<b className="indirizzo">{tel}</b></p>}{SERVIZIO && !tel && <p className="nota">{tr('To keep it next to your 3DS, open this site on your phone too. ')}<button className="testo" onClick={() => { suona.tic(); abbina(null) }}>{tr('Not your 3DS?')}</button></p>}</section>
}
/** Legge un .sav e lo mette tra i salvataggi, senza toccare il taccuino aperto. */
export async function daSav(f: File): Promise<Scatto> {
  const grezzo = apriSav(new Uint8Array(await f.arrayBuffer())), p = leggiPartita(grezzo), dati = fondi(baseDi(datiOra(), p), p), ora = new Date(), s: Scatto = { id: nuovoId(), genere: 'mano', quando: ora.getTime(), nome: tr('From your game'), cielo: cieloDi(dati, ora), dati }, r = accogli([s])
  tieni(p, daFile(grezzo)); if (!r.ok) throw Error(tr('The browser has no room for another save.')); return useSalva.getState().lista.find(x => x.id === s.id) ?? s
}
const PAGINE = [['adesso', tr('Now')], ['compagni', tr('Partners')], ['medaglie', tr('Badge case')], ['diario', tr('Diary')]] as const
export function Dal3ds() {
  const d = useDiretta(), l = useLento(), ferma = useCartuccia(s => s.c), viva = !!d.partita && (d.stato === 'gioco' || d.stato === 'perso'), [pag, setPag] = useState<(typeof PAGINE)[number][0]>('adesso')
  // finché il gioco è aperto si guarda quello che arriva adesso; altrimenti l'ultima cosa che si è saputa
  const k = viva && !(ferma && ferma.tid === d.partita!.tid && ferma.nome === d.partita!.nome) ? ricorda(d.partita!, l ?? NIENTE_LENTO) : ferma
  const schede = k && <div className="schede" role="tablist">{PAGINE.map(([x, n]) => <button key={x} role="tab" aria-selected={pag === x} onClick={() => { suona.tic(); setPag(x) }}>{n}</button>)}</div>
  if (k && pag !== 'adesso') return <section className="sez dal3ds"><header className="testata"><h1>{pag === 'compagni' ? tr('Partners') : pag === 'medaglie' ? tr('Badge case') : tr('Diary')}</h1>{!viva && <p className="nota">{tr('Trainer ')}{k.nome}{tr(', last seen on ')}{date(new Date(k.quando), { day: 'numeric', month: 'long' })}.</p>}</header>{schede}{pag === 'compagni' ? <Compagni k={k} key={k.tid} /> : pag === 'medaglie' ? <Medagliere k={k} /> : <Pagine k={k} />}</section>
  if (viva) return <InDiretta d={d} p={d.partita!} schede={schede} />
  return <Attesa d={d} schede={schede} />
}
/** Sul sito vero: riconoscere il proprio 3DS tra quelli collegati. */
function Trova() {
  const [l, setL] = useState<Vicino[] | null>(null), [lontano, setLontano] = useState(false), [nome, setNome] = useState(''), [id, setId] = useState(''), [esito, setEsito] = useState(''), scelgo = (x: Vicino) => { suona.fermata(); abbina(x.chiave) }
  useEffect(() => { const via = new AbortController(); let t: ReturnType<typeof setTimeout>; const giro = async () => { if (!document.hidden) try { setL(await vicini(via.signal)) } catch { if (!via.signal.aborted) setL(null) } if (!via.signal.aborted) t = setTimeout(giro, 4000) }; void giro(); return () => { via.abort(); clearTimeout(t) } }, [])
  const cerca = async (e: React.FormEvent) => { e.preventDefault(); setEsito(tr('Searching…')); try { const x = await cerca3ds(nome, id); if (x[0]) scelgo(x[0]); else setEsito(tr('No connected 3DS with this name and number. Check that the game is open.')) } catch (x) { setEsito((x as Error).message) } }
  return <>
    {l?.length ? <ul className="trovati">{l.map(x => <li key={x.chiave}><Palla id={4} /><div><b>{x.nome ? tr('{0}’s game', x.nome) : tr('A 3DS running Pokémon')}</b><small>{x.nome ? tr('{0} {1} and {2} minutes played', x.ore, x.ore === 1 ? tr('hour') : tr('hours'), x.minuti) : tr('The game isn’t open yet')}</small></div><button className="primario" onClick={() => scelgo(x)}>{tr('It’s mine')}</button></li>)}</ul>
      : <div className="attesa"><i aria-hidden /><div role="status"><b>{l ? tr('Looking for your 3DS') : tr('Waking up the live feed')}</b><p>{l ? tr('Start Pokémon White on the 3DS, on the same Wi-Fi network as this device. It takes up to a minute.') : tr('If you haven’t used it for a while it falls asleep: it can take a minute.')}</p></div></div>}
    {lontano ? <form className="lontano" onSubmit={cerca}><p>{tr('Open the Trainer Card in the game and copy your name and ID number.')}</p><label>{tr('Name')}<input value={nome} onChange={e => setNome(e.target.value)} maxLength={8} required autoComplete="off" /></label><label>{tr('ID number')}<input value={id} onChange={e => setId(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={5} required autoComplete="off" /></label><button className="primario">{tr('Search')}</button>{esito && <p role="status">{esito}</p>}</form>
      : <div className="scelte strette"><button className="testo" onClick={() => { suona.tic(); setLontano(true) }}>{tr('On another network? Search with your Trainer Card')}</button></div>}</>
}
function Attesa({ d, schede }: { d: Diretta; schede: React.ReactNode }) {
  const [passi, setPassi] = useState(false), sito = !!SERVIZIO && !(d.ponte && d.indirizzi.length), abbinato = useAbbinato(x => x.chiave)
  return <section className="sez dal3ds"><Titolo>{tr('From the 3DS')}</Titolo>{schede}
    {sito && !abbinato ? <Trova /> : d.ponte || (sito && abbinato) ? <div className="attesa"><i aria-hidden /><div role="status"><b>{d.stato === 'titolo' ? tr('The 3DS is online') : d.stato === 'occupato' ? tr('The bridge is already open elsewhere') : tr('Waiting for the 3DS')}</b><p>{d.stato === 'titolo' ? tr('Open your game: as soon as it loads, you’ll see it here.') : d.stato === 'occupato' ? tr('Close the other window where the notebook is running, then restart this one.') : sito ? tr('Start Pokémon White. The 3DS connects by itself, but the first time it can take a minute.') : tr('Start Pokémon White on the 3DS, on the same Wi-Fi network as this computer. It takes up to half a minute.')}</p></div></div>
      : <p className="grande-testo">{tr('Your real game can enter the notebook: where you are, who’s in your party, who you’re battling.')}</p>}
    {sito && abbinato && <div className="scelte strette"><button className="testo" onClick={() => { suona.tic(); abbina(null) }}>{tr('Look for another 3DS')}</button></div>}
    <h2>{tr('Live, no wires')}</h2><p>{sito ? tr('A small module runs alongside the game and tells this site about your adventure, over your home Wi-Fi. No computer needs to be on.') : tr('A small module runs alongside the game and tells this computer about your adventure, over your home Wi-Fi.')}{tr(' It’s still experimental.')}</p>
    {passi ? <ol className="istruzioni"><li>{tr('Make a copy of your .sav file.')}</li><li>{tr('Prepare the files for the SD card by following the guide ')}<b>{tr('mod3ds/LEGGIMI.md')}</b>{tr(', in the project.')}</li><li>{tr('In the game’s settings in TWiLight choose nds-bootstrap ')}<b>{tr('Nightly')}</b>{tr(' and ')}<b>{tr('DS mode')}</b>.</li>{sito ? <li>{tr('Start Pokémon White and come back here: when the 3DS connects, tap “It’s mine”.')}</li> : <><li>{tr('On the computer run ')}<b>{tr('npm run gioca')}</b>{tr(' and leave the window open.')}</li>{d.ponte ? <li>{tr('Start Pokémon White and come back here.')}</li> : <li>{tr('On that computer open ')}<b>{tr('http://localhost:5173')}</b>{tr(' and start Pokémon White. The live feed arrives there, not on this page: to bring your notebook over, use “Download everything” in Saves.')}</li>}</>}</ol> : <div className="scelte"><button onClick={() => setPassi(true)}>{tr('How to set it up')}</button></div>}
    <h2>{tr('Right away, with your save file')}</h2><p>{tr('Copy from the SD card the ')}<b>{tr('.sav')}</b>{tr(' file of Pokémon White. With TWiLight it’s usually in the “saves” folder, next to the game. The notebook only reads it.')}</p>
    <div className="scelte"><button className={sito ? '' : 'primario'} onClick={() => { useVista.getState().vai({ sez: 'salvataggi' }); setTimeout(() => document.querySelector('.porta')?.scrollIntoView({ block: 'center' }), 60) }}>{tr('Open a .sav file')}</button></div></section>
}
/** Striscia sulla mappa: la squadra vera, e chi hai davanti. */
export function StrisciaViva() {
  const d = useDiretta(), svelato = useRegia(r => r.svelato), vai = useVista(v => v.vai), giaLi = useVista(v => v.aperta && v.sez === 'diretta'), p = d.partita; if (d.stato !== 'gioco' || !p || giaLi) return null
  const n = svelato ? d.lotta?.suo.find(x => x.ps > 0) ?? d.lotta?.suo[0] : null
  return <button className={'striscia targa' + (n ? ' lotta' : '')} aria-label={tr('Open the live feed from the 3DS')} onClick={() => { suona.tic(); vai({ sez: 'diretta' }) }}>
    {n ? <><span className="rivale"><Ritratto id={n.id} modo="vivo" /><span><b>{specie(n.id).n}</b><small>{tr('Lv. ')}{n.liv}</small><Vita c={n} /></span></span></> : <b className="segnale">{d.luogo ? luogo(d.luogo).n : tr('Live')}</b>}
    <span className="sei">{p.squadra.filter(c => !c.uovo).map((c, i) => <span key={i} className={c.ps ? '' : 'ko'}><Ritratto id={c.id} modo="vivo" cromatico={c.cromatico} /><Vita c={c} /></span>)}</span></button>
}
