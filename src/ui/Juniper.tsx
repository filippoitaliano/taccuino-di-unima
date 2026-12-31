// Professor Juniper: she leans in from a corner, tells one thing and leaves. The drawing is ours.
import { tr } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import type { Mood } from '../data/juniper'
import { call, withName, destinationOf, speak, useJuniper, quiet, type Beat, type Destination } from '../lib/juniper'
import { useLive } from '../lib/live'
import { useQueue } from '../lib/events'
import { useM, useJournal, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { isQuiet, useDirector } from './director'

const C = { skin: '#fbd9bb', shade: '#eebb97', hair: '#c98f55', darks: '#a56f3b', lights: '#e0ad72', line: '#6d4526', green: '#3f8f62', labCoat: '#fdfefe', fold: '#d5dfe8' }
const MOUTHS: Record<Mood, string> = { happy: 'M88 137q12 11 24 0-3 14-12 14t-12-14z', surprise: 'M94 138q6-5 12 0 2 13-6 13t-6-13z', think: 'M92 142q8-4 15 1', serious: 'M91 142q9 4 18 0' }
const LASHES: Record<Mood, [string, string]> = { happy: ['M70 97q9-7 18-2', 'M112 95q9-5 18 2'], surprise: ['M69 91q9-8 18-3', 'M113 88q9-5 18 3'], think: ['M70 95q9-3 18 1', 'M112 91q9-7 18 0'], serious: ['M71 95q9-2 17 3', 'M112 98q8-5 17-3'] }
/** Bust with four expressions. `speak` moves the mouth. */
export function Bust({ u, speak: voice }: { u: Mood; speak?: boolean }) {
  const eye = (x: number, s: number) => <g className="eye-ar" style={{ transformOrigin: `${x}px 115px` }}><ellipse cx={x} cy="115" rx="8.6" ry={u === 'surprise' ? 12 : 10.5} fill="#fff" /><ellipse cx={x + (u === 'think' ? 2.6 : 0)} cy={u === 'think' ? 112 : 116} rx="6" ry="8.4" fill={C.green} /><ellipse cx={x + (u === 'think' ? 2.6 : 0)} cy={u === 'think' ? 112 : 117} rx="3" ry="4.8" fill="#143524" /><circle cx={x + 2.4} cy="111.5" r="2.4" fill="#fff" /><path d={`M${x - 10 * s} 112q${8 * s}-${u === 'surprise' ? 13 : 10} ${19 * s}-1`} fill="none" stroke={C.line} strokeWidth="3.4" strokeLinecap="round" /></g>
  return <svg className="bust-ar" viewBox="0 0 200 230" aria-hidden>
    {/* hair gathered at the top, wide and soft */}
    <path d="M52 104C30 84 34 40 64 26c10-20 52-28 72-8 32 6 40 44 26 66 4 10 0 20-8 24z" fill={C.darks} />
    <path d="M58 88C40 66 48 34 76 30c12-16 44-18 56-2 26 6 30 36 16 54-24-14-62-14-90 6z" fill={C.hair} /><path d="M66 60c6-18 22-26 42-22M120 34c16 4 24 16 22 32M84 70c4-14 16-20 30-18" fill="none" stroke={C.darks} strokeWidth="3.4" strokeLinecap="round" /><path d="M72 48c6-9 14-12 22-12" fill="none" stroke={C.lights} strokeWidth="5" strokeLinecap="round" />
    {/* lab coat, collar, top */}
    <path d="M30 230c0-34 18-50 48-56h44c30 6 48 22 48 56z" fill={C.labCoat} /><path d="M78 176l22 40 22-40-8-10H86z" fill="#fff" /><path d="M84 176l16 30 16-30z" fill={C.green} /><path d="M78 173l-14 10 18 34 18 13-22-57zM122 173l14 10-18 34-18 13 22-57z" fill={C.labCoat} stroke={C.fold} strokeWidth="2.4" strokeLinejoin="round" /><path d="M48 230c0-14 3-24 9-32M152 230c0-14-3-24-9-32" fill="none" stroke={C.fold} strokeWidth="3" strokeLinecap="round" /><path d="M126 212h22M128 212v18" stroke={C.fold} strokeWidth="2.6" fill="none" /><path d="M134 204v12M140 206v10" stroke="#f0a93a" strokeWidth="4" strokeLinecap="round" />
    <path d="M88 150h24v22q-12 14-24 0z" fill={C.shade} />
    <g className="head-ar">
      <ellipse cx="57" cy="119" rx="8" ry="11" fill={C.shade} /><ellipse cx="143" cy="119" rx="8" ry="11" fill={C.shade} /><circle cx="56" cy="133" r="4" fill="#d8443c" /><circle cx="144" cy="133" r="4" fill="#d8443c" />
      <path d="M58 104c0-34 84-34 84 0 2 32-14 58-42 58s-44-26-42-58z" fill={C.skin} /><ellipse cx="71" cy="133" rx="8" ry="4.6" fill="#f49b85" opacity=".55" /><ellipse cx="129" cy="133" rx="8" ry="4.6" fill="#f49b85" opacity=".55" />
      {eye(80, 1)}{eye(120, -1)}<path d="M100 122l-2.6 7h4" fill="none" stroke={C.shade} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {voice ? <path className="mouth-ar" d="M92 139q8 5 16 0-1 11-8 11t-8-11z" fill="#a8423c" /> : <path d={MOUTHS[u]} fill={u === 'happy' || u === 'surprise' ? '#a8423c' : 'none'} stroke={u === 'happy' || u === 'surprise' ? 'none' : '#a8423c'} strokeWidth="3" strokeLinecap="round" />}
      {/* fringe and locks at the sides, with the curls */}
      <path d="M54 112C48 82 66 62 100 62s52 20 46 50c-4-10-8-16-14-20-8 2-20-2-26-10-8 10-24 14-36 12-8 4-12 10-16 18z" fill={C.hair} /><path d="M106 82c-6-6-8-12-6-20M70 94c2-10 8-18 16-24" fill="none" stroke={C.darks} strokeWidth="3" strokeLinecap="round" /><path d="M54 104c-10 14-10 34-2 46 6 8 14 2 10-6-8-12-8-26-2-36zM146 104c10 14 10 34 2 46-6 8-14 2-10-6 8-12 8-26 2-36z" fill={C.hair} /><path d="M114 72c8 1 14 5 18 10" fill="none" stroke={C.lights} strokeWidth="4" strokeLinecap="round" />
      {LASHES[u].map(p => <path key={p} d={p} fill="none" stroke={C.line} strokeWidth="3.6" strokeLinecap="round" />)}
    </g>
    {u === 'think' && <g><path d="M118 230c4-26 0-44-6-60-2-7 6-10 10-4l10 16c14 4 18 24 16 48z" fill={C.labCoat} stroke={C.fold} strokeWidth="2.4" /><path d="M110 172c-3-8-2-16 1-18 4-2 6 2 6 8l12 8c6 6 6 18 0 24l-14-2c-4-6-4-14-5-20z" fill={C.skin} stroke={C.shade} strokeWidth="2.4" strokeLinejoin="round" /></g>}
    {u === 'surprise' && <path d="M168 58l12-12M174 74l16-4M156 46l4-16" stroke="#ffd34d" strokeWidth="5.5" strokeLinecap="round" />}
  </svg>
}
export const DESTINATION_NAMES: Record<Destination['t'], string> = { voice: tr('Tell me more'), place: tr('What’s here'), pokemon: tr('Open the Pokédex') }
export const goToDest = (x: Destination) => useView.getState().goTo(x.t === 'voice' ? { liveScene: null, section: 'encyclopedia', voice: x.id } : x.t === 'place' ? { liveScene: null, section: 'places', place: x.id } : { liveScene: null, section: 'pokedex', pkmn: x.id as number })

function Balloon({ b }: { b: Beat }) {
  const name = useJournal(s => s.name), calm = useJournal(s => s.calm), m = useM(), text = withName(b.d.t, name), [n, setN] = useState(calm ? text.length : 0), [stopped, setStopped] = useState(false), [gone, setGone] = useState(false), finished = n >= text.length, stays = useRef(10000 + text.length * 90), destination = destinationOf(b, m)
  const exit = (dismissed: boolean, f?: () => void) => { if (gone) return; setGone(true); setTimeout(() => { quiet(dismissed); f?.() }, calm ? 0 : 260) }
  useEffect(() => play.wave(), [])
  useEffect(() => { if (finished) return; const t0 = Date.now() + 350, t = setInterval(() => setN(x => Math.max(x, Math.round((Date.now() - t0) / 17))), 34); // by time, not by steps: even if the map is heavy, the text does not fall behind
     return () => clearInterval(t) }, [finished])
  // reading time starts when she has finished speaking, and stops while you are over it
  useEffect(() => { if (!finished || stopped || gone) return; const t0 = Date.now(), t = setTimeout(() => exit(false), stays.current); return () => { clearTimeout(t); stays.current = Math.max(1800, stays.current - (Date.now() - t0)) } }, [finished, stopped, gone]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = (k: KeyboardEvent) => { if (k.key === 'Escape') { k.stopImmediatePropagation(); exit(true) } }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true) }) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={'juniper' + (gone ? ' gone' : '')} onPointerEnter={e => { if (e.pointerType === 'mouse') setStopped(true) }} onPointerLeave={() => setStopped(false)} onFocus={() => setStopped(true)} onBlur={() => setStopped(false)}>
    <div className="balloon"><b className="who-speak">{tr('Prof. Juniper')}</b><button className="enough-ar" aria-label={tr('Thanks, that’s enough')} onClick={() => { play.tick(); exit(true) }}>✕</button>
      <p aria-hidden onClick={() => setN(text.length)}>{text.slice(0, n)}<span>{text.slice(n)}</span></p>
      {destination && <button className="destination-ar" onClick={() => { play.open(); exit(false, () => goToDest(destination)) }}>{DESTINATION_NAMES[destination.t]}</button>}
      {/* the tail grows out of the edge: same stroke, no seam */}<svg className="tail-ar" viewBox="0 0 36 46" aria-hidden><path d="M-3 1H1.5C1.5 13 13 20 32 21C20 26 6 32 1.5 45H-3Z" fill="#fff" /><path d="M1.5 0C1.5 13 13 20 32 21C20 26 6 32 1.5 46" fill="none" stroke="var(--signboard)" strokeWidth="3" strokeLinejoin="round" /></svg></div>
    <Bust u={b.d.u ?? 'happy'} speak={!finished && !calm} /></div>
}

