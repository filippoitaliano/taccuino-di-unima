// Quello che succede nel gioco, sullo schermo: le cose grandi al centro, le piccole di lato, e il cartello quando si arriva in un posto.
import { money, num, tr } from '../i18n'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { luogo } from '../data/luoghi'
import { useAralia } from '../lib/aralia'
import { puo } from '../lib/auto'
import { biomaDi, type Bioma } from '../lib/bioma'
import { impara, macchina, OGGETTI } from '../lib/borsa'
import { crescita, giudizio, naturaDi, prossime, talento } from '../lib/cartuccia'
import { chiamalo } from '../lib/consigli'
import { evolveIn, MOSSE, MT, specie, STAT, UNIMA, visibile } from '../lib/dati'
import { useDiretta } from '../lib/diretta'
import { togliVoce, useCoda, type Cosa, type Evento, type Voce } from '../lib/eventi'
import type { Creatura } from '../lib/gen5'
import { urlVerso } from '../lib/immagini'
import { aCheServe, nomeOggetto, tipoMacchina } from '../lib/oggetti'
import { useStato, useTempo, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { NOMI_MOMENTO, STAGIONI } from '../lib/tempo'
import { Barra, Ritratto, Tipo, TINTE } from './base'
import { Oggetto } from './oggetto'
import { Palla } from './palla'
import { useRegia } from './regista'
import { chiSbuca } from './sbuca'

const verso = (id: number) => { const s = useStato.getState(); if (s.immagini && s.audio) { const a = new Audio(urlVerso(id)); a.volume = 0.35; a.play().catch(() => {}) } }
/** Chi della squadra può usarlo subito: impara la mossa, o si evolve con quello. */
function utileA(id: number, squadra: Creatura[]): { testo: string; chi: Creatura[] } | null {
  const k = macchina(id), v = squadra.filter(c => !c.uovo); if (k) { const mossa = MT[k], chi = v.filter(c => impara(c.id, mossa) && !c.mosse.includes(mossa)); return { testo: chi.length ? tr('Can learn it') : tr('Nobody in your party can learn it, for now'), chi } }
  const nome = OGGETTI[id], chi = v.filter(c => evolveIn(c.id).some(x => x.ev?.some(p => p.some(y => typeof y === 'string' && tr(y) === nome)))); return chi.length ? { testo: tr('Evolves'), chi } : null
}

function Oggetti({ cose, soldi, fai }: { cose: Cosa[]; soldi: number; fai: (f: () => void) => void }) {
  const p = useDiretta(d => d.partita), x = cose[0], una = cose.length === 1, aiuto = una && p ? utileA(x.id, p.squadra) : null, borsa = () => useVista.getState().vai({ vivo: null, sez: 'strumenti' })
  return <>{una ? <div className="gloria"><Oggetto id={x.id} />{x.n > 1 && <b className="per">×{x.n}</b>}</div> : <ul className="mazzo">{cose.map((c, i) => <li key={c.id} style={{ '--i': i } as CSSProperties}><Oggetto id={c.id} /><b>{nomeOggetto(c.id)}</b><small>×{c.n}</small></li>)}</ul>}
    <h2>{una ? nomeOggetto(x.id) : soldi ? tr('You’ve been shopping') : tr('{0} new things', cose.length)}</h2>{una && <p>{aCheServe(x.id)}</p>}
    {aiuto && <div className="chi-puo"><span>{aiuto.testo}{aiuto.chi.length ? ':' : '.'}</span>{aiuto.chi.map(c => <span key={c.pid}><Ritratto id={c.id} modo="vivo" cromatico={c.cromatico} />{chiamalo(c)}</span>)}</div>}
    <p className="nota">{soldi ? tr('You spent ₽{0}.{1}', num(soldi), una ? tr(' You now have {0}.', x.tot) : '') : una ? (x.tot === x.n ? tr('It’s the first one you’ve found: it’s already in your bag.') : tr('You now have {0}.', x.tot)) : tr('They’re already in your bag.')}</p><div className="scelte centro"><button className="primario" onClick={() => fai(() => {})}>{tr('Good!')}</button><button onClick={() => fai(borsa)}>{tr('Open the bag')}</button></div></>
}
function Arrivato({ e, fai }: { e: Extract<Evento, { k: 'preso' | 'nato' }>; fai: (f: () => void) => void }) {
  const c = e.c, d = specie(c.id), q = giudizio(c.iv), n = naturaDi(c.natura), presi = useStato(s => UNIMA.filter(x => s.presi[x.id]).length), box = e.k === 'preso' ? e.box : null
  return <><div className="gloria grande"><Ritratto id={c.id} modo="vivo" cromatico={c.cromatico} /><Palla id={c.ball} gira /></div>
    <h2>{chiamalo(c)}{c.cromatico && <em>{tr('shiny')}</em>}</h2><div className="tipi centro">{d.t.map(t => <Tipo key={t} t={t} />)}<b>{tr('Lv. ')}{c.liv}</b></div>
    <p>{e.k === 'nato' ? tr('The egg hatched. Welcome to the world!') : c.cromatico ? tr('A color that turns up one time in eight thousand.') : tr('{0}. {1} nature, {2} talent.', talento(c), n.nome, q.voto.toLowerCase())}{box ? tr(' Your party is full: it’s waiting in {0}.', box) : ''}</p>
    {e.k === 'preso' && e.nuovo && d.u !== null && <div className="album"><Barra v={presi} max={UNIMA.length} c="#ffd34d" /><small>{tr('New in the Pokédex: ')}{presi}{tr(' out of ')}{UNIMA.length}</small></div>}
    <div className="scelte centro"><button className="primario" onClick={() => fai(() => useVista.getState().vai({ carta: { c, dove: box } }))}>{tr('Look at its card')}</button><button onClick={() => fai(() => useVista.getState().vai({ vivo: { modo: 'vero', id: c.id } }))}>{tr('See it live')}</button><button onClick={() => fai(() => {})}>{tr('Continue')}</button></div></>
}
/** La squadra è cresciuta: chi è salito, di quanto, che cosa ha imparato, e quanto manca al prossimo passo. */
function Cresciuti({ e, fai }: { e: Extract<Evento, { k: 'crescita' }>; fai: (f: () => void) => void }) {
  const uno = e.v.length === 1, carta = (c: Creatura) => fai(() => useVista.getState().vai({ carta: { c, dove: null } }))
  return <><ul className={'cresciuti' + (uno ? ' uno' : '')}>{e.v.map(({ c, da, su, mosse }, i) => { const pro = prossime(c), ev = pro.evolve
    return <li key={c.pid} style={{ '--i': i, '--suo': TINTE[specie(c.id).t[0]] } as CSSProperties}><div className="salto"><Ritratto id={c.id} modo="vivo" cromatico={c.cromatico} /></div>
      <div className="come"><h2>{chiamalo(c)}</h2><p className="scala"><span>{tr('Lv. ')}{da}</span><i aria-hidden>→</i><b className="cifra">{c.liv}</b></p>
        <dl className="aumenti">{su.map((x, k) => <div key={k} className={x > 0 ? 'su' : ''}><dt>{STAT[k]}</dt><dd>{c.st[k]}{x > 0 && <em>+{x}</em>}</dd></div>)}</dl>
        {mosse.map(m => <p key={m} className="nuova"><span>{tr('Learns')}</span> <b>{MOSSE[m]?.[0] ?? tr('a new move')}</b>{MOSSE[m] && <Tipo t={MOSSE[m][1]} />}</p>)}
        <div className="verso"><Barra v={crescita(c).fatta} max={1} c="#6fd3ff" /><small>{ev && ev.liv - c.liv <= 3 ? (ev.liv > c.liv ? tr('Evolves at level {0}: almost there!', ev.liv) : tr('It’s ready to evolve!')) : tr('Towards level {0}', Math.min(100, c.liv + 1))}</small></div></div></li> })}</ul>
    {e.premio > 0 && <p className="nota">{tr('And you won ')}{money(e.premio)}.</p>}
    <div className="scelte centro"><button className="primario" onClick={() => fai(() => {})}>{tr('Onward!')}</button>{uno && <button onClick={() => carta(e.v[0].c)}>{tr('Look at its card')}</button>}</div></>
}
const titolo = (e: Evento) => (e.k === 'crescita' ? (e.v.length > 1 ? tr('The team is growing!') : tr('Level up!')) : e.k === 'oggetti' ? (e.soldi ? tr('You bought') : tr('You got')) : e.k === 'nato' ? tr('It’s born!') : e.k === 'evolve' ? tr('It evolved') : e.k === 'preso' ? (e.c.cromatico ? tr('A shiny!') : e.nuovo ? tr('Caught! It’s new') : tr('Caught!')) : '')
const tinta = (e: Evento) => (e.k === 'crescita' ? TINTE[specie(e.v[0].c.id).t[0]] : e.k === 'oggetti' ? (tipoMacchina(e.cose[0].id) !== null ? TINTE[tipoMacchina(e.cose[0].id)!] : '#f0a93a') : 'c' in e ? TINTE[specie(e.c.id).t[0]] : '#f0a93a')

/** Una cosa grande alla volta, al centro. Se ne va da sola; se la tocchi o la guardi col mouse, aspetta. */
function Grande({ v }: { v: Voce }) {
  const e = v.e, [ferma, setFerma] = useState(false), [via, setVia] = useState(false), dura = e.k === 'oggetti' ? 6500 : e.k === 'crescita' ? 9000 + e.v.length * 1500 : 9500, resta = useRef(dura)
  const esci = (f: () => void) => { suona.tic(); setVia(true); setTimeout(() => { togliVoce(v.n); f() }, 220) }
  useEffect(() => { if (e.k === 'oggetti') suona.foglio(); else if (e.k === 'crescita') { suona.guariti(); verso(e.v[0].c.id) } else { suona.preso(); if ('c' in e) verso(e.c.id) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ferma || via) return; const t0 = Date.now(), t = setTimeout(() => { setVia(true); setTimeout(() => togliVoce(v.n), 260) }, resta.current); return () => { clearTimeout(t); resta.current = Math.max(1500, resta.current - (Date.now() - t0)) } }, [ferma, via, v.n])
  useEffect(() => { const f = (k: KeyboardEvent) => { if (k.key === tr('Escape')) { k.stopImmediatePropagation(); esci(() => {}) } }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true) }) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={'evento' + (via ? ' via' : '')} style={{ '--luce': tinta(e) } as CSSProperties} onClick={x => { if (x.target === x.currentTarget) esci(() => {}) }}><i className="raggi" aria-hidden />
    <div className={'premio' + (e.k === 'crescita' ? ' largo' : '')} role="status" onPointerEnter={x => { if (x.pointerType === 'mouse') setFerma(true) }} onPointerLeave={() => setFerma(false)}><p className="sopra">{titolo(e)}</p>
      {e.k === 'crescita' ? <Cresciuti e={e} fai={esci} /> : e.k === 'oggetti' ? <Oggetti cose={e.cose} soldi={e.soldi} fai={esci} /> : e.k === 'preso' || e.k === 'nato' ? <Arrivato e={e} fai={esci} /> : e.k === 'evolve' ? <><div className="gloria grande"><Ritratto id={e.c.id} modo="vivo" cromatico={e.c.cromatico} /></div><h2>{specie(e.c.id).n}</h2><p>{specie(e.da).n}{tr(' evolved.')}</p><div className="scelte centro"><button className="primario" onClick={() => esci(() => useVista.getState().vai({ vivo: { modo: 'vero', id: e.c.id } }))}>{tr('See it live')}</button></div></> : null}
      <i className="conto" style={{ animationDuration: dura + 'ms', animationPlayState: ferma ? 'paused' : 'running' }} aria-hidden /></div></div>
}

