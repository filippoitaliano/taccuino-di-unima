// Inside the buildings: the player walks in with their team, and what is happening on the 3DS happens here.
import { tr } from '../i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LESSONS, SKITS, VITRINES } from '../data/skits'
import { gymLeader, CHALLENGES, teamOf, type Challenge } from '../data/challenges'
import { place } from '../data/places'
import { nicknameOf } from '../lib/advice'
import { species } from '../lib/gamedata'
import { useLive } from '../lib/live'
import { learns, SPOT_NAMES, SCHOOL, type Where, type Spot } from '../lib/buildings'
import type { Creature } from '../lib/gen5'
import { urlCry } from '../lib/images'
import { bestMove, suggestedMoves } from '../lib/battle'
import { useJournal, useView } from '../lib/state'
import { play } from '../lib/sounds'
import type { Actor, LiveScene as Theater } from '../world/stage'
import { Portrait, Type } from './base'
import { useDirector } from './director'
import { AskJuniper } from './AskJuniper'
import { Route, wonHere } from './Route'

/** Who runs the gym of that town. */
export const leaderOf = (loc: string, starter: string): Challenge | null => CHALLENGES.find(x => x.place === loc && gymLeader(x) && (!x.starter || x.starter === starter)) ?? null
const heading = (id: number) => { const s = useJournal.getState(); if (s.images && s.audio) { const a = new Audio(urlCry(id)); a.volume = 0.3; a.play().catch(() => {}) } }
const WIDES = [[0.3, 1.55], [1.65, 1.15], [2.95, 0.6], [-2.6, 1.05], [-3.75, 0.35], [4.1, -0.1]], NARROWS = [[0.3, 1.3], [1.25, 0.8], [-1.75, 0.3], [0.85, 2.1], [-0.35, 2.25], [-1.35, 2.1]]
const STAGE = [[0, 0.1], [-1.5, -0.3], [1.5, -0.3], [-2.8, 0.2], [2.8, 0.2]], COUNTS: Partial<Record<Spot, number>> = { center: 6, gym: 3, musical: 5 }
let view = 0 // the last healing already watched