/** Waits for the screen to be calm, then lets her speak. When idle her portrait stays, to call her. */
export function Juniper({ where, isPhone }: { where: string; isPhone: boolean }) {
  const now = useJuniper(a => a.now), name = useJournal(s => s.name), v = useView(), battle = useLive(d => !!d.battle), busy = useDirector(r => r.busy || !!r.zone), news = useQueue(c => c.bigOnes.length > 0), covered = !!(v.cinema || v.liveScene || v.card || v.planetarium) || (isPhone && v.isOpen)
  const ready = !covered && !battle && !busy && !news && !v.notice && !v.sky
  useEffect(() => { if (!ready) return; const t = setInterval(() => { if (isQuiet() && !document.hidden) speak() }, 700); return () => clearInterval(t) }, [ready])
  // a battle or a scene interrupts her: she will start again with something else, later
  useEffect(() => { if (now && (covered || battle)) quiet(false) }, [now, covered, battle])
  return <><div className="srOnly" role="status">{now && !covered ? tr('Professor Juniper: ') + withName(now.d.t, name) : ''}</div>
    {!covered && !battle && (now ? <Balloon b={now} key={now.k + now.when} /> : !busy && <button className="call-ar" aria-label={tr('Ask Professor Juniper something')} title={tr('Ask Professor Juniper')} onClick={() => call(where)}><Bust u="happy" /></button>)}</>
}
