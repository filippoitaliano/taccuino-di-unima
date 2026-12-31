import { tr } from './i18n'
import { InHere } from './ui/InHere'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { nowInGame, useJournal, useSky, useView, type Section } from './lib/state'
import { music, play } from './lib/sounds'
import { WEATHER_NAMES, DAYTIME_NAMES, SEASONS } from './lib/time'
import { palette } from './lib/atmosphere'
import { Air, Window, ChooseSky } from './ui/Sky'
import { STOPS } from './data/stops'
import { Scene, theWorld } from './ui/Scene'
import { Welcome } from './ui/Welcome'
import { Cinema } from './ui/Cinema'
import { Journey } from './sections/Journey'
import { Places } from './sections/Places'
import { Pokedex } from './sections/Pokedex'
import { Team } from './sections/Team'
import { Challenges } from './sections/Challenges'
import { Legends } from './sections/Legends'
import { Encyclopedia } from './sections/Encyclopedia'
import { Tools } from './sections/Tools'
import { Saves, saveNow } from './sections/Saves'
import { From3ds, Thread, LiveStrip, useLivePlace, useFollowing } from './sections/From3ds'
import { Events } from './ui/Events'
import { Juniper } from './ui/Juniper'
import { useJuniper } from './lib/juniper'
import { useAuto } from './lib/auto'
import { useDirector } from './ui/director'
import { place } from './data/places'
import { Options } from './sections/Options'
import { OpenCard } from './ui/Card'
import { ShortNotice } from './ui/ShortNotice'
import { snap, useSaves } from './lib/saves'

