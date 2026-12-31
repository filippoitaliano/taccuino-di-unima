import { tr } from './i18n'
import { QuiDentro } from './ui/QuiDentro'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { adesso, useStato, useTempo, useVista, type Sezione } from './lib/stato'
import { musica, suona } from './lib/suoni'
import { NOMI_METEO, NOMI_MOMENTO, STAGIONI } from './lib/tempo'
import { tavolozza } from './lib/atmosfera'
import { Aria, Finestra, ScegliCielo } from './ui/Cielo'
import { FERMATE } from './data/fermate'
import { Scena, ilMondo } from './ui/Scena'
import { Inizio } from './ui/Inizio'
import { Cinema } from './ui/Cinema'
import { Viaggio } from './sezioni/Viaggio'
import { Luoghi } from './sezioni/Luoghi'
import { Pokedex } from './sezioni/Pokedex'
import { Squadra } from './sezioni/Squadra'
import { Sfide } from './sezioni/Sfide'
import { Leggende } from './sezioni/Leggende'
import { Enciclopedia } from './sezioni/Enciclopedia'
import { Strumenti } from './sezioni/Strumenti'
import { Salvataggi, salvaOra } from './sezioni/Salvataggi'
import { Dal3ds, Filo, StrisciaViva, useLuogoVivo, useSeguo } from './sezioni/Dal3ds'
import { Eventi } from './ui/Eventi'
import { Aralia } from './ui/Aralia'
import { useAralia } from './lib/aralia'
import { useAuto } from './lib/auto'
import { useRegia } from './ui/regista'
import { luogo } from './data/luoghi'
import { Opzioni } from './sezioni/Opzioni'
import { CartaAperta } from './ui/Carta'
import { AvvisoBreve } from './ui/AvvisoBreve'
import { scatta, useSalva } from './lib/salvataggi'

