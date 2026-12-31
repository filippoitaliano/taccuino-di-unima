// Live: the direction of the scenes at eye level.
import { num, tr } from '../i18n'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { LiveScene as Theater, biomeOf, type Actor, type Scenario } from '../world/stage'
import type { Sheet } from '../world/puppets'
import { STOPS } from '../data/stops'
import { place } from '../data/places'
import { gymLeader, atStake, CHALLENGES, teamOf, type Challenge } from '../data/challenges'
import { MOVES, species, type Resident } from '../lib/gamedata'
import { captureScene, type Fighter } from '../lib/battle'
import { simulate, type GameEvent } from '../lib/duel'
import { urlCry } from '../lib/images'
import { useJournal, useSky, useView, type LiveScene as Choice } from '../lib/state'
import { WEATHER_NAMES, DAYTIME_NAMES, SEASONS, weatherOf } from '../lib/time'
import { play } from '../lib/sounds'
import { asDouble, useLive } from '../lib/live'
import { Portrait, Type, TINTS } from './base'
import { Sphere } from './ball'
import { leaderOf, Interior } from './Interior'
import { whereIs, SPOT_NAMES, useBuildings, type Where } from '../lib/buildings'
import { Bust } from './Juniper'
import { AskJuniper } from './AskJuniper'
import { lookOf } from '../data/challengers'
import type { Figure } from '../world/people'
import { captured, close, reveal, useDirector } from './director'
import { whoAppears } from './appears'
import { Word, Tiles, Orb, usePanels } from './Anime'
import { beats, snapshot, type Beat, type Champion, type Photo } from '../lib/narration'
import { useAuto } from '../lib/auto'
import { progressOf, gymKey, useGyms } from '../lib/gym'
import { ballPer, nicknameOf, bestHits } from '../lib/advice'
import { effectiveness } from '../lib/battle'
import { ITEMS } from '../lib/bag'
import { TYPE_NAMES } from '../lib/gamedata'

