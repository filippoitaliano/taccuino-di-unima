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
import { Dal3ds, Filo, StrisciaViva } from './sezioni/Dal3ds'
import { Opzioni } from './sezioni/Opzioni'
import { CartaAperta } from './ui/Carta'
import { AvvisoBreve } from './ui/AvvisoBreve'
import { scatta, useSalva } from './lib/salvataggi'

const Vivo = lazy(() => import('./ui/Vivo')), Planetario = lazy(() => import('./ui/Planetario'))
const SEZ: [Sezione, string, () => React.ReactNode][] = [['viaggio', 'Viaggio', Viaggio], ['luoghi', 'Luoghi', Luoghi], ['pokedex', 'Pokédex', Pokedex], ['squadra', 'Squadra', Squadra], ['sfide', 'Sfide', Sfide], ['leggende', 'Leggende', Leggende], ['enciclopedia', 'Enciclopedia', Enciclopedia], ['strumenti', 'Strumenti', Strumenti], ['diretta', 'Dal 3DS', Dal3ds], ['salvataggi', 'Salvataggi', Salvataggi], ['opzioni', 'Opzioni', Opzioni]]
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
  const apri = (k: Sezione) => { suona.tic(); v.vai({ sez: k, ...(v.sez === k ? { luogo: null, pkmn: null, sfida: null, voce: null } : k === 'luoghi' ? { luogo: null } : {}) }); history.replaceState(null, '', '#' + k) }
  const larghezza = pieno ? Math.min(980, largo * 0.68) : Math.min(560, largo * 0.44), nascosto = !s.iniziato || !!v.cinema
  const cardine = (e: React.PointerEvent) => { const el = e.currentTarget; el.setPointerCapture(e.pointerId); const mv = (q: PointerEvent) => setAlt(Math.min(90, Math.max(22, 100 - (q.clientY / innerHeight) * 100))), su = () => { el.removeEventListener('pointermove', mv as EventListener); el.removeEventListener('pointerup', su) }; el.addEventListener('pointermove', mv as EventListener); el.addEventListener('pointerup', su) }
  return (
    <div className={'app' + (nascosto ? ' senza-pannello' : '') + (telefono ? ' telefono' : '')} style={{ '--pannello': telefono ? alt + 'dvh' : larghezza + 'px' } as React.CSSProperties}>
      <div className="schermo"><Scena margine={telefono || nascosto ? 0 : larghezza} />
        {!nascosto && <><button className="targa insegna" onClick={() => { suona.tic(); ilMondo()?.vai(FERMATE[s.m].luogo, { dist: 46 }) }}><b>{FERMATE[s.m].nome}</b><span>{STAGIONI[stagione]}, {NOMI_MOMENTO[momento].toLowerCase()}, {NOMI_METEO[meteo].toLowerCase()}</span></button>
          <button className="apri-cielo" aria-label="Cambia ora, stagione e tempo" aria-expanded={v.cielo} onClick={() => { suona.tic(); v.vai({ cielo: !v.cielo }) }}><Finestra stagione={stagione} momento={momento} meteo={meteo} /></button>{v.cielo && <ScegliCielo />}<StrisciaViva />
          <div className="comandi"><button aria-label="Salva adesso" title="Salva adesso (Ctrl+S)" onClick={() => salvaOra()}><svg viewBox="0 0 20 20" aria-hidden><path d="M3 3h11l3 3v11H3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M6.5 3v4.5h6V3M6 17v-5.5h8V17" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg></button><button aria-label="Avvicina" onClick={() => ilMondo()?.zoom(0.68)}>+</button><button aria-label="Allontana" onClick={() => ilMondo()?.zoom(1.45)}>−</button><button aria-label={s.audio ? 'Spegni la musica' : 'Accendi la musica'} aria-pressed={s.audio} onClick={() => { s.set({ audio: !s.audio }); musica(!s.audio) }}><svg viewBox="0 0 20 20" aria-hidden><path d="M8 15V5l8-2v10" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="6" cy="15" r="2.4" fill="currentColor" /><circle cx="14" cy="13" r="2.4" fill="currentColor" />{!s.audio && <path d="M2 2l16 16" stroke="currentColor" strokeWidth="1.8" />}</svg></button></div></>}
      </div>
      {!s.iniziato && <Inizio />}
      <aside className="pannello" aria-hidden={nascosto} inert={nascosto}>
        {telefono ? <div className="cardine" onPointerDown={cardine} role="separator" aria-label="Trascina per ridimensionare"><i /></div> : <button className="allarga" onClick={() => setPieno(!pieno)}>{pieno ? 'Restringi' : 'Allarga'}</button>}
        <nav aria-label="Sezioni">{SEZ.map(([k, n]) => <button key={k} className={v.sez === k ? 'si' : ''} aria-current={v.sez === k ? 'page' : undefined} onClick={() => apri(k)}>{n}</button>)}</nav>
        <Aria /><div className="contenuto" ref={pan} key={v.sez}>{s.iniziato && <Sez />}</div>
      </aside>
      <Filo /><Cinema /><CartaAperta />
      <AvvisoBreve />
      {v.planetario && <Suspense fallback={<div className="dalvivo" />}><Planetario /></Suspense>}
      {v.vivo && <Suspense fallback={<div className="dalvivo" />}><Vivo scelta={v.vivo} key={JSON.stringify(v.vivo)} /></Suspense>}
    </div>
  )
}