export function Which({ map, loc, doubt, isDone }: { map: number; loc: string; doubt?: boolean; isDone?: () => void }) {
  const l: (Spot | 'outside')[] = ['center', ...(loc === SCHOOL ? ['school' as const] : []), 'house', 'shop', 'office', 'outside']; return <div className="which" role="group" aria-label={tr('What place is this?@@door')}>{l.map(k => <button key={k} onClick={() => { play.tick(); learns(map, k); isDone?.() }}>{k === 'outside' ? (doubt ? tr('A road') : tr('Outdoors')) : SPOT_NAMES[k]}</button>)}</div>
}
export function Interior({ t, where }: { t: Theater; where: Where | null }) {
  const p = useLive(d => d.journey), s = useJournal(), network = s.images, heal = useDirector(r => r.heal), type = where?.type ?? null, spot: Spot = type ?? 'house', city = where ? place(where.loc).n : '', narrow = innerWidth / innerHeight < 0.8
  // without a connected game, the notebook's team walks in
  const team = useMemo<{ pid: number; id: number; name: string; hp: number; hpMax: number; real?: Creature }[]>(() => (p ? p.team.filter(c => !c.egg).map(c => ({ pid: c.pid, id: c.id, name: nicknameOf(c), hp: c.hp, hpMax: c.hpMax, real: c })) : s.team.map((c, i) => ({ pid: i, id: c.id, name: species(c.id).n, hp: 1, hpMax: 1 }))), [p, s.team])
  const who = team.map(c => c.pid + ':' + c.id).join(), actors = useRef<Actor[]>([]), sq = useRef(team); sq.current = team
  const [voice, setVoice] = useState(''), [bars, setBars] = useState<Record<number, number> | null>(null), [change, setChange] = useState(false), [vitrine, setVitrine] = useState(0), [lesson, setLesson] = useState(0), [number, setNumber] = useState(0), taken = useRef(false)
  const name = useCallback((i: number) => sq.current[i % Math.max(1, sq.current.length)]?.name ?? tr('A partner'), [])

  // the entrance: the player from the door, then the partners one at a time
  useEffect(() => {
    let gone = false; t.gone(); t.clearing(0, 0); actors.current = []; const points = spot === 'musical' ? STAGE.map(([x, z]) => [x * (narrow ? 0.5 : 1), z]) : narrow ? NARROWS : WIDES
    t.onTap = a => { t.party(a); heading(a.id); play.tick() }
    void (async () => {
      await new Promise(ok => setTimeout(ok, 40)); if (gone) return // the room is put together right after
      const v = t.furnishing?.view ?? { d: 9.6, h: 2.5, my: 1.5 }, [X, Z] = t.furnishing?.spot ?? [-1.3 * (narrow ? 0.6 : 1), 1.5]; t.frame({ d: v.d * (narrow ? 1.16 : 1) + 1.6, h: v.h + 0.5, my: v.my, x: 0, mx: 0 }, true); t.frame({ d: v.d * (narrow ? 1.16 : 1), h: v.h })
      const me = t.guest(s.hero ?? 'm', X + 0.9, 5.2, Math.PI), here = sq.current.slice(0, COUNTS[spot] ?? 3), arrives = t.stroll(me, X, Z, spot === 'musical' ? 1 : 0.45)
      await t.pauseFor(0.7); for (const [i, c] of here.entries()) { if (gone) return; const a = await t.enter(c.id, { network, x: points[i][0], z: points[i][1], tall: t.indoorHeight(c.id) * (narrow ? 0.86 : 1), mode: 'leap' }); if (gone) { t.remove(a); return } actors.current.push(a); await t.pauseFor(0.14) }
      await arrives; if (gone) return; me.greeting = 1.5; t.residents[0] && (t.residents[0].greeting = 1.8)
    })(); return () => { gone = true; t.gone(); t.onTap = null; actors.current = [] }
  }, [t, who, network, spot, s.hero]) // eslint-disable-line react-hooks/exhaustive-deps

  // healings, when they really happen
  useEffect(() => {
    if (!heal || heal.n <= view || Date.now() - heal.t > 9000 || spot !== 'center') return; view = heal.n; let gone = false; setBars(heal.before); taken.current = true; useDirector.setState({ heals: true }); setVoice(heal.discovered ? tr('Of course: it’s {0}’s Pokémon Center! I’ll make a note.', city) : tr('The nurse is on it…'))
    const end = () => { taken.current = false; useDirector.setState({ heals: false }) }
    void (async () => { for (let i = 0; i < 24 && !gone && actors.current.length < Math.min(6, sq.current.length); i++) await new Promise(ok => setTimeout(ok, 250)); if (gone) return
      await t.healAll(actors.current, { pose: i => play.pose(i), works: () => { play.heal(); if (!gone) { setVoice(tr('Just a moment more…')); setBars(null) } }, end: play.healedOnes, outside: i => { if (i < 2) heading(sq.current[i]?.id) } }); if (gone) return; setVoice(tr('Here they are, in top shape!')); end() })()
    return () => { gone = true; end() }
  }, [heal, t, spot]) // eslint-disable-line react-hooks/exhaustive-deps

  // now and then something silly happens
  useEffect(() => {
    let i = Math.floor(Math.random() * 6); const g = setInterval(() => { if (document.hidden || taken.current || !sq.current.length) return; const l = SKITS[spot], a = i % sq.current.length, b = (a + 1) % sq.current.length, rightOnes = sq.current.length > 1 ? l : l.filter(x => !x.includes('{b}')); setVoice(rightOnes[i % rightOnes.length].replaceAll('{a}', name(a)).replaceAll('{b}', name(b))); const x = actors.current[a]; if (x) t.party(x, ['#ffffff', '#ffe9a8'], 8); const q = t.residents[i % Math.max(1, t.residents.length)]; if (q) q.greeting = 1.4; i++ }, 9000); return () => clearInterval(g)
  }, [t, spot, name])
  // the stage dances, the train comes and goes, the guided tour moves on
  useEffect(() => { if (spot !== 'musical' || s.calm) return; let n = 0; const g = setInterval(() => { if (document.hidden) return; actors.current.forEach((a, i) => { const f = (n + i) % 2; t.act(0.42, k => { a.p.raise = a.base + Math.sin(k * Math.PI) * (f ? 0.34 : 0.1); a.p.fold = Math.sin(k * Math.PI) * (f ? 0.16 : -0.16) }, () => { a.p.fold = 0 }) }); if (n++ % 8 === 7) actors.current.forEach(a => { a.p.mirror *= -1 }) }, 460); return () => clearInterval(g) }, [t, spot, s.calm])
  useEffect(() => { if (!number) return; if (spot === 'musical') { play.stop(); actors.current.forEach((a, i) => t.act(0.8, k => { a.p.mirror = Math.cos(k * Math.PI * 4 + i * 0.3) || 0.01; a.p.raise = a.base + Math.sin(k * Math.PI) * 0.9 }, () => { a.p.mirror = 1; t.party(a, ['#ffd34d', '#ff8fb0', '#8fd0ff'], 22) })) }
    if (spot === 'metro') { const m = t.furnishing?.train; if (!m) return; play.train(); t.act(2, k => m(1 + k * k), () => { m(0); setTimeout(() => play.train(), 300); t.act(3, k => m(1 - (1 - k) ** 3)) }) } }, [number]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const m = t.furnishing?.show?.[vitrine]; if (spot === 'museum' && m) t.frame({ x: m.x * (narrow ? 0.9 : 1), mx: m.mx, my: m.my, d: m.d * (narrow ? 1.15 : 1), h: m.h }) }, [vitrine]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { t.furnishing?.blackboard?.(lesson) }, [lesson, t, spot])

  if (!where) return null
  const battered = team.filter(c => c.hp < c.hpMax).length, firstVoice = !type ? tr('A new door, in {0}.', city) : spot === 'center' ? (battered ? tr('{0} healing. Talk to the nurse: we’ll watch from here.', battered === 1 ? tr('One of yours needs') : battered + tr(' of yours need')) : tr('They’re all perfectly fine. You can also just rest.')) : spot === 'gym' ? '' : spot === 'museum' ? '' : name(0) + tr(' looks around.')
  return <div className="director inside" aria-live="polite">
    {spot === 'gym' ? <Gym loc={where.loc} team={team} voice={voice} /> : spot === 'museum' ? <><h2>{VITRINES[vitrine].n}</h2><p>{VITRINES[vitrine].t}</p>{voice && <p className="whisper">{voice}</p>}</> : spot === 'school' ? <><h2>{tr('Today’s lesson: ')}{LESSONS[lesson].n}</h2><p>{LESSONS[lesson].t}</p>{voice && <p className="whisper">{voice}</p>}</> : <p className="voice">{voice || firstVoice}</p>}
    {spot === 'center' && team.length > 0 && <ul className="in-heal">{team.map(c => { const v = bars?.[c.pid] ?? (c.hpMax ? c.hp / c.hpMax : 1); return <li key={c.pid}><Portrait id={c.id} mode="liveScene" shiny={c.real?.shiny} /><span><b>{c.name}</b><span className="hp"><i style={{ transform: `scaleX(${v})` }} className={v < 0.2 ? 'bitOf' : v < 0.5 ? 'destination' : ''} /></span></span></li> })}</ul>}
    {(!type || change) && <><p>{type ? tr('What place is it, then?') : tr('I don’t know what place this is yet. If you tell me, I’ll remember. I recognize Pokémon Centers by myself, the first time your team gets healed.')}</p><Which map={where.map} loc={where.loc} doubt={where.doubt} isDone={() => setChange(false)} /></>}
    {spot === 'museum' && <div className="choices">{VITRINES.map((x, i) => <button key={x.n} className={i === vitrine ? 'primary' : ''} aria-pressed={i === vitrine} onClick={() => { play.tick(); setVitrine(i) }}>{x.n}</button>)}</div>}
    {spot === 'school' && <div className="choices">{LESSONS.map((x, i) => <button key={x.n} className={i === lesson ? 'primary' : ''} aria-pressed={i === lesson} onClick={() => { play.tick(); setLesson(i); const q = t.residents[0]; if (q) q.greeting = 1.2 }}>{x.n}</button>)}</div>}
    {spot === 'musical' && <div className="choices"><button className="primary" onClick={() => setNumber(number + 1)}>{tr('Grand finale!')}</button></div>}
    {spot === 'metro' && <div className="choices"><button className="primary" onClick={() => setNumber(number + 1)}>{tr('Wait for the next train')}</button></div>}
    {type && !where.certain && !change && <button className="text amend" onClick={() => setChange(true)}>{tr('It isn’t ')}{type === 'gym' ? tr('the Gym') : type === 'house' ? tr('a house') : type === 'school' ? tr('the school') : type === 'shop' ? tr('a shop') : type === 'office' ? tr('an office') : tr('the Pokémon Center')}?</button>}
  </div>
}