const heading = (id: number) => { const s = useJournal.getState(); if (s.images && s.audio) { const a = new Audio(urlCry(id)); a.volume = 0.35; a.play().catch(() => {}) } }
export default function LiveScene({ choice }: { choice: Choice }) {
  const canvas = useRef<HTMLCanvasElement>(null), [t, setT] = useState<Theater | null>(null), [without, setWithout] = useState(false), goTo = useView(v => v.goTo), calm = useJournal(s => s.calm), effects = useJournal(s => s.effects), time = useSky()
  const learned = useBuildings(e => e.learned), inside = choice.mode === 'interior' ? whereIs(choice.map, learned) : null, indoors = useDirector(r => r.spot), room = inside ?? (choice.mode === 'live' && indoors && !indoors.doubt ? indoors : null) // the battle is in the building you are in
  const downHere = useLive(d => d.place), loc = inside ? inside.loc : choice.mode === 'encounter' || choice.mode === 'group' ? choice.loc : choice.mode === 'battle' ? CHALLENGES.find(x => x.id === choice.challenge)!.place : (choice.mode === 'live' || choice.mode === 'evolve') && downHere ? downHere : STOPS[useJournal.getState().m].place, l = place(loc)
  const manual = useJournal(s => s.weather), weather = manual ?? weatherOf(loc, time.season, time.now)
  useEffect(() => { let w: Theater; try { w = new Theater(canvas.current!, calm, effects) } catch { setWithout(true); return } w.measure(); w.onThunder = play.thunder; const ro = new ResizeObserver(() => w.measure()); ro.observe(canvas.current!.parentElement!); if (import.meta.env.DEV) Object.assign(window, { __live: w }); setT(w); return () => { ro.disconnect(); w.close(); setT(null) } }, [calm, effects])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') goTo({ liveScene: null }) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [goTo])
  const inBattle = useLive(d => !!d.battle), rival = useDirector(r => (inBattle || r.busy ? r.rival : null)), sf = choice.mode === 'battle' ? CHALLENGES.find(x => x.id === choice.challenge)! : choice.mode === 'live' ? rival : null
  const sp = room?.type === 'gym' ? leaderOf(loc, useJournal.getState().starter) : null, arena = !!sp || (!!sf && gymLeader(sf)) // rivals challenge you wherever they are, not in a gym
  const scenarioNow: Scenario = { biome: arena ? 'gym' : biomeOf(l), loc, spot: arena ? 'gym' : room ? room.type ?? 'house' : undefined, battle: !inside, leader: choice.mode === 'live' && inBattle && arena && !!sf, type: (sp ?? sf)?.type, season: time.season, daytime: time.daytime, weather, seed: [...loc].reduce((a, c) => a + c.charCodeAt(0), 0) }
  const key = [scenarioNow.biome, scenarioNow.type, scenarioNow.season, scenarioNow.daytime, scenarioNow.weather, scenarioNow.seed, scenarioNow.spot, scenarioNow.battle, scenarioNow.leader].join()
  useEffect(() => { t?.prepare(scenarioNow) }, [t, key]) // eslint-disable-line react-hooks/exhaustive-deps
  const house = useRef<HTMLDivElement>(null); useEffect(() => { if (!t || !house.current) return; const ro = new ResizeObserver(() => { const h = house.current?.querySelector<HTMLElement>('.director')?.offsetHeight ?? 0; t.margin = h; house.current?.style.setProperty('--director', h + 'px') }), mo = new MutationObserver(() => { const e = house.current?.querySelector('.director'); if (e) ro.observe(e) }); mo.observe(house.current, { childList: true, subtree: true }); const e = house.current.querySelector('.director'); if (e) ro.observe(e); return () => { ro.disconnect(); mo.disconnect() } }, [t])
  const snap = async () => { const b = await t!.photo(); if (!b) return; play.sheet(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `unima-${loc}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
  return <div className="liveStage" ref={house} role="dialog" aria-modal="true" aria-label={tr('Live: ') + l.n}><div className="stageBox"><canvas ref={canvas} aria-hidden /></div>
    <header>{choice.mode === 'live' && <WhoIsAhead loc={l.n} room={room} />}<div className="plate signboard"><b>{sf && choice.mode !== 'live' ? sf.name : room ? (room.type ? SPOT_NAMES[room.type] : tr('A new place')) : l.n}</b><span>{room ? l.n + ' · ' : ''}{SEASONS[time.season]}, {DAYTIME_NAMES[time.daytime].toLowerCase()}, {WEATHER_NAMES[weather].toLowerCase()}</span></div><div className="controlBar"><button onClick={snap} disabled={!t} aria-label={tr('Take a photo')}><svg viewBox="0 0 20 20" aria-hidden><path d="M2 6h4l1.5-2h5L14 6h4v10H2z" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="10" cy="11" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg></button><button autoFocus onClick={() => goTo({ liveScene: null })} aria-label={tr('Leave the scene')}>✕</button></div></header>
    {choice.mode === 'live' && choice.alone && !calm && <i className="flash" aria-hidden />}{without && <div className="director"><p>{tr('This device can’t show scenes in 3D.')}</p></div>}
    {t && (choice.mode === 'encounter' ? <Encounter t={t} loc={choice.loc} /> : choice.mode === 'evolve' ? <Evolve t={t} {...choice} /> : choice.mode === 'real' ? <Real t={t} id={choice.id} /> : choice.mode === 'group' ? <Group t={t} /> : choice.mode === 'live' ? <Live t={t} /> : choice.mode === 'interior' ? <Interior t={t} where={inside} key={inside?.type ?? 'fresh'} /> : <Battle t={t} challenge={choice.challenge} />)}
  </div>
}

function Encounter({ t, loc }: { t: Theater; loc: string }) {
  const s = useJournal(), m = useM2(), { season } = useSky(), goTo = useView(v => v.goTo), [who, setWho] = useState<(Resident & { level: number }) | null>(null), [hp, setHp] = useState(1), [phase, setPhase] = useState<'search' | 'ecco' | 'throwing' | 'caughtIt'>('search'), [said, setSaid] = useState(''), actorRef = useRef<Actor | null>(null), turn = useRef(0)
  const folk = whoAppears(loc, m, season), total = folk.reduce((a, x) => a + x.weight, 0), sea = biomeOf(place(loc)) === 'sea'
  const search = useCallback(async () => {
    const g = ++turn.current, w = whoAppears(loc, m, season), sum = w.reduce((a, x) => a + x.weight, 0); if (!w.length) return
    let r = Math.random() * sum, x = w[0]; for (const q of w) if ((r -= q.weight) < 0) { x = q; break }
    t.gone(); actorRef.current = null; setWho(null); setHp(1); setSaid(''); setPhase('search'); t.clearing(1.5, 0); t.frame({ d: 8, h: 1.35, my: 1.1, x: 0, mx: 0 }); t.turnAround(0)
    const pr = import('../world/puppets').then(p => p.takeSheet(x.id, useJournal.getState().images))
    for (const px of [-2.4 + Math.random(), 1.8 - Math.random(), 0]) { play.rustling(); t.act(0.8, k => t.rustling(px, 0, Math.sin(k * Math.PI))); await t.pauseFor(0.62); if (g !== turn.current) return }
    await pr; if (g !== turn.current) return
    const a = await t.enter(x.id, { network: useJournal.getState().images, mode: 'leap' }); if (g !== turn.current) { t.remove(a); return }
    actorRef.current = a; t.clearing(0.55 + a.p.tall * a.p.f.aspectRatio * 0.42, 1); const H = a.p.tall + a.base; t.frame({ d: Math.max(5.2, H * 2.9), h: 0.95 + H * 0.2, my: H * 0.5 }); play.leap(); heading(x.id)
    setWho({ ...x, level: x.a + Math.floor(Math.random() * (x.b - x.a + 1)) }); setPhase('ecco'); const st = useJournal.getState(); if (!st.seen[x.id]) st.set({ seen: { ...st.seen, [x.id]: 1 } })
  }, [t, loc, m, season])
  useEffect(() => { void search(); return () => { turn.current++; t.gone() } }, [search, t])
  if (!folk.length) return <div className="director"><p>{tr('There are no wild Pokémon to meet here, for now.')}</p></div>
  const d = who && species(who.id), p = d ? captureScene(d.c, hp, 1, 1) : 0
  const throwIt = async () => { const a = actorRef.current; if (!a || !d) return; const g = turn.current; setPhase('throwing'); setSaid(tr('Go…')); const q = Math.pow(p, 1 / 3); let n = 0; while (n < 3 && Math.random() < q) n++; const ok = n === 3
    await t.throwIt(a, ok ? 3 : n, ok, k => play[k]()); if (g !== turn.current) return; if (ok) { setPhase('caughtIt'); setSaid('') } else { setPhase('ecco'); setSaid([tr('It broke free right away!'), tr('One wobble and it’s off!'), tr('So close!')][n]) } }
  const strike = async () => { const a = actorRef.current; if (!a) return; setHp(x => Math.max(0.08, x * 0.5)); play.hit(); t.burst(0, a.p.tall * 0.5, 0.2, ['#ffffff', '#ffd34d'], 26, 4); t.act(0.4, k => { a.p.g.position.x = Math.sin(k * 40) * 0.12 * (1 - k); a.p.white = Math.max(0, 0.9 - k * 3) }, () => { a.p.g.position.x = 0; a.p.white = 0 }) }
  return <div className="director" aria-live="polite">{!who || !d ? <p className="voice">{sea ? tr('Something ripples the water…') : ['cave', 'crystals', 'ruin', 'tower'].includes(biomeOf(place(loc))) ? tr('A shadow moves…') : tr('Something moves in the grass…')}</p> : phase === 'caughtIt' ? <><h2>{d.n}{tr(', caught!')}</h2><p>{tr('This is just for fun. If you caught it in your game too, mark it.')}</p><div className="choices">{!s.caught[who.id] && <button className="primary" onClick={() => { play.open(); s.toggle('caught', who.id) }}>{tr('Mark as caught')}</button>}<button onClick={() => void search()}>{tr('Search again')}</button></div></> : <>
    <div className="name-liveScene"><h2>{d.n}</h2><div className="types">{d.t.map(x => <Type key={x} t={x} />)}</div><span>{tr('Lv. ')}{who.level}</span><span>{Math.max(1, Math.round((who.weight / total) * 100))}{tr('% of encounters here')}</span>{s.caught[who.id] && <span>{tr('Already caught')}</span>}</div>
    <div className="hp" role="meter" aria-label={tr('Health points')} aria-valuenow={Math.round(hp * 100)}><i style={{ transform: `scaleX(${hp})` }} className={hp < 0.25 ? 'bitOf' : hp < 0.5 ? 'destination' : ''} /></div>
    <p>{said || tr('With a normal Ball you have a {0}% chance.', Math.max(1, Math.round(p * 100)))}</p>
    <div className="choices"><button className="primary" disabled={phase !== 'ecco'} onClick={() => void throwIt()}>{tr('Throw')}</button><button disabled={phase !== 'ecco' || hp <= 0.1} onClick={() => void strike()}>{tr('Weaken')}</button><button disabled={phase === 'throwing'} onClick={() => void search()}>{tr('Search again')}</button><button disabled={phase === 'throwing'} onClick={() => goTo({ liveScene: null, section: 'pokedex', pkmn: who.id })}>{tr('Open page')}</button></div></>}</div>
}
type Plates = { mine: (Champion | null)[]; foe: (Champion | null)[] }
const EMPTY_ONES: Plates = { mine: [null, null], foe: [null, null] }
const Plate = ({ n, mine, name, hit, two }: { n: { id: number; hp: number; hpMax: number; level: number }; mine: boolean; name: string; hit?: boolean; /** in a double battle: 1 the first, 2 the second */ two?: number }) => { const v = n.hpMax ? n.hp / n.hpMax : 0; return <div className={'plate state ' + (mine ? 'mine' : 'theirs') + (hit ? ' hit' : '') + (two ? ' in-two' + (two > 1 ? ' second' : '') : '')} style={{ borderColor: TINTS[species(n.id).t[0]], '--foe': TINTS[species(n.id).t[0]] } as CSSProperties}><b>{name}</b><small>{tr('Lv. ')}{n.level}</small><div className="hp"><i style={{ transform: `scaleX(${v})` }} className={v < 0.2 ? 'bitOf' : v < 0.5 ? 'destination' : ''} /></div>{mine && <span className="numbers">{n.hp}/{n.hpMax}</span>}</div> }
/** Who you are battling, said clearly for the whole battle: gym leader, trainer, rival or wild. */
function WhoIsAhead({ loc, room }: { loc: string; room: Where | null }) {
  const L = useLive(d => !!d.battle), { rival, wild, busy } = useDirector(), journey = useJournal(s => s.journey), winsCount = useGyms(p => (room ? progressOf(p.byGym, gymKey(journey, room.loc)).winsCount : 0)); if (!L && !busy) return null
  const leader = gymLeader(rival), in_ = room?.type === 'gym'
  return <div className={'opposing' + (leader ? ' leader' : rival ? ' rivalry' : wild ? ' wild' : '')} style={{ '--c': rival ? TINTS[rival.type] : undefined } as CSSProperties}><b>{rival ? rival.name : wild ? tr('Wild Pokémon@@one') : in_ ? tr('Gym Trainer') : room?.type === 'school' ? tr('Classroom challenge') : tr('Trainer@@m')}</b><span>{leader ? tr('Gym Leader · at stake: {0}', atStake(rival!)) : rival ? rival.role.split(' · ')[0] : in_ ? tr('Challenge no. {0} before the Leader', winsCount + (L ? 1 : 0) || 1) : wild ? tr('Lives around here · {0}', loc) : tr('Your eyes met')}</span></div>
}
/** The real battle, while it happens on the 3DS. When there is none, the first of the team strolls in the place you are in. */
function Live({ t }: { t: Theater }) {
  const p = useLive(d => d.journey), trueOne = useLive(d => d.battle), here = useLive(d => d.place), state = useLive(d => d.state), network = useJournal(s => s.images), hero = useJournal(s => s.hero), calm = useJournal(s => s.calm), anime = useAuto(a => a.anime) && !calm, str = innerWidth / innerHeight < 0.8, X = str ? 1.2 : 1.95
  const wild = useDirector(r => r.wild), rival = useDirector(r => r.rival), revealed = useDirector(r => r.revealed), spot = useDirector(r => r.spot)
  // the battle stays on stage for a moment even after the end, to tell how it went
  const [L, setL] = useState(trueOne), [isOn, setIsOn] = useState(!!trueOne), [turn, setTurn] = useState(0); if (trueOne && trueOne !== L) setL(trueOne); if (!!trueOne !== isOn) { setIsOn(!!trueOne); if (trueOne) setTurn(turn + 1) }
  const first = p?.team.find(c => !c.egg && c.hp > 0), friendly = !!L?.friendly, person = !!L && !wild, { q, show, remove } = usePanels()
  const call = (c: Champion) => { const v = useLive.getState().journey?.team ?? []; return (v.find(x => x.id === c.id && x.hpMax === c.hpMax) ?? v.find(x => x.id === c.id))?.name || species(c.id).n }
  // what is seen now: it follows the scene, not the data, so the bar goes down when the hit lands
  const [hud, setHud] = useState<Plates>(EMPTY_ONES), [hit, setHit] = useState<string | null>(null), [ko, setKo] = useState<string | null>(null), [voice, setVoice] = useState('')
  const mine = useRef<(Actor | null)[]>([null, null]), foe = useRef<(Actor | null)[]>([null, null]), isDouble = !!L?.isDouble, inTwo = useRef(isDouble), touch = useRef({ mine: 0, foe: 0 }), who = useRef<{ him: Figure; me: Figure } | null>(null), photo = useRef<Photo | null>(null), tail = useRef<Beat[]>([]), running = useRef<Promise<void> | null>(null), turnNo = useRef(0), seen = useRef(new Set<string>())
  const put = (k: 'mine' | 'foe', i: number, c: Champion | null) => setHud(h => ({ ...h, [k]: h[k].map((x, j) => (j === i ? c : x)) })), firstAlive = (r: { current: (Actor | null)[] }) => r.current.find(Boolean) ?? null
  /** Everyone's spot: face to face, or two against two in a staircase. */
  const SLOT = (m: boolean, i: number): [number, number] => (!inTwo.current ? (m ? [-X, 1.1] : [X, -1.6]) : m ? (str ? [[-0.55, 1.5], [-1.95, 0.5]] : [[-1.35, 1.5], [-3.25, 0.55]])[i] : (str ? [[0.5, -1.3], [1.95, -2.3]] : [[1.2, -1.3], [3.2, -2.1]])[i]) as [number, number]
  const base = useCallback((battle: boolean) => t.frame(battle && inTwo.current ? { d: str ? 13.4 : 11, h: 2.5, my: str ? 1.7 : 1.15, x: 0, mx: 0 } : battle ? { d: str ? 12 : 9.6, h: 2.1, my: str ? 0.6 : 1.15, x: 0, mx: 0 } : { d: str ? 8 : 6.6, h: 1.4, my: str ? 0.4 : 0.9, x: 0, mx: 0 }), [t, str])
  // the curtain opens; when it closes, everything still in the queue lapses
  useEffect(() => { t.gone(); t.clearing(L ? 4.6 : 1.2, L ? 0.7 : 1); base(!!L); return () => { turnNo.current++; tail.current = []; running.current = null; photo.current = null; seen.current.clear(); t.gone(); remove(); setKo(null); setHud(EMPTY_ONES); mine.current = [null, null]; foe.current = [null, null]; who.current = null } }, [t, !L, turn, network]) // eslint-disable-line react-hooks/exhaustive-deps

  // the challenger arrives in person; when sending someone out they take a step back
  const HIM = isDouble ? (str ? [2.7, -4.3] : [4.5, -4]) : str ? [2.3, -3.3] : [3.75, -3.2], ME = isDouble ? (str ? [-2.5, -0.9] : [-4.7, -0.5]) : str ? [-1.75, 0.2] : [-3.7, 0.5]
  useEffect(() => { if (!person || !L) return; const n = L.foe[0], already = useDirector.getState().revealed, a = already ? HIM : [str ? 0.75 : 1.25, -1.5], b = already ? ME : [str ? -0.85 : -1.6, 1], f = t.guest(lookOf(rival?.id ?? null, (n?.id ?? 0) + (n?.level ?? 0) * 3), already ? a[0] : a[0] + 2.4, already ? a[1] : a[1] - 1.6, -0.45), g = t.guest(hero ?? 'm', already ? b[0] : b[0] - 1.8, already ? b[1] : b[1] + 1.4, Math.PI - 0.5); f.g.scale.setScalar(str ? 0.95 : 1.12); g.g.scale.setScalar(str ? 0.85 : 1); who.current = { him: f, me: g }
    let gone = false; if (!already) { play.open(); void t.stroll(f, a[0], a[1], -0.35).then(() => { f.greeting = 1.6 }); void t.stroll(g, b[0], b[1], Math.PI - 0.55); t.frame({ d: str ? 9.5 : 7.6, h: 1.7, my: str ? 0.5 : 1.05 })
      // the introduction, in cuts: the footsteps, the challenger's gaze, and the two face to face
      if (anime) void (async () => { const m = str ? 1.5 : 1.12, qx = str ? 0 : -0.95, qy = str ? 0 : 0.42 /* on wide screens the challenger stands to the right of the words */, stillOn = () => !gone && !useDirector.getState().revealed; t.shoot({ from: [a[0] + 2, 0.35, a[1] + 3.2 * m], a: [a[0] + 0.9, 0.45, a[1] + 2.9 * m], up: [a[0] + 1.1 + qx, 0.75 + qy, a[1] - 0.6], upTo: [a[0] + qx, 0.95 + qy, a[1]], roll: [-0.12, -0.05], dur: 1.7 }); await t.pauseFor(1.8); if (!stillOn()) return
        t.shoot({ from: [a[0] - 0.9, 1.15, a[1] + 3.6 * m], a: [a[0] - 0.35, 1.2, a[1] + 2.9 * m], up: [a[0] + qx * 0.8, 1.2 + qy, a[1]], roll: [0.09, 0.03], dur: 2.3 }); await t.pauseFor(2.3); if (!stillOn()) return
        t.shoot({ from: [b[0] - 1.3, 0.8, b[1] + 3.6 * m], a: [b[0] - 0.7, 1.15, b[1] + 3 * m], up: [a[0] * 0.55, 1, a[1]], roll: [-0.07, 0], dur: 2.4 }); await t.pauseFor(2.5); if (stillOn()) t.release(1) })() }
    return () => { gone = true; f.toss(); g.toss(); who.current = null } }, [t, person, turn, rival?.id, hero]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = who.current; if (!L || !revealed || !c) return; base(true); t.release(0.6); c.him.greeting = 0.7; void t.stroll(c.him, HIM[0], HIM[1], -0.6, 3.4); void t.stroll(c.me, ME[0], ME[1], Math.PI - 0.9, 3.4) }, [revealed, turn]) // eslint-disable-line react-hooks/exhaustive-deps
  // from two to four, even once the battle has begun: those already there move closer to make room
  useEffect(() => { inTwo.current = isDouble; if (!L || !revealed) return; base(true); for (const [m, r] of [[true, mine], [false, foe]] as const) r.current.forEach((a, i) => { if (!a) return; const x0 = a.x, z0 = a.z, [x, z] = SLOT(m, i); if (x === x0 && z === z0) return; t.act(0.5, k => { const e = k * k * (3 - 2 * k); a.x = x0 + (x - x0) * e; a.z = z0 + (z - z0) * e; a.p.g.position.set(a.x, 0, a.z) }) })
    const c = who.current; if (c) { void t.stroll(c.him, HIM[0], HIM[1], -0.6, 3.4); void t.stroll(c.me, ME[0], ME[1], Math.PI - 0.9, 3.4) } }, [isDouble]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── direction: one beat at a time ──
  const send = async (b: Extract<Beat, { k: 'enter' }>, quick: boolean, liveScene: () => boolean) => {
    const r = b.mine ? mine : foe, i = b.spot, m = str ? 1.35 : 1, [x, z] = SLOT(b.mine, i), tall = t.height(b.c.id) * (b.mine ? 0.82 : 1) * (inTwo.current ? 0.88 : 1), foes = b.mine && i > 0 && friendly, firsts = !photo.current?.foe.some(Boolean); if (r.current[i]) { t.remove(r.current[i]!); r.current[i] = null }
    setVoice(foes ? tr('{0} battles at your side!', species(b.c.id).n) : b.mine ? tr('Go, {0}!', call(b.c)) : wild ? (i ? tr('And there’s a {0} too!', species(b.c.id).n) : tr('A wild {0}!', species(b.c.id).n)) : i ? tr('And {0} too!', species(b.c.id).n) : rival ? tr('{0} sends out {1}!', rival.name, species(b.c.id).n) : tr('Here’s {0}!', species(b.c.id).n))
    if (!b.mine && who.current) who.current.him.greeting = 0.6; if (wild && !b.mine) play.rustling(); else play.throwIt()
    if (anime && !quick && !i && !(b.mine && firsts)) t.shoot(b.mine ? { from: [x - 1.6, 0.6, z + 4.2 * m], a: [x - 0.9, 0.7, z + 3.7 * m], up: [x + 0.4, 1.7, z], upTo: [x + 0.5, tall * 0.6, z], roll: [0.1, 0.03], dur: 1 } : { from: [x - 1.2, 0.5, z + Math.max(4, tall * 2.3) * m], a: [x - 0.3, 0.75, z + Math.max(3.5, tall * 1.95) * m], up: [x, 1.9, z], upTo: [x, tall * 0.52, z], roll: [-0.1, -0.02], dur: 1.1 }); else if (i) t.release(0.4)
    const a = await t.enter(b.c.id, { network, x, z, tall, pose: b.mine ? 'behind' : undefined, mode: wild && !b.mine ? 'leap' : 'cala' }); if (!liveScene()) { t.remove(a); return }
    const [x1, z1] = SLOT(b.mine, i); if (x1 !== x || z1 !== z) { a.x = x1; a.z = z1; a.p.g.position.set(x1, 0, z1) } // meanwhile it has become a double battle
    r.current[i] = a; put(b.mine ? 'mine' : 'foe', i, b.c); await t.pauseFor(quick ? 0.25 : 0.6); if (!liveScene()) return; heading(b.c.id); t.hits.wave(x1, z1, TINTS[species(b.c.id).t[0]], 2.4); await t.pauseFor(quick ? 0.1 : i || inTwo.current ? 0.35 : 0.75)
  }
  const strikes = async (b: Extract<Beat, { k: 'hit' }>, quick: boolean, liveScene: () => boolean) => {
    // in a double battle the 3DS says who was hit, not by whom: if there are two on the other side they take turns attacking, and the voice names no one
    const ka = b.mine ? 'mine' : 'foe', k = b.mine ? 'foe' : 'mine', A = (b.mine ? mine : foe).current, B = b.mine ? foe : mine, readyOnes = [0, 1].filter(i => A[i] && photo.current?.[ka][i]), whoTo = readyOnes.length > 1 ? touch.current[ka]++ % 2 : readyOnes[0] ?? 0, certain = readyOnes.length === 1
    const from = photo.current?.[ka][whoTo], a = A[whoTo], v = B.current[b.spot], ally = (m: boolean, i: number) => m && i > 0 && friendly, nA = from && (b.mine && !ally(true, whoTo) ? call(from) : species(from.id).n), nV = b.mine || ally(true, b.spot) ? species(b.c.id).n : call(b.c)
    const goesDown = () => { put(k, b.spot, b.c); setHit(k + b.spot); setTimeout(() => setHit(null), 400) }; if (!a || !v || !from) { goesDown(); if (b.ko && v) { B.current[b.spot] = null; await t.exhausted(v); if (liveScene()) put(k, b.spot, null) } return }
    const type = species(from.id).t[0], before = !seen.current.has(k + from.id), strong = b.ko || b.strength >= 0.4; seen.current.add(k + from.id)
    if (anime && !quick && certain && (strong || before)) { play.cut(); await Promise.all([show({ k: 'cut', mine: b.mine, id: from.id, name: nA! })]); if (!liveScene()) return }
    setVoice(!certain ? tr('{0} is hit!', nV) : b.mine ? tr('{0} attacks!', nA) : tr('{0} hits {1}!', nA, nV))
    await t.attachTo(a, v, type, b.strength, { cinematic: anime && !quick && (certain || b.ko), ko: b.ko, impact: () => { if (!liveScene()) return; goesDown(); if (b.strength > 0.35 || b.ko) play.crash(); else play.hit(); if (!anime) return; const [x, y] = t.where(v); void show({ k: 'impact', x, y, type, ko: b.ko, word: b.ko ? tr('KO!') : b.strength >= 0.5 ? tr('What a blow!') : b.strength >= 0.25 ? tr('Hit!') : undefined }); if (b.ko) { setKo(TINTS[type]); t.slowDown(0.22, 0.62); setTimeout(() => setKo(null), 620) } } }); if (!liveScene()) return
    if (b.ko) { B.current[b.spot] = null; await t.exhausted(v); if (!liveScene()) return; setVoice(b.mine ? tr('{0} fainted!', nV) : tr('{0} can’t go on.', nV)); if (!b.mine) play.no(); t.release(); await t.pauseFor(quick ? 0.1 : 0.7); if (liveScene()) put(k, b.spot, null) } else await t.pauseFor(quick ? 0.05 : 0.35)
  }
  const turnAround = () => { if (running.current) return; const me = turnNo.current, liveScene = () => me === turnNo.current
    running.current = (async () => { while (liveScene() && tail.current.length) { const b = tail.current.shift()!, quick = tail.current.length > (inTwo.current ? 4 : 2) // if the game is already further ahead, the scene hurries up
      try { if (b.k === 'enter') await send(b, quick, liveScene); else if (b.k === 'hit') await strikes(b, quick, liveScene); else if (b.k === 'esce') { const r = b.mine ? mine : foe, a = r.current[b.spot]; if (a) t.remove(a); r.current[b.spot] = null; put(b.mine ? 'mine' : 'foe', b.spot, null) }
        else { put(b.mine ? 'mine' : 'foe', b.spot, b.c); const a = (b.mine ? mine : foe).current[b.spot]; if (b.k === 'levelUp') { setVoice(tr('{0} grew to level {1}!', call(b.c), b.c.level)); play.stop(); if (a) { t.party(a, ['#ffd34d', '#ffffff', '#8fd0ff'], 40); t.hits.climbs(a.x, a.z, a.p.tall, ['#ffd34d', '#ffffff', '#ffb03a']) } } else { setVoice(tr('{0} regains strength.', b.mine ? call(b.c) : species(b.c.id).n)); play.pose(2); if (a) t.hits.climbs(a.x, a.z, a.p.tall) } await t.pauseFor(0.9) } } catch { /* a picture that does not arrive does not stop the battle */ } }
      if (liveScene()) running.current = null })() }
  useEffect(() => { if (!L || !revealed) return; const f = snapshot(L), v = beats(photo.current, f); photo.current = f; if (v.length) { tail.current.push(...v); turnAround() } }, [L, revealed, turn, t, network]) // eslint-disable-line react-hooks/exhaustive-deps
  // without a battle, the first of the team strolls here
  const kP = !L && first ? first.id : 0; useEffect(() => { if (!kP) return; let gone = false, a: Actor | null = null; void t.enter(kP, { network, x: 0, z: 0, tall: t.height(kP), mode: 'cala' }).then(x => { if (gone) t.remove(x); else a = x }); return () => { gone = true; if (a) t.remove(a) } }, [t, kP, network])
  // between one hit and the next the camera does not stand still: now and then it changes view, and glides slowly
  useEffect(() => { if (!L || !trueOne || !revealed || !anime) return; let i = 0; const g = setInterval(() => { if (document.hidden || running.current || !firstAlive(mine) || !firstAlive(foe)) return; const m = (str ? 1.4 : 1) * (inTwo.current ? 1.22 : 1), h = firstAlive(foe)!.p.tall, v = ([
      { from: [-3.1, 1.7, 5.6 * m], a: [-2.3, 1.45, 5 * m], up: [X * 0.6, 1.05, -1.2], roll: [0.04, 0.015] }, { from: [2.6, 0.45, 8.2 * m], a: [0.4, 0.6, 7.6 * m], up: [0, 1.15, -0.4], roll: [-0.05, -0.01] }, inTwo.current ? { from: [1.6, 1.9, 7.4 * m], a: [2.2, 1.6, 6.8 * m], up: [0.3, 1, -0.6], roll: [0.05, 0.02] } : { from: [X - 1.5, 0.8, -1.6 + Math.max(3.8, h * 2.2) * m], a: [X - 0.7, 0.95, -1.6 + Math.max(3.5, h * 2) * m], up: [X, h * 0.52, -1.6], roll: [0.05, 0.02] },
      ...(who.current ? [{ from: [HIM[0] - 1.6, 1.1, HIM[1] + 3.1 * m], a: [HIM[0] - 1.1, 1.15, HIM[1] + 2.6 * m], up: [HIM[0], 1.05, HIM[1]], roll: [-0.05, -0.02] }] : [])] as const)[i++ % (who.current ? 4 : 3)]
      t.shoot({ ...(v as unknown as { from: [number, number, number]; a: [number, number, number]; up: [number, number, number]; roll: [number, number] }), dur: 6.4 }); setTimeout(() => { if (!running.current) t.release(1.2) }, 5600) }, 9500); return () => clearInterval(g) }, [t, !L, !trueOne, revealed, anime, turn]) // eslint-disable-line react-hooks/exhaustive-deps

  // how it ended: caught, defeated or fled. First the telling is finished; then the scene takes its leave, and the recap arrives on the map
  useEffect(() => {
    useDirector.setState({ busy: !!L }); if (trueOne || !L) return
    let gone = false; const n = L.foe.find(x => x.hp > 0) ?? L.foe[0], rest = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms)), name = n ? species(n.id).n : '', fainted = !!p && p.team.some(c => !c.egg) && p.team.every(c => c.egg || !c.hp)
    void (async () => {
      await Promise.race([running.current ?? Promise.resolve(), rest(7000)]); if (gone) return; t.release()
      if (fainted) { setVoice(tr('The team can’t go on. At the Pokémon Center they’ll be back on their feet.')); await rest(2600) }
      else if (n && n.hp > 0) {
        for (let i = 0; i < 6 && !gone && !captured(n.id); i++) await rest(400) // the Pokédex and the team arrive a moment later
        if (gone) return; const which = foe.current.findIndex(x => x?.id === n.id), a = foe.current[which] ?? null
        if (captured(n.id)) { setVoice(tr('You throw the Ball…')); if (a) { foe.current[which] = null; if (anime) t.shoot({ from: [a.x - 1.5, 0.9, a.z + 6], a: [a.x - 0.5, 0.7, a.z + 4.4], up: [a.x, 1, a.z], roll: [0.06, 0], dur: 5 }); await Promise.race([t.throwIt(a, 3, true, k => play[k]()), rest(9000)]) } if (gone) return; setVoice(tr('Gotcha! {0} travels with you.', name)); await rest(1300) }
        else { setVoice(wild ? tr('{0} goes back into the grass.', name) : tr('The battle is over.')); if (a && wild) { foe.current[which] = null; play.rustling(); t.act(0.7, k => { a.p.g.position.x = a.x + k * k * 5; a.p.opaque(1 - k) }, () => t.remove(a)) } await rest(1500) }
      } else { const b = firstAlive(mine); setVoice(rival ? tr('You beat {0}!', rival.name) : tr('You won!')); play.open(); if (who.current) who.current.me.greeting = 2; if (b) { t.party(b); t.burst(b.x, 2, b.z, ['#ffd34d', '#ffffff', '#8fd0ff'], 60, 5) }
        const f = L.mine.find((x, i) => x.hp > 0 && !(i && friendly)) ?? L.mine[0] ?? first; if (anime && person && f) { await rest(450); if (gone) return; play.stop(); await show({ k: 'triumph', id: f.id, title: tr('Victory!'), name: leader ? atStake(rival!) + '!' : rival ? tr('{0} gives up', rival.name) : tr('Well done, {0}!', call(f as Champion)) }) } else await rest(2000) }
      if (gone) return; useDirector.setState({ busy: false }); close(); setL(null) // if the player had opened the scene, it stays open
    })(); return () => { gone = true }
  }, [trueOne, !L]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { useDirector.setState({ busy: false }) }, [])
  // in the grass you wait: now and then something moves
  useEffect(() => { if (L) return; const g = setInterval(() => { if (document.hidden) return; const x = (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.8), z = -1 + Math.random() * 1.6; play.rustling(); t.act(0.9, k => t.rustling(x, z, Math.sin(k * Math.PI))) }, 5200); return () => clearInterval(g) }, [t, !L]) // eslint-disable-line react-hooks/exhaustive-deps
  // the style holds for the whole scene, frame included
  const sign = useRef<HTMLElement>(null); useEffect(() => { const c = sign.current?.closest('.liveStage'); if (!c) return; c.classList.toggle('anime', anime && !!L); c.classList.toggle('instant', !!ko); return () => c.classList.remove('anime', 'instant') }, [anime, !L, ko])
  const leader = gymLeader(rival), introduce = person && !revealed && !!trueOne, inFront = L && revealed ? L.foe.filter(x => x.hp > 0) : [], askable = !!trueOne && revealed && !!(L?.uncertain || (L?.maybe && L.isDouble === undefined))
  return <><i className="alone" ref={sign} style={{ '--c': ko ?? undefined } as CSSProperties} aria-hidden /><Tiles q={q} />{introduce && <div className={'introduce' + (leader ? ' leader' : '')} key={turn} style={{ '--challenge': rival ? TINTS[rival.type] : '#d8432c' } as CSSProperties}><div>{anime && <Orb />}{leader && <span className="grade">{tr('Gym Leader')}</span>}<h2>{anime ? <Word t={rival ? rival.name : spot?.type === 'gym' ? tr('In the Gym') : spot?.type === 'school' ? tr('In class!') : tr('A challenge!')} c={rival ? TINTS[rival.type] : '#d8432c'} /> : rival ? rival.name : spot?.type === 'gym' ? tr('Gym challenge') : tr('A challenge!')}</h2><p>{leader ? tr('At stake: {0}', atStake(rival!)) : rival ? rival.role.split(' · ')[0] : spot?.type === 'gym' ? tr('Defends the Gym: the Leader is further in.') : tr('Someone’s eyes met yours.')}</p></div></div>}
    {L && (['foe', 'mine'] as const).flatMap(k => hud[k].map((c, i) => c && <Plate key={k + i} n={c} mine={k === 'mine'} name={k === 'mine' && !(i && friendly) ? call(c) : species(c.id).n} hit={hit === k + i} two={isDouble ? i + 1 : 0} />))}<div className="director" aria-live="polite"><p className="voice">{state !== 'game' ? tr('The 3DS isn’t responding. I’ll pick up as soon as it’s back.') : introduce ? tr('Who will they send out?') : L ? (revealed && voice) || (wild ? tr('Something is moving…') : tr('The battle has begun on your 3DS.')) : first ? tr('{0} walks with you.', first.name || species(first.id).n) : tr('Waiting for your team.')}</p>
    {introduce && <div className="choices"><button onClick={() => { play.tick(); reveal() }}>{tr('Already on the field')}</button></div>}
    {L ? <>{trueOne && inFront.length > 0 && p && <Suggestions who={inFront} p={p} loc={here} key={[inFront.map(x => x.id + ':' + x.level), turn, L.twins].join()} />}{askable && <div className="choices"><button className="text" onClick={() => { play.tick(); asDouble(!L.isDouble) }}>{L.isDouble ? tr('No, it’s not a double battle') : tr('Is it a double battle?')}</button></div>}</> : here && state === 'game' && <InTheGrass loc={here} />}</div></>
}
/** In battle nothing is suggested, as on the 3DS. But if you ask Juniper, she tells about weak points, moves and Balls. */
function Suggestions({ who, p, loc }: { who: Champion[]; p: NonNullable<ReturnType<typeof useLive.getState>['journey']>; loc: string | null }) {
  const { daytime } = useSky(), [asked, setAsked] = useState(false), [which, setWhich] = useState(0), n = who[which] ?? who[0], wild = useDirector(r => r.wild); if (!asked) return <AskJuniper act={() => setAsked(true)} />
  const d = species(n.id), fears = TYPE_NAMES.map((_, i) => ({ i, x: effectiveness(i, d.t) })).filter(x => x.x > 1).sort((a, b) => b.x - a.x), ideas = bestHits(n, p.team, 2), ball = wild && loc ? ballPer(n, p, loc, daytime) : null, b = ball?.v[0]
  return <div className="lesson"><span className="roundOne"><Bust u="happy" /></span><div>{who.length > 1 && <div className="choices" role="group" aria-label={tr('Against whom')}>{who.map((x, i) => <button key={i} aria-pressed={x === n} onClick={() => { play.tick(); setWhich(i) }}>{species(x.id).n}</button>)}</div>}<p>{ideas[0] ? tr('I’d try {0}: {1} {2}', nicknameOf(ideas[0].c), MOVES[ideas[0].move][0], ideas[0].hits === 1 ? tr('should be enough on its own.') : tr('knocks it out in {0} hits.', ideas[0].hits)) : tr('Against {0} you need patience: look at its weak spots.', d.n)}</p>
    <div className="pointers">{fears.length > 0 && <div><small>{tr('Fears')}</small><span className="types">{fears.slice(0, 5).map(x => <Type key={x.i} t={x.i} />)}</span></div>}
      {ideas.slice(1).map(x => <div key={x.c.pid}><small>{tr('Or ')}{nicknameOf(x.c)}</small><b>{MOVES[x.move][0]}</b><em>{x.hits === 1 ? tr('one hit') : tr('{0} hits', x.hits)}</em></div>)}
      {ball && <div className={ball.caughtIt ? '' : 'missing'}><small>{ball.caughtIt ? tr('You already have it') : tr('You don’t have it yet!')}</small>{b ? <><b><Sphere id={b.id} />{ITEMS[b.id]}</b><em>{Math.max(1, Math.round(b.p * 100))}%</em></> : <b>{tr('No Balls')}</b>}</div>}</div>
    <div className="choices"><button onClick={() => setAsked(false)}>{tr('Thanks, I’ve got this')}</button><button onClick={() => { useDirector.setState({ advice: true }); useView.getState().goTo({ liveScene: null, section: 'live' }) }}>{tr('All the advice')}</button></div></div></div>
}
/** In the grass: who may pop up here, right now, and who you are still missing. */
function InTheGrass({ loc }: { loc: string }) {
  const m = useM2(), { season } = useSky(), caught = useJournal(s => s.caught), goTo = useView(v => v.goTo), folk = place(loc).m <= m ? whoAppears(loc, m, season) : [], total = folk.reduce((a, x) => a + x.weight, 0), missing = folk.filter(x => !caught[x.id]).length
  return <>{folk.length > 0 ? <><p>{missing ? tr('Here {0}. As soon as someone appears on the 3DS, you’ll see it here.', missing === 1 ? tr('you’re missing one') : tr('you’re missing {0}', missing)) : tr('You’ve already caught them all here. As soon as a battle starts on the 3DS, you’ll see it here.')}</p><ul className="who-lives">{[...folk].sort((a, b) => +!!caught[a.id] - +!!caught[b.id] || b.weight - a.weight).slice(0, 9).map(x => <li key={x.id} className={caught[x.id] ? 'caughtIt' : ''} title={species(x.id).n}><Portrait id={x.id} mode="liveScene" /><small>{Math.max(1, Math.round((x.weight / total) * 100))}%</small></li>)}</ul></> : <p>{tr('As soon as a battle starts on the 3DS, you’ll see it here.')}</p>}
    <div className="choices"><button onClick={() => { play.tick(); goTo({ liveScene: null }) }}>{tr('Back to the map')}</button></div></>
}
/** Evolution, the way it deserves: white light, a moment of silence, and a new Pokémon. */
function Evolve({ t, from, id, name }: { t: Theater; from: number; id: number; name: string }) {
  const network = useJournal(s => s.images), goTo = useView(v => v.goTo), [isDone, setIsDone] = useState(false), d = species(id), p = species(from), who = name && name !== p.n ? name : p.n
  useEffect(() => { let gone = false; t.gone(); setIsDone(false); const str = innerWidth / innerHeight < 0.8, tall = t.height(id) + (d.t.includes(2) ? 0.45 : 0); t.clearing(1.7, 1); t.frame({ d: Math.max(str ? 8 : 6.4, tall * 3.1), h: 1.5, my: tall * (str ? 0.28 : 0.46), x: 0, mx: 0 }); t.turnAround(0)
    void (async () => {
      void import('../world/puppets').then(x => x.takeSheet(id, network)); const a = await t.enter(from, { network, mode: 'instantly' }); if (gone) { t.remove(a); return } heading(from); await t.pauseFor(1.5); if (gone) return
      play.inside(); await new Promise<void>(ok => t.act(3.1, k => { a.p.white = Math.min(1, k * 1.5); a.p.g.scale.setScalar(1 + Math.sin(k * k * 58) * 0.09 * k); if (Math.random() < 0.3) t.burst((Math.random() - 0.5) * 2.4, 0.1, (Math.random() - 0.5) * 1.4, ['#ffffff', '#ffe48a'], 2, 3.4) }, ok)); if (gone) return
      const b = await t.enter(id, { network, mode: 'instantly' }); if (gone) { t.remove(b); return } b.p.white = 1; t.remove(a); play.stop(); t.burst(0, tall * 0.5, 0.2, ['#ffffff', '#ffd34d', TINTS[d.t[0]], TINTS[d.t[1] ?? d.t[0]]], 130, 7); setIsDone(true); heading(id)
      t.act(1.2, k => { b.p.white = 1 - k; b.p.g.scale.setScalar(0.5 + 0.5 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.12) }, () => { b.p.white = 0; b.p.g.scale.setScalar(1) })
      await t.pauseFor(9); if (!gone && useView.getState().liveScene?.mode === 'evolve') goTo({ liveScene: null })
    })(); return () => { gone = true; t.gone() } }, [t, from, id, network]) // eslint-disable-line react-hooks/exhaustive-deps
  const up = d.s.map((x, i) => x - p.s[i])
  return <div className="director" aria-live="polite">{isDone ? <><div className="name-liveScene"><h2>{d.n}</h2><div className="types">{d.t.map(x => <Type key={x} t={x} />)}</div></div><p>{who}{tr(' evolved into ')}{d.n}!{up.some(x => x > 0) ? tr(' Now it {0} than before.', up.indexOf(Math.max(...up)) === 5 ? tr('is much faster') : up.indexOf(Math.max(...up)) === 0 || up.indexOf(Math.max(...up)) === 2 || up.indexOf(Math.max(...up)) === 4 ? tr('is much tougher') : tr('hits much harder')) : ''}</p><div className="choices"><button className="primary" onClick={() => goTo({ liveScene: null, section: 'pokedex', pkmn: id })}>{tr('Open its page')}</button><button onClick={() => goTo({ liveScene: { mode: 'real', id } })}>{tr('How big is it?')}</button><button onClick={() => goTo({ liveScene: null })}>{tr('Continue')}</button></div></> : <p className="voice">{tr('What’s happening? ')}{who}{tr(' is evolving…')}</p>}</div>
}
const useM2 = () => useJournal(s => (s.spoilersOk ? STOPS.length - 1 : s.m))

function Real({ t, id }: { t: Theater; id: number }) {
  const d = species(id), images = useJournal(s => s.images), [artwork, setArtwork] = useState(false), meters = d.ht / 10, type = useRef<Sheet['type']>('seal')
  useEffect(() => { let gone = false; t.gone(); const L = innerWidth / innerHeight
    void t.enter(id, { network: images, tall: meters, pose: artwork ? 'tavola' : 'inFront', mode: 'cala', x: 0.35 }).then(a => { if (gone) { t.remove(a); return } type.current = a.p.f.type; const w = meters * a.p.f.aspectRatio, H = Math.max(1.75, meters + a.base + 0.15), lowY = -(0.75 + w * 0.5); t.rulerStick(meters, lowY); t.clearing(0.6 + w * 0.6, 1); const widths = w / 2 + 0.6 - lowY + 0.9, k = L < 0.8 ? 0.93 : 0.611, gap = Math.max(4.6, (H * 1.5) / k, (widths * 1.15) / (k * L)); t.frame({ d: gap, h: Math.max(1, H * 0.42), my: H * (L < 0.8 ? 0.2 : 0.4), mx: (w / 2 + 0.6 + lowY - 0.8) / 2, x: (w / 2 + lowY) / 2 }); heading(id) })
    return () => { gone = true; t.gone() } }, [t, id, artwork, images, meters])
  const conf = meters < 0.5 ? tr('It would fit in your arms.') : meters < 1 ? tr('It comes up to about your waist.') : meters < 1.4 ? tr('Almost as tall as you.') : meters < 1.8 ? tr('It looks you in the eye.') : meters < 3 ? tr('You have to look up.') : tr('It’s {0} times your height.', num(meters / 1.5, { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
  return <div className="director"><div className="name-liveScene"><h2>{d.n}</h2><div className="types">{d.t.map(x => <Type key={x} t={x} />)}</div><span>{num(meters)} m</span><span>{num(d.w / 10)}{tr(' kg')}</span></div><p>{conf}{tr(' The black outline is you, a meter and a half tall.')}</p>{images && <div className="segments"><button className={artwork ? '' : 'yes'} aria-pressed={!artwork} onClick={() => setArtwork(false)}>{tr('Animated pixels')}</button><button className={artwork ? 'yes' : ''} aria-pressed={artwork} onClick={() => setArtwork(true)}>{tr('Illustration')}</button></div>}</div>
}

function Group({ t }: { t: Theater }) {
  const sq = useJournal(s => s.team), network = useJournal(s => s.images), k = sq.map(x => x.id).join()
  useEffect(() => { let gone = false; t.gone(); const narrow = innerWidth / innerHeight < 0.8, ids = k ? k.split(',').map(Number) : [], tallOnes = [...ids].sort((a, b) => t.height(b) - t.height(a)), destination = Math.floor(ids.length / 2), behind = tallOnes.slice(0, destination), forward = tallOnes.slice(destination), row = ids.map((_, i) => (i % 2 ? behind[(i - 1) / 2] : forward[i / 2]))
    void (async () => { for (const [i, id] of row.entries()) { const x = (i - (row.length - 1) / 2) * (narrow ? 0.82 : 1.36), a = await t.enter(id, { network, x: x * (i % 2 ? 1.12 : 1), z: i % 2 ? -1.7 : 0.6, tall: t.height(id) * (i % 2 ? 0.9 : 0.74), mode: 'cala', mirror: x > 0.1 }); if (gone) { t.remove(a); return } play.tick(); await t.pauseFor(0.14); if (gone) return } })()
    t.clearing(3.4, 0.8); t.frame({ d: narrow ? 11.5 : 9.2, h: 1.7, my: narrow ? 0.7 : 1.15, x: 0, mx: 0 })
    return () => { gone = true; t.gone() } }, [t, k, network])
  return <div className="director"><p>{sq.length ? tr('Everyone strike a pose. The camera at the top saves the photo.') : tr('Your party is still empty.')}</p></div>
}

function Battle({ t, challenge }: { t: Theater; challenge: Challenge['id'] }) {
  const s = useJournal(), sf = CHALLENGES.find(x => x.id === challenge)!, [hpM, setHpM] = useState(100), [hpS, setHpS] = useState(100), [im, setIm] = useState(-1), [is, setIs] = useState(-1), [text, setText] = useState(''), [end, setEnd] = useState<GameEvent | null>(null), [n, setN] = useState(0), quick = useRef(false)
  const ours: Fighter[] = s.team.map(x => ({ id: x.id, level: x.level, moves: x.moves })), theirs: Fighter[] = teamOf(challenge).map(([id, level, moves]) => ({ id, level, moves, iv: 25 })), name = (mine: boolean, i: number) => species((mine ? ours : theirs)[i].id).n
  useEffect(() => { let gone = false; t.gone(); t.clearing(4.6, 0.7); const str = innerWidth / innerHeight < 0.8, X = str ? 1.2 : 1.95; t.frame({ d: str ? 12 : 9.6, h: 2.1, my: str ? 0.6 : 1.15, x: 0, mx: 0 }); setEnd(null); setIm(-1); setIs(-1); setHpM(100); setHpS(100); setText(''); const alive: (Actor | null)[] = [null, null], health = ours.map(() => 100), pause = (x: number) => t.pauseFor(quick.current ? x * 0.25 : x)
    void (async () => { for (const e of simulate(ours, theirs)) { if (gone) return
      if (e.k === 'enter') { const v = e.mine ? 0 : 1, c = (e.mine ? ours : theirs)[e.i]; if (alive[v]) t.remove(alive[v]!); if (e.mine) { setIm(e.i); setHpM(health[e.i]) } else { setIs(e.i); setHpS(100) } setText(e.mine ? tr('Go, {0}!', name(true, e.i)) : tr('{0} sends out {1}.', sf.name, name(false, e.i))); play.throwIt(); const a = await t.enter(c.id, { network: s.images, pose: e.mine ? 'behind' : 'inFront', x: e.mine ? -X : X, z: e.mine ? 1.1 : -1.6, tall: t.height(c.id) * (e.mine ? 0.82 : 1), mode: 'cala' }); if (gone) { t.remove(a); return } alive[v] = a; heading(c.id); await pause(1.15) }
      if (e.k === 'hit') { const a = alive[e.mine ? 0 : 1]!, b = alive[e.mine ? 1 : 0]!, type = e.move ? MOVES[e.move][1] : species((e.mine ? ours : theirs)[e.i].id).t[0]; setText(tr('{0} uses {1}.', name(e.mine, e.i), e.move ? MOVES[e.move][0] : tr('its best hit')) + (e.eff > 1 ? tr(' It’s super effective!') : e.eff < 1 ? tr(' It’s not very effective…') : '')); const isDone = t.attachTo(a, b, type, Math.min(1, e.d / 100)); await t.pauseFor(0.3); if (gone) return; play.hit(); if (e.mine) setHpS(e.hp); else { health[e.j] = e.hp; setHpM(e.hp) } await isDone; await pause(1.05) }
      if (e.k === 'ko') { const v = e.mine ? 0 : 1; setText(tr('{0} can’t go on.', name(e.mine, e.i))); play.no(); if (alive[v]) await t.exhausted(alive[v]!); alive[v] = null; await pause(0.7) }
      if (e.k === 'end') { setEnd(e); setText(''); if (e.wins) { play.stop(); t.burst(-X, 2.6, 1, ['#ffd34d', '#ffffff', '#ff8fb0', '#8fd0ff'], 110, 6) } } } })()
    return () => { gone = true; t.gone() } }, [t, challenge, n]) // eslint-disable-line react-hooks/exhaustive-deps
  const Hp = (mine: boolean, i: number, v: number) => i < 0 ? null : <div key={(mine ? 'm' : 's') + i} className={'plate state ' + (mine ? 'mine' : 'theirs')}><b>{name(mine, i)}</b><small>{tr('Lv. ')}{(mine ? ours : theirs)[i].level}</small><div className="hp"><i style={{ transform: `scaleX(${v / 100})` }} className={v < 25 ? 'bitOf' : v < 50 ? 'destination' : ''} /></div><span className="smallBalls" aria-hidden>{(mine ? ours : theirs).map((_, k) => <i key={k} className={k === i ? 'up' : ''} />)}</span></div>
  if (!ours.length) return <div className="director"><p>{tr('You need a team to try the challenge.')}</p></div>
  return <>{Hp(false, is, hpS)}{Hp(true, im, hpM)}<div className="director" aria-live="polite">{end?.k === 'end' ? <><h2>{end.wins ? tr('You can do it') : end.wins === null ? tr('Nobody comes out on top') : tr('For now the winner is ') + sf.name}</h2><p>{end.wins ? (end.remain === 1 ? tr('Only one is left standing: bring a few Potions.') : tr('{0} are left standing.', end.remain)) : end.wins === null ? tr('Your moves aren’t enough to finish the battle. Change a few moves.') : tr('Train your team or try a different type: you’ll find advice on the challenge’s page.')}{tr(' It’s an estimate with average damage, without items or status moves.')}</p><div className="choices"><button className="primary" onClick={() => setN(n + 1)}>{tr('Try again')}</button></div></> : <><p className="voice">{text || tr('The battle is about to begin…')}</p><div className="choices"><button onClick={() => { quick.current = !quick.current; setText(x => x + ' ') }} aria-pressed={quick.current}>{quick.current ? tr('Normal pace') : tr('Faster')}</button></div></>}</div></>
}