const Vivo = lazy(() => import('./ui/Vivo')), Planetario = lazy(() => import('./ui/Planetario'))
const SEZ: [Sezione, string, () => React.ReactNode][] = [['viaggio', tr('Journey'), Viaggio], ['luoghi', tr('Places'), Luoghi], ['pokedex', tr('Pokédex'), Pokedex], ['squadra', tr('Team'), Squadra], ['sfide', tr('Challenges'), Sfide], ['leggende', tr('Legends'), Leggende], ['enciclopedia', tr('Encyclopedia'), Enciclopedia], ['strumenti', tr('Tools'), Strumenti], ['diretta', tr('From the 3DS'), Dal3ds], ['salvataggi', tr('Saves'), Salvataggi], ['opzioni', tr('Options'), Opzioni]]
/** Con la card chiusa l'indirizzo torna pulito: ricaricando la pagina si ritrova la mappa intera. */
const senzaSegno = () => history.replaceState(null, '', location.pathname + location.search)
export function App() {
  const s = useStato(), v = useVista(), { stagione, momento, meteo } = useTempo(), pan = useRef<HTMLDivElement>(null), [largo, setLargo] = useState(innerWidth), [alt, setAlt] = useState(54), [pieno, setPieno] = useState(false)
  const { scuro, css } = tavolozza(stagione, momento, meteo, s.tema), telefono = largo < 900, Sez = SEZ.find(x => x[0] === v.sez)![2]
  useEffect(() => { const f = () => setLargo(innerWidth), t = setInterval(() => v.vai({ ora: adesso() }), 30000); addEventListener('resize', f); return () => { removeEventListener('resize', f); clearInterval(t) } }, [])
  useEffect(() => { const d = document.documentElement; d.dataset.tema = scuro ? 'scuro' : 'chiaro'; d.dataset.stagione = String(stagione); d.dataset.meteo = meteo; d.dataset.ora = momento; d.classList.toggle('calmo', s.calmo); for (const [k, x] of Object.entries(css)) d.style.setProperty(k, x); document.querySelector('meta[name=theme-color]')?.setAttribute('content', css['--insegna']) }, [css, scuro, stagione, momento, meteo, s.calmo])
  // la musica può partire solo dopo un gesto
  useEffect(() => { if (!s.audio || !s.iniziato) return; const f = () => musica(true); addEventListener('pointerdown', f, { once: true }); return () => removeEventListener('pointerdown', f) }, [s.audio, s.iniziato])
  useEffect(() => { const b = document.querySelector<HTMLElement>('nav .si'), n = b?.parentElement; n?.scrollTo({ left: b!.offsetLeft - (n.clientWidth - b!.offsetWidth) / 2, behavior: s.calmo ? 'auto' : 'smooth' }) }, [v.sez, telefono, s.iniziato, s.calmo]) // solo la barra: mai la pagina
  useEffect(() => { pan.current?.scrollTo(0, 0) }, [v.sez, v.luogo, v.pkmn, v.sfida, v.voce])
  useEffect(() => { const f = () => { const h = location.hash.slice(1) as Sezione; if (SEZ.some(x => x[0] === h)) useVista.getState().vai({ sez: h }) }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { if (s.iniziato && !useSalva.getState().lista.length) scatta('tappa') }, [s.iniziato]) // chi gioca già da prima trova subito una prima istantanea
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && useStato.getState().iniziato) { e.preventDefault(); salvaOra() } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const cartello = useRegia(r => !!r.zona), racconta = useAralia(a => !!a.ora?.loc && !a.ora.chiesta), nascosto = !s.iniziato || !!v.cinema, aperta = v.aperta && !nascosto, dove = useLuogoVivo(), seguo = useSeguo(), auto = useAuto(a => a.acceso), larghezza = pieno ? Math.min(980, largo * 0.62) : Math.min(520, largo * 0.42)
  const chiudi = () => { suona.tic(); v.vai({ aperta: false }); senzaSegno() }
  /** Un tocco apre la card, un altro torna all'elenco o la richiude. */
  const apri = (k: Sezione) => { const stessa = v.sez === k, dentro = v.luogo || v.pkmn || v.sfida || v.voce; if (stessa && aperta && !dentro) return chiudi(); suona.tic(); v.vai({ sez: k, ...(stessa && aperta ? { luogo: null, pkmn: null, sfida: null, voce: null } : k === 'luoghi' && !stessa ? { luogo: null } : {}) }); history.replaceState(null, '', '#' + k) }
  useEffect(() => { const f = (e: KeyboardEvent) => { const x = useVista.getState(); if (e.key !== tr('Escape') || !x.aperta || x.vivo || x.cinema || x.carta || x.planetario) return; if (x.cielo) x.vai({ cielo: false }); else { x.vai({ aperta: false }); senzaSegno() } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const trascina = (e: React.PointerEvent) => { if ((e.target as Element).closest('button')) return; const el = e.currentTarget, da = e.clientY, prima = alt; let ora = alt; el.setPointerCapture(e.pointerId); const mv = (q: PointerEvent) => { ora = Math.min(84, Math.max(14, prima + ((da - q.clientY) / innerHeight) * 100)); setAlt(ora) }, su = () => { el.removeEventListener('pointermove', mv as EventListener); el.removeEventListener('pointerup', su); el.removeEventListener('pointercancel', su); if (ora < 28) { v.vai({ aperta: false }); setTimeout(() => setAlt(54), 600) } }; el.addEventListener('pointermove', mv as EventListener); el.addEventListener('pointerup', su); el.addEventListener('pointercancel', su) }
  return (
    <div className={'app' + (nascosto ? ' senza-nulla' : '') + (aperta ? ' con-card' : '') + (telefono ? ' telefono' : '')} style={{ '--card': telefono ? alt + 'dvh' : larghezza + 'px', '--pannello': telefono || !aperta ? '0px' : larghezza + 16 + 'px' } as React.CSSProperties}>
      <div className="schermo"><Scena destra={telefono || !aperta ? 0 : larghezza + 16} sotto={telefono && aperta ? (alt / 100) * innerHeight + 72 : cartello || racconta ? 190 : 0} />
        {!nascosto && <><button className="targa insegna" title={tr('Back to here on the map')} onClick={() => { suona.tic(); ilMondo()?.visita(dove ?? FERMATE[s.m].luogo) }}><b>{dove ? luogo(dove).n : FERMATE[s.m].nome}</b><span>{STAGIONI[stagione]}, {NOMI_MOMENTO[momento].toLowerCase()}, {NOMI_METEO[meteo].toLowerCase()}</span></button>
          <button className="apri-cielo" aria-label={tr('Change time, season and weather')} aria-expanded={v.cielo} onClick={() => { suona.tic(); v.vai({ cielo: !v.cielo }) }}><Finestra stagione={stagione} momento={momento} meteo={meteo} /></button>{v.cielo && <ScegliCielo />}<StrisciaViva />
          <div className="comandi">{seguo && <button aria-pressed={auto} className={auto ? 'acceso' : ''} aria-label={auto ? tr('The notebook moves by itself. Tap to stop it') : tr('The notebook is staying put. Tap to let it move by itself')} title={auto ? tr('Moving along with the game') : tr('Staying put')} onClick={() => { suona.tic(); useAuto.setState({ acceso: !auto }); v.vai({ avviso: { testo: auto ? tr('Automatic scenes off: the notebook waits for you.') : tr('Automatic scenes on: the notebook follows the game.') } }) }}><svg viewBox="0 0 20 20" aria-hidden><path d="M11 2L4 11.5h5L8 18l7.5-10H10z" fill={auto ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg></button>}<button aria-label={tr('Save now')} title={tr('Save now (Ctrl+S)')} onClick={() => salvaOra()}><svg viewBox="0 0 20 20" aria-hidden><path d="M3 3h11l3 3v11H3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M6.5 3v4.5h6V3M6 17v-5.5h8V17" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg></button><button aria-label={tr('Zoom in')} onClick={() => ilMondo()?.zoom(0.68)}>+</button><button aria-label={tr('Zoom out')} onClick={() => ilMondo()?.zoom(1.45)}>−</button><button aria-label={s.audio ? tr('Turn the music off') : tr('Turn the music on')} aria-pressed={s.audio} onClick={() => { s.set({ audio: !s.audio }); musica(!s.audio) }}><svg viewBox="0 0 20 20" aria-hidden><path d="M8 15V5l8-2v10" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="6" cy="15" r="2.4" fill="currentColor" /><circle cx="14" cy="13" r="2.4" fill="currentColor" />{!s.audio && <path d="M2 2l16 16" stroke="currentColor" strokeWidth="1.8" />}</svg></button></div></>}
      </div>
      {!s.iniziato && <Inizio />}
      <nav aria-label={tr('Sections')} aria-hidden={nascosto} inert={nascosto}>{SEZ.map(([k, n]) => <button key={k} className={aperta && v.sez === k ? 'si' : ''} aria-expanded={aperta && v.sez === k} onClick={() => apri(k)}>{n}</button>)}</nav>
      <aside className="pannello" aria-label={SEZ.find(x => x[0] === v.sez)![1]} aria-hidden={!aperta} inert={!aperta}>
        <div className="testa" onPointerDown={telefono ? trascina : undefined}><b>{SEZ.find(x => x[0] === v.sez)![1]}</b>{telefono && <i aria-hidden />}<span>{!telefono && <button onClick={() => setPieno(!pieno)}>{pieno ? tr('Shrink') : tr('Expand')}</button>}<button aria-label={tr('Close the card')} onClick={chiudi}>✕</button></span></div>
        <Aria /><div className="contenuto" ref={pan} key={v.sez}>{s.iniziato && <Sez />}</div>
      </aside>
      {!nascosto && !(telefono && aperta) && <QuiDentro />}<Filo /><Eventi />{!nascosto && <Aralia dove={dove ?? FERMATE[s.m].luogo} telefono={telefono} />}<Cinema /><CartaAperta />
      <AvvisoBreve />
      {v.planetario && <Suspense fallback={<div className="dalvivo" />}><Planetario /></Suspense>}
      {v.vivo && <Suspense fallback={<div className="dalvivo" />}><Vivo scelta={v.vivo} key={JSON.stringify(v.vivo)} /></Suspense>}
    </div>
  )
}