/** Before the challenge: who is there, what the hall is like, and which of yours does best. */
function Gym({ loc, team, voice }: { loc: string; team: { pid: number; id: number; name: string; real?: Creature }[]; voice: string }) {
  const s = useJournal(), sf = leaderOf(loc, s.starter), goTo = useView(v => v.goTo), isKnown = !!sf && s.m >= sf.m, won = wonHere(sf, s.m, s.wins)
  const readyOnes = useMemo(() => { if (!sf || !isKnown || won) return []; const him = teamOf(sf.id).map(([id, level, moves]) => ({ id, level, moves })); return team.map(c => { const level = c.real?.level ?? s.team.find(x => x.id === c.id)?.level ?? 20, me = { id: c.id, level, moves: c.real?.moves.length ? c.real.moves : suggestedMoves(c.id, level), st: c.real?.st }; return { c, v: him.reduce((q, n) => q + Math.min(120, bestMove(me, n).d) - 0.7 * Math.min(120, bestMove(n, me).d), 0) / him.length } }).sort((a, b) => b.v - a.v).slice(0, 3) }, [sf, isKnown, won, team, s.team])
  const [asked, setAsked] = useState(false), [hint, setHint] = useState(false); if (!sf || !isKnown) return <><Route loc={loc} sf={sf} isKnown={false} /><p className="voice">{voice || tr('The stands are full. You’ll find out the rest by stepping onto the field.')}</p></>
  return <><div className="name-liveScene"><h2>{sf.name}</h2><Type t={sf.type} /><span>{sf.role.split(' · ')[0]}</span></div><Route loc={loc} sf={sf} isKnown />
    {won ? <p>{tr('You’ve already won the ')}{sf.reward!.split(' e ')[0]}{tr(' here. The crowd remembers!')}</p> : <>{sf.hall && hint && <p>{sf.hall}</p>}<div className="choices">{sf.hall && !hint && <AskJuniper act={() => setHint(true)} text={tr('Ask for a hint about the puzzle')} />}{readyOnes.length > 0 && !asked && <AskJuniper act={() => setAsked(true)} text={tr('Ask Juniper who to bring')} />}</div>{readyOnes.length > 0 && asked && <div className="readyOnes"><span>{tr('I’d bring:')}</span>{readyOnes.map(({ c }) => <span key={c.pid}><Portrait id={c.id} mode="liveScene" shiny={c.real?.shiny} />{c.name}</span>)}</div>}</>}
    {voice && <p className="whisper">{voice}</p>}
    {!won && <div className="choices"><button className="primary" onClick={() => goTo({ liveScene: { mode: 'battle', challenge: sf.id } })}>{tr('Try the battle')}</button><button onClick={() => goTo({ liveScene: null, section: 'challenges', challenge: sf.id })}>{tr('How to prepare')}</button></div>}</>
}