function Piccola({ v }: { v: Voce }) {
  const e = v.e, vai = useVista(x => x.vai), carta = (c: Creatura) => () => vai({ carta: { c, dove: null } })
  useEffect(() => { if (e.k === 'livello') suona.balzo(); else if (e.k === 'ko' || e.k === 'stremati') suona.no(); else suona.apri(); const t = setTimeout(() => togliVoce(v.n), e.k === 'livello' || e.k === 'mossa' || e.k === 'stremati' ? 6500 : 4500); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  let faccia: ReactNode = null, testo: ReactNode, sotto: ReactNode = null, apri: (() => void) | null = null
  if (e.k === 'livello') { const pro = prossime(e.c); faccia = <Ritratto id={e.c.id} modo="vivo" cromatico={e.c.cromatico} />; testo = <>{chiamalo(e.c)}{tr(' grew to level ')}<b className="cifra">{e.c.liv}</b></>; const su = e.su.map((x, i) => ({ x, i })).filter(q => q.x > 0).sort((a, b) => b.x - a.x).slice(0, 3).map(q => `+${q.x} ${STAT[q.i]}`); sotto = <>{su.length > 0 && <span>{su.join(', ')}</span>}<Barra v={crescita(e.c).fatta} max={1} c="#6fd3ff" />{pro.evolve && pro.evolve.liv - e.c.liv <= 3 && <span>{pro.evolve.liv > e.c.liv ? tr('Evolves at level {0}: you’re almost there!', pro.evolve.liv) : tr('It’s ready to evolve!')}</span>}</>; apri = carta(e.c) }
  else if (e.k === 'mossa') { const m = MOSSE[e.mossa]; faccia = <Ritratto id={e.c.id} modo="vivo" cromatico={e.c.cromatico} />; testo = <>{chiamalo(e.c)}{tr(' learned ')}<b>{m?.[0] ?? tr('a new move')}</b></>; sotto = m && <span className="riga"><Tipo t={m[1]} />{m[3] > 0 && tr('power {0}', m[3])}</span>; apri = carta(e.c) }
  else if (e.k === 'ko') { faccia = <span className="ko"><Ritratto id={e.c.id} modo="vivo" /></span>; testo = <>{chiamalo(e.c)}{tr(' fainted')}</>; sotto = <span>{tr('Take it to a Pokémon Center, or use a Revive.')}</span> }
  else if (e.k === 'stremati') { testo = tr('The whole team fainted'); sotto = <span>{tr('It happens to everyone. See who to bring next time.')}</span>; apri = () => vai({ vivo: null, sez: 'sfide' }) }
  else if (e.k === 'cura') { testo = tr('Everyone’s back in shape!'); sotto = <span>{tr('The team is ready to go again.')}</span> }
  else if (e.k === 'premio') { testo = <>{tr('You won ')}<b className="cifra">{money(e.n)}</b></> }
  else if (e.k === 'dex') { faccia = <Ritratto id={e.id} modo="vivo" />; testo = <><b>{specie(e.id).n}</b>{tr(' is in the Pokédex')}</>; apri = () => vai({ vivo: null, sez: 'pokedex', pkmn: e.id }) }
  else if (e.k === 'ora') { testo = e.momento === 'notte' ? tr('Night falls over Unova') : e.momento === 'mattino' ? tr('Day breaks over Unova') : e.momento === 'sera' ? tr('Evening comes to Unova') : tr('It’s {0} in Unova', NOMI_MOMENTO[e.momento].toLowerCase()); sotto = <span>{tr('Some Pokémon change with the time and the season.')}</span> }
  else if (e.k === 'stagione') { testo = <>{tr('A new season has reached Unova: ')}<b>{STAGIONI[e.stagione]}</b></>; sotto = <span>{tr('Wild Pokémon change, and so do certain passages.')}</span>; apri = () => vai({ vivo: null, sez: 'luoghi', luogo: null }) }
  const corpo = <>{faccia}<span className="detto"><span>{testo}</span>{sotto}</span></>
  return <li>{apri ? <button className="targa" onClick={() => { suona.apri(); togliVoce(v.n); apri!() }}>{corpo}</button> : <div className="targa">{corpo}</div>}</li>
}

const ENTRA: Partial<Record<Bioma, string>> = { mare: tr('Look at the water'), grotta: tr('Step into the dark'), cristalli: tr('Step into the dark'), rovina: tr('Enter the ruins'), torre: tr('Enter the tower'), deserto: tr('Step into the sand'), citta: tr('Enter'), palazzo: tr('Enter') }
/** Il cartello all'ingresso di un posto, con quello che resta da fare lì. */
function Zona() {
  const z = useRegia(r => r.zona), m = useStato(s => s.m), presi = useStato(s => s.presi), fatti = useStato(s => s.fatti), { stagione } = useTempo(), v = useVista(), coperto = !!v.cinema || !!v.vivo || !!v.carta || !!v.planetario
  useEffect(() => { if (!z || coperto) return; suona.apri(); const t = setTimeout(() => { if (useRegia.getState().zona === z) useRegia.setState({ zona: null }) }, useAralia.getState().coda.some(b => b.loc === z.loc) ? 5200 : 9000); return () => clearTimeout(t) }, [z, coperto])
  if (!z || coperto) return null
  const l = luogo(z.loc), gente = chiSbuca(z.loc, m, stagione).filter(x => visibile(x.id, m)), manca = gente.filter(x => !presi[x.id]), cose = l.p.filter((x, i) => x[0] <= m && (x[1] === 'oggetto' || x[1] === 'segreto') && !fatti[z.loc + ':' + i]).length, via = () => useRegia.setState({ zona: null })
  return <div className="cartello" key={z.n} role="status"><h2>{[...l.n].map((c, i) => <span key={i} style={{ '--i': i } as CSSProperties} aria-hidden>{c === ' ' ? '\u00a0' : c}</span>)}<span className="sr">{l.n}</span></h2>
    {(manca.length > 0 || cose > 0) && <p>{manca.length > 0 && (manca.length === 1 ? tr('You’re missing one Pokémon here') : tr('You’re missing {0} Pokémon here', manca.length))}{manca.length > 0 && cose > 0 && tr(' and ')}{cose > 0 && (manca.length ? '' : tr('Here ')) + (cose === 1 ? tr('there’s one thing to find') : tr('there are {0} things to find', cose))}.</p>}
    {manca.length > 0 && <div className="chi">{manca.slice(0, 6).map(x => <Ritratto key={x.id} id={x.id} modo="vivo" />)}</div>}
    <div className="scelte centro">{gente.length > 0 && l.k !== 'citta' && <button className="primario" onClick={() => { via(); suona.fruscio(); v.vai({ vivo: { modo: 'diretta' } }) }}>{ENTRA[biomaDi(l)] ?? tr('Step into the grass')}</button>}<button onClick={() => { via(); suona.apri(); v.vai({ sez: 'luoghi', luogo: z.loc }) }}>{tr('What’s here')}</button></div></div>
}

export function Eventi() {
  const { grandi, piccole } = useCoda(), lotta = useDiretta(d => !!d.lotta), occupata = useRegia(r => r.occupata), v = useVista(), [, batti] = useState(0)
  const modo = v.vivo?.modo, pieno = !!v.cinema || !!v.carta || !!v.planetario || lotta || occupata || (!!modo && modo !== 'diretta'), g = pieno ? undefined : grandi[0]
  useEffect(() => { const t = setInterval(() => { const vecchie = [...useCoda.getState().grandi, ...useCoda.getState().piccole].filter(x => Date.now() - x.t > 150000); vecchie.forEach(x => togliVoce(x.n)); batti(x => x + 1) }, 15000); return () => clearInterval(t) }, []) // ciò che è successo da troppo tempo non è più una notizia
  // un'evoluzione merita la scena intera
  useEffect(() => { if (g?.e.k !== 'evolve' || !puo('scene')) return; const { c, da } = g.e; togliVoce(g.n); useVista.getState().vai({ vivo: { modo: 'evolve', da, id: c.id, nome: c.nome, cromatico: c.cromatico } }) }, [g])
  return <><Zona />{g && !(g.e.k === 'evolve' && puo('scene')) && <Grande v={g} key={g.n} />}{!g && !lotta && !occupata && !v.cinema && modo !== 'evolve' && <ul className="piccole" aria-live="polite">{piccole.slice(0, 3).map(x => <Piccola v={x} key={x.n} />)}</ul>}</>
}