const LiveScene = lazy(() => import('./ui/LiveScene')), Planetarium = lazy(() => import('./ui/Planetarium'))
const SECTION: [Section, string, () => React.ReactNode][] = [['travel', tr('Journey'), Journey], ['places', tr('Places'), Places], ['pokedex', tr('Pokédex'), Pokedex], ['team', tr('Team'), Team], ['challenges', tr('Challenges'), Challenges], ['legends', tr('Legends'), Legends], ['encyclopedia', tr('Encyclopedia'), Encyclopedia], ['tools', tr('Tools'), Tools], ['live', tr('From the 3DS'), From3ds], ['saves', tr('Saves'), Saves], ['options', tr('Options'), Options]]
/** The sections' first addresses, in Italian: bookmarks and home-screen shortcuts still use them. */
const FIRST_HASHES: Record<string, Section> = { viaggio: 'travel', luoghi: 'places', squadra: 'team', sfide: 'challenges', leggende: 'legends', enciclopedia: 'encyclopedia', strumenti: 'tools', diretta: 'live', salvataggi: 'saves', opzioni: 'options' }
/** With the card closed the address goes back to clean: reloading the page brings back the full map. */
const clearHash = () => history.replaceState(null, '', location.pathname + location.search)
export function App() {
  const s = useJournal(), v = useView(), { season, daytime, weather } = useSky(), pan = useRef<HTMLDivElement>(null), [wide, setWide] = useState(innerWidth), [alt, setAlt] = useState(54), [full, setFull] = useState(false)
  const { dark, css } = palette(season, daytime, weather, s.theme), isPhone = wide < 900, Section = SECTION.find(x => x[0] === v.section)![2]
  useEffect(() => { const f = () => setWide(innerWidth), t = setInterval(() => v.goTo({ now: nowInGame() }), 30000); addEventListener('resize', f); return () => { removeEventListener('resize', f); clearInterval(t) } }, [])
  useEffect(() => { const d = document.documentElement; d.dataset.theme = dark ? 'dark' : 'light'; d.dataset.season = String(season); d.dataset.weather = weather; d.dataset.daytime = daytime; d.classList.toggle('calm', s.calm); for (const [k, x] of Object.entries(css)) d.style.setProperty(k, x); document.querySelector('meta[name=theme-color]')?.setAttribute('content', css['--signboard']) }, [css, dark, season, daytime, weather, s.calm])
  // music can only start after a gesture
  useEffect(() => { if (!s.audio || !s.started) return; const f = () => music(true); addEventListener('pointerdown', f, { once: true }); return () => removeEventListener('pointerdown', f) }, [s.audio, s.started])
  useEffect(() => { const b = document.querySelector<HTMLElement>('nav .yes'), n = b?.parentElement; n?.scrollTo({ left: b!.offsetLeft - (n.clientWidth - b!.offsetWidth) / 2, behavior: s.calm ? 'auto' : 'smooth' }) }, [v.section, isPhone, s.started, s.calm]) // the bar only: never the page
  useEffect(() => { pan.current?.scrollTo(0, 0) }, [v.section, v.place, v.pkmn, v.challenge, v.voice])
  useEffect(() => { const f = () => { const h = location.hash.slice(1), k = (FIRST_HASHES[h] ?? h) as Section; if (SECTION.some(x => x[0] === k)) useView.getState().goTo({ section: k }) }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { if (s.started && !useSaves.getState().list.length) snap('stage') }, [s.started]) // whoever was already playing finds a first snapshot straight away
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && useJournal.getState().started) { e.preventDefault(); saveNow() } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const signpost = useDirector(r => !!r.zone), tell = useJuniper(a => !!a.now?.loc && !a.now.requested), isHidden = !s.started || !!v.cinema, isOpen = v.isOpen && !isHidden, where = useLivePlace(), following = useFollowing(), auto = useAuto(a => a.on), cardWidth = full ? Math.min(980, wide * 0.62) : Math.min(520, wide * 0.42)
  const close = () => { play.tick(); v.goTo({ isOpen: false }); clearHash() }
  /** One tap opens the card, another goes back to the list or closes it. */
  const open = (k: Section) => { const sameOne = v.section === k, inside = v.place || v.pkmn || v.challenge || v.voice; if (sameOne && isOpen && !inside) return close(); play.tick(); v.goTo({ section: k, ...(sameOne && isOpen ? { place: null, pkmn: null, challenge: null, voice: null } : k === 'places' && !sameOne ? { place: null } : {}) }); history.replaceState(null, '', '#' + k) }
  useEffect(() => { const f = (e: KeyboardEvent) => { const x = useView.getState(); if (e.key !== 'Escape' || !x.isOpen || x.liveScene || x.cinema || x.card || x.planetarium) return; if (x.sky) x.goTo({ sky: false }); else { x.goTo({ isOpen: false }); clearHash() } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const drag = (e: React.PointerEvent) => { if ((e.target as Element).closest('button')) return; const el = e.currentTarget, from = e.clientY, before = alt; let now = alt; el.setPointerCapture(e.pointerId); const mv = (q: PointerEvent) => { now = Math.min(84, Math.max(14, before + ((from - q.clientY) / innerHeight) * 100)); setAlt(now) }, up = () => { el.removeEventListener('pointermove', mv as EventListener); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (now < 28) { v.goTo({ isOpen: false }); setTimeout(() => setAlt(54), 600) } }; el.addEventListener('pointermove', mv as EventListener); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up) }
  return (
    <div className={'app' + (isHidden ? ' bare' : '') + (isOpen ? ' with-card' : '') + (isPhone ? ' isPhone' : '')} style={{ '--card': isPhone ? alt + 'dvh' : cardWidth + 'px', '--panelBox': isPhone || !isOpen ? '0px' : cardWidth + 16 + 'px' } as React.CSSProperties}>
      <div className="screen"><Scene rightSide={isPhone || !isOpen ? 0 : cardWidth + 16} below={isPhone && isOpen ? (alt / 100) * innerHeight + 72 : signpost || tell ? 190 : 0} />
        {!isHidden && <><button className="plate signboard" title={tr('Back to here on the map')} onClick={() => { play.tick(); theWorld()?.visit(where ?? STOPS[s.m].place) }}><b>{where ? place(where).n : STOPS[s.m].name}</b><span>{SEASONS[season]}, {DAYTIME_NAMES[daytime].toLowerCase()}, {WEATHER_NAMES[weather].toLowerCase()}</span></button>
          <button className="open-sky" aria-label={tr('Change time, season and weather')} aria-expanded={v.sky} onClick={() => { play.tick(); v.goTo({ sky: !v.sky }) }}><Window season={season} daytime={daytime} weather={weather} /></button>{v.sky && <ChooseSky />}<LiveStrip />
          <div className="controlBar">{following && <button aria-pressed={auto} className={auto ? 'on' : ''} aria-label={auto ? tr('The notebook moves by itself. Tap to stop it') : tr('The notebook is staying put. Tap to let it move by itself')} title={auto ? tr('Moving along with the game') : tr('Staying put')} onClick={() => { play.tick(); useAuto.setState({ on: !auto }); v.goTo({ notice: { text: auto ? tr('Automatic scenes off: the notebook waits for you.') : tr('Automatic scenes on: the notebook follows the game.') } }) }}><svg viewBox="0 0 20 20" aria-hidden><path d="M11 2L4 11.5h5L8 18l7.5-10H10z" fill={auto ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg></button>}<button aria-label={tr('Save now')} title={tr('Save now (Ctrl+S)')} onClick={() => saveNow()}><svg viewBox="0 0 20 20" aria-hidden><path d="M3 3h11l3 3v11H3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M6.5 3v4.5h6V3M6 17v-5.5h8V17" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg></button><button aria-label={tr('Zoom in')} onClick={() => theWorld()?.zoom(0.68)}>+</button><button aria-label={tr('Zoom out')} onClick={() => theWorld()?.zoom(1.45)}>−</button><button aria-label={s.audio ? tr('Turn the music off') : tr('Turn the music on')} aria-pressed={s.audio} onClick={() => { s.set({ audio: !s.audio }); music(!s.audio) }}><svg viewBox="0 0 20 20" aria-hidden><path d="M8 15V5l8-2v10" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="6" cy="15" r="2.4" fill="currentColor" /><circle cx="14" cy="13" r="2.4" fill="currentColor" />{!s.audio && <path d="M2 2l16 16" stroke="currentColor" strokeWidth="1.8" />}</svg></button></div></>}
      </div>
      {!s.started && <Welcome />}
      <nav aria-label={tr('Sections')} aria-hidden={isHidden} inert={isHidden}>{SECTION.map(([k, n]) => <button key={k} className={isOpen && v.section === k ? 'yes' : ''} aria-expanded={isOpen && v.section === k} onClick={() => open(k)}>{n}</button>)}</nav>
      <aside className="panelBox" aria-label={SECTION.find(x => x[0] === v.section)![1]} aria-hidden={!isOpen} inert={!isOpen}>
        <div className="head" onPointerDown={isPhone ? drag : undefined}><b>{SECTION.find(x => x[0] === v.section)![1]}</b>{isPhone && <i aria-hidden />}<span>{!isPhone && <button onClick={() => setFull(!full)}>{full ? tr('Shrink') : tr('Expand')}</button>}<button aria-label={tr('Close the card')} onClick={close}>✕</button></span></div>
        <Air /><div className="content" ref={pan} key={v.section}>{s.started && <Section />}</div>
      </aside>
      {!isHidden && !(isPhone && isOpen) && <InHere />}<Thread /><Events />{!isHidden && <Juniper where={where ?? STOPS[s.m].place} isPhone={isPhone} />}<Cinema /><OpenCard />
      <ShortNotice />
      {v.planetarium && <Suspense fallback={<div className="liveStage" />}><Planetarium /></Suspense>}
      {v.liveScene && <Suspense fallback={<div className="liveStage" />}><LiveScene choice={v.liveScene} key={JSON.stringify(v.liveScene)} /></Suspense>}
    </div>
  )
}
