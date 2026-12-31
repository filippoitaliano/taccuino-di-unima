// What happens in the game, on screen: the big things in the middle, the small ones on the side, and the sign on arriving somewhere.
import { money, num, tr } from '../i18n'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { place } from '../data/places'
import { useJuniper } from '../lib/juniper'
import { can } from '../lib/auto'
import { biomeOf, type Biome } from '../lib/biome'
import { learns, machine, ITEMS } from '../lib/bag'
import { growth, verdict, natureOf, upcoming, knack } from '../lib/cartridge'
import { nicknameOf } from '../lib/advice'
import { evolvesInto, MOVES, TM, species, STAT, UNOVA_DEX, visible } from '../lib/gamedata'
import { useLive } from '../lib/live'
import { removeVoice, useQueue, type Thing, type GameEvent, type Entry } from '../lib/events'
import type { Creature } from '../lib/gen5'
import { urlCry } from '../lib/images'
import { purposeOf, itemName, machineType } from '../lib/items'
import { useJournal, useSky, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { DAYTIME_NAMES, SEASONS } from '../lib/time'
import { Bar, Portrait, Type, TINTS } from './base'
import { Item } from './item'
import { Sphere } from './ball'
import { useDirector } from './director'
import { whoAppears } from './appears'

const heading = (id: number) => { const s = useJournal.getState(); if (s.images && s.audio) { const a = new Audio(urlCry(id)); a.volume = 0.35; a.play().catch(() => {}) } }
/** Who in the team can use it right away: learns the move, or evolves with it. */
function usefulFor(id: number, team: Creature[]): { text: string; who: Creature[] } | null {
  const k = machine(id), v = team.filter(c => !c.egg); if (k) { const move = TM[k], who = v.filter(c => learns(c.id, move) && !c.moves.includes(move)); return { text: who.length ? tr('Can learn it') : tr('Nobody in your party can learn it, for now'), who } }
  const name = ITEMS[id], who = v.filter(c => evolvesInto(c.id).some(x => x.ev?.some(p => p.some(y => typeof y === 'string' && tr(y) === name)))); return who.length ? { text: tr('Evolves'), who } : null
}

function Items({ things, money, act }: { things: Thing[]; money: number; act: (f: () => void) => void }) {
  const p = useLive(d => d.journey), x = things[0], oneOf = things.length === 1, help = oneOf && p ? usefulFor(x.id, p.team) : null, bag = () => useView.getState().goTo({ liveScene: null, section: 'tools' })
  return <>{oneOf ? <div className="glory"><Item id={x.id} />{x.n > 1 && <b className="per">×{x.n}</b>}</div> : <ul className="deck">{things.map((c, i) => <li key={c.id} style={{ '--i': i } as CSSProperties}><Item id={c.id} /><b>{itemName(c.id)}</b><small>×{c.n}</small></li>)}</ul>}
    <h2>{oneOf ? itemName(x.id) : money ? tr('You’ve been shopping') : tr('{0} new things', things.length)}</h2>{oneOf && <p>{purposeOf(x.id)}</p>}
    {help && <div className="who-can"><span>{help.text}{help.who.length ? ':' : '.'}</span>{help.who.map(c => <span key={c.pid}><Portrait id={c.id} mode="liveScene" shiny={c.shiny} />{nicknameOf(c)}</span>)}</div>}
    <p className="note">{money ? tr('You spent ₽{0}.{1}', num(money), oneOf ? tr(' You now have {0}.', x.total) : '') : oneOf ? (x.total === x.n ? tr('It’s the first one you’ve found: it’s already in your bag.') : tr('You now have {0}.', x.total)) : tr('They’re already in your bag.')}</p><div className="choices center"><button className="primary" onClick={() => act(() => {})}>{tr('Good!')}</button><button onClick={() => act(bag)}>{tr('Open the bag')}</button></div></>
}
function Arrived({ e, act }: { e: Extract<GameEvent, { k: 'caughtIt' | 'hatched' }>; act: (f: () => void) => void }) {
  const c = e.c, d = species(c.id), q = verdict(c.iv), n = natureOf(c.nature), caught = useJournal(s => UNOVA_DEX.filter(x => s.caught[x.id]).length), box = e.k === 'caughtIt' ? e.box : null
  return <><div className="glory big"><Portrait id={c.id} mode="liveScene" shiny={c.shiny} /><Sphere id={c.ball} turnAround /></div>
    <h2>{nicknameOf(c)}{c.shiny && <em>{tr('shiny')}</em>}</h2><div className="types center">{d.t.map(t => <Type key={t} t={t} />)}<b>{tr('Lv. ')}{c.level}</b></div>
    <p>{e.k === 'hatched' ? tr('The egg hatched. Welcome to the world!') : c.shiny ? tr('A color that turns up one time in eight thousand.') : tr('{0}. {1} nature, {2} talent.', knack(c), n.name, q.score.toLowerCase())}{box ? tr(' Your party is full: it’s waiting in {0}.', box) : ''}</p>
    {e.k === 'caughtIt' && e.fresh && d.u !== null && <div className="album"><Bar v={caught} max={UNOVA_DEX.length} c="#ffd34d" /><small>{tr('New in the Pokédex: ')}{caught}{tr(' out of ')}{UNOVA_DEX.length}</small></div>}
    <div className="choices center"><button className="primary" onClick={() => act(() => useView.getState().goTo({ card: { c, where: box } }))}>{tr('Look at its card')}</button><button onClick={() => act(() => useView.getState().goTo({ liveScene: { mode: 'real', id: c.id } }))}>{tr('See it live')}</button><button onClick={() => act(() => {})}>{tr('Continue')}</button></div></>
}
/** The team has grown: who levelled up, by how much, what it learned, and how far the next step is. */
function Grown({ e, act }: { e: Extract<GameEvent, { k: 'growth' }>; act: (f: () => void) => void }) {
  const one = e.v.length === 1, card = (c: Creature) => act(() => useView.getState().goTo({ card: { c, where: null } }))
  return <><ul className={'grown' + (one ? ' one' : '')}>{e.v.map(({ c, from, up, moves }, i) => { const nextOnes = upcoming(c), ev = nextOnes.evolve
    return <li key={c.pid} style={{ '--i': i, '--foe': TINTS[species(c.id).t[0]] } as CSSProperties}><div className="jump"><Portrait id={c.id} mode="liveScene" shiny={c.shiny} /></div>
      <div className="how"><h2>{nicknameOf(c)}</h2><p className="ladder"><span>{tr('Lv. ')}{from}</span><i aria-hidden>→</i><b className="figureBox">{c.level}</b></p>
        <dl className="gains">{up.map((x, k) => <div key={k} className={x > 0 ? 'up' : ''}><dt>{STAT[k]}</dt><dd>{c.st[k]}{x > 0 && <em>+{x}</em>}</dd></div>)}</dl>
        {moves.map(m => <p key={m} className="newOne"><span>{tr('Learns')}</span> <b>{MOVES[m]?.[0] ?? tr('a new move')}</b>{MOVES[m] && <Type t={MOVES[m][1]} />}</p>)}
        <div className="heading"><Bar v={growth(c).made} max={1} c="#6fd3ff" /><small>{ev && ev.level - c.level <= 3 ? (ev.level > c.level ? tr('Evolves at level {0}: almost there!', ev.level) : tr('It’s ready to evolve!')) : tr('Towards level {0}', Math.min(100, c.level + 1))}</small></div></div></li> })}</ul>
    {e.reward > 0 && <p className="note">{tr('And you won ')}{money(e.reward)}.</p>}
    <div className="choices center"><button className="primary" onClick={() => act(() => {})}>{tr('Onward!')}</button>{one && <button onClick={() => card(e.v[0].c)}>{tr('Look at its card')}</button>}</div></>
}
const title = (e: GameEvent) => (e.k === 'growth' ? (e.v.length > 1 ? tr('The team is growing!') : tr('Level up!')) : e.k === 'items' ? (e.money ? tr('You bought') : tr('You got')) : e.k === 'hatched' ? tr('It’s born!') : e.k === 'evolve' ? tr('It evolved') : e.k === 'caughtIt' ? (e.c.shiny ? tr('A shiny!') : e.fresh ? tr('Caught! It’s new') : tr('Caught!')) : '')
const tint = (e: GameEvent) => (e.k === 'growth' ? TINTS[species(e.v[0].c.id).t[0]] : e.k === 'items' ? (machineType(e.things[0].id) !== null ? TINTS[machineType(e.things[0].id)!] : '#f0a93a') : 'c' in e ? TINTS[species(e.c.id).t[0]] : '#f0a93a')

/** One big thing at a time, in the middle. It leaves by itself; if you touch it or hover over it, it waits. */
function Big({ v }: { v: Entry }) {
  const e = v.e, [stopped, setStopped] = useState(false), [gone, setGone] = useState(false), lasts = e.k === 'items' ? 6500 : e.k === 'growth' ? 9000 + e.v.length * 1500 : 9500, stays = useRef(lasts)
  const exit = (f: () => void) => { play.tick(); setGone(true); setTimeout(() => { removeVoice(v.n); f() }, 220) }
  useEffect(() => { if (e.k === 'items') play.sheet(); else if (e.k === 'growth') { play.healedOnes(); heading(e.v[0].c.id) } else { play.caughtIt(); if ('c' in e) heading(e.c.id) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (stopped || gone) return; const t0 = Date.now(), t = setTimeout(() => { setGone(true); setTimeout(() => removeVoice(v.n), 260) }, stays.current); return () => { clearTimeout(t); stays.current = Math.max(1500, stays.current - (Date.now() - t0)) } }, [stopped, gone, v.n])
  useEffect(() => { const f = (k: KeyboardEvent) => { if (k.key === 'Escape') { k.stopImmediatePropagation(); exit(() => {}) } }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true) }) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={'gameEvent' + (gone ? ' gone' : '')} style={{ '--light': tint(e) } as CSSProperties} onClick={x => { if (x.target === x.currentTarget) exit(() => {}) }}><i className="rays" aria-hidden />
    <div className={'reward' + (e.k === 'growth' ? ' wide' : '')} role="status" onPointerEnter={x => { if (x.pointerType === 'mouse') setStopped(true) }} onPointerLeave={() => setStopped(false)}><p className="above">{title(e)}</p>
      {e.k === 'growth' ? <Grown e={e} act={exit} /> : e.k === 'items' ? <Items things={e.things} money={e.money} act={exit} /> : e.k === 'caughtIt' || e.k === 'hatched' ? <Arrived e={e} act={exit} /> : e.k === 'evolve' ? <><div className="glory big"><Portrait id={e.c.id} mode="liveScene" shiny={e.c.shiny} /></div><h2>{species(e.c.id).n}</h2><p>{species(e.from).n}{tr(' evolved.')}</p><div className="choices center"><button className="primary" onClick={() => exit(() => useView.getState().goTo({ liveScene: { mode: 'real', id: e.c.id } }))}>{tr('See it live')}</button></div></> : null}
      <i className="reckoning" style={{ animationDuration: lasts + 'ms', animationPlayState: stopped ? 'paused' : 'running' }} aria-hidden /></div></div>
}

function SmallOne({ v }: { v: Entry }) {
  const e = v.e, goTo = useView(x => x.goTo), card = (c: Creature) => () => goTo({ card: { c, where: null } })
  useEffect(() => { if (e.k === 'levelUp') play.leap(); else if (e.k === 'ko' || e.k === 'fainted') play.no(); else play.open(); const t = setTimeout(() => removeVoice(v.n), e.k === 'levelUp' || e.k === 'move' || e.k === 'fainted' ? 6500 : 4500); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  let face: ReactNode = null, text: ReactNode, below: ReactNode = null, open: (() => void) | null = null
  if (e.k === 'levelUp') { const nextOnes = upcoming(e.c); face = <Portrait id={e.c.id} mode="liveScene" shiny={e.c.shiny} />; text = <>{nicknameOf(e.c)}{tr(' grew to level ')}<b className="figureBox">{e.c.level}</b></>; const up = e.up.map((x, i) => ({ x, i })).filter(q => q.x > 0).sort((a, b) => b.x - a.x).slice(0, 3).map(q => `+${q.x} ${STAT[q.i]}`); below = <>{up.length > 0 && <span>{up.join(', ')}</span>}<Bar v={growth(e.c).made} max={1} c="#6fd3ff" />{nextOnes.evolve && nextOnes.evolve.level - e.c.level <= 3 && <span>{nextOnes.evolve.level > e.c.level ? tr('Evolves at level {0}: you’re almost there!', nextOnes.evolve.level) : tr('It’s ready to evolve!')}</span>}</>; open = card(e.c) }
  else if (e.k === 'move') { const m = MOVES[e.move]; face = <Portrait id={e.c.id} mode="liveScene" shiny={e.c.shiny} />; text = <>{nicknameOf(e.c)}{tr(' learned ')}<b>{m?.[0] ?? tr('a new move')}</b></>; below = m && <span className="rowOf"><Type t={m[1]} />{m[3] > 0 && tr('power {0}', m[3])}</span>; open = card(e.c) }
  else if (e.k === 'ko') { face = <span className="ko"><Portrait id={e.c.id} mode="liveScene" /></span>; text = <>{nicknameOf(e.c)}{tr(' fainted')}</>; below = <span>{tr('Take it to a Pokémon Center, or use a Revive.')}</span> }
  else if (e.k === 'fainted') { text = tr('The whole team fainted'); below = <span>{tr('It happens to everyone. See who to bring next time.')}</span>; open = () => goTo({ liveScene: null, section: 'challenges' }) }
  else if (e.k === 'heal') { text = tr('Everyone’s back in shape!'); below = <span>{tr('The team is ready to go again.')}</span> }
  else if (e.k === 'reward') { text = <>{tr('You won ')}<b className="figureBox">{money(e.n)}</b></> }
  else if (e.k === 'dex') { face = <Portrait id={e.id} mode="liveScene" />; text = <><b>{species(e.id).n}</b>{tr(' is in the Pokédex')}</>; open = () => goTo({ liveScene: null, section: 'pokedex', pkmn: e.id }) }
  else if (e.k === 'now') { text = e.daytime === 'night' ? tr('Night falls over Unova') : e.daytime === 'morning' ? tr('Day breaks over Unova') : e.daytime === 'evening' ? tr('Evening comes to Unova') : tr('It’s {0} in Unova', DAYTIME_NAMES[e.daytime].toLowerCase()); below = <span>{tr('Some Pokémon change with the time and the season.')}</span> }
  else if (e.k === 'season') { text = <>{tr('A new season has reached Unova: ')}<b>{SEASONS[e.season]}</b></>; below = <span>{tr('Wild Pokémon change, and so do certain passages.')}</span>; open = () => goTo({ liveScene: null, section: 'places', place: null }) }
  const body = <>{face}<span className="said"><span>{text}</span>{below}</span></>
  return <li>{open ? <button className="plate" onClick={() => { play.open(); removeVoice(v.n); open!() }}>{body}</button> : <div className="plate">{body}</div>}</li>
}

const ENTER: Partial<Record<Biome, string>> = { sea: tr('Look at the water'), cave: tr('Step into the dark'), crystals: tr('Step into the dark'), ruin: tr('Enter the ruins'), tower: tr('Enter the tower'), desert: tr('Step into the sand'), city: tr('Enter'), highrise: tr('Enter') }
/** The sign at the entrance of a place, with what is left to do there. */
function Zone() {
  const z = useDirector(r => r.zone), m = useJournal(s => s.m), caught = useJournal(s => s.caught), done = useJournal(s => s.done), { season } = useSky(), v = useView(), hiddenPart = !!v.cinema || !!v.liveScene || !!v.card || !!v.planetarium
  useEffect(() => { if (!z || hiddenPart) return; play.open(); const t = setTimeout(() => { if (useDirector.getState().zone === z) useDirector.setState({ zone: null }) }, useJuniper.getState().tail.some(b => b.loc === z.loc) ? 5200 : 9000); return () => clearTimeout(t) }, [z, hiddenPart])
  if (!z || hiddenPart) return null
  const l = place(z.loc), folk = whoAppears(z.loc, m, season).filter(x => visible(x.id, m)), missing = folk.filter(x => !caught[x.id]), things = l.p.filter((x, i) => x[0] <= m && (x[1] === 'item' || x[1] === 'secret') && !done[z.loc + ':' + i]).length, gone = () => useDirector.setState({ zone: null })
  return <div className="signpost" key={z.n} role="status"><h2>{[...l.n].map((c, i) => <span key={i} style={{ '--i': i } as CSSProperties} aria-hidden>{c === ' ' ? '\u00a0' : c}</span>)}<span className="srOnly">{l.n}</span></h2>
    {(missing.length > 0 || things > 0) && <p>{missing.length > 0 && (missing.length === 1 ? tr('You’re missing one Pokémon here') : tr('You’re missing {0} Pokémon here', missing.length))}{missing.length > 0 && things > 0 && tr(' and ')}{things > 0 && (missing.length ? '' : tr('Here ')) + (things === 1 ? tr('there’s one thing to find') : tr('there are {0} things to find', things))}.</p>}
    {missing.length > 0 && <div className="who">{missing.slice(0, 6).map(x => <Portrait key={x.id} id={x.id} mode="liveScene" />)}</div>}
    <div className="choices center">{folk.length > 0 && l.k !== 'city' && <button className="primary" onClick={() => { gone(); play.rustling(); v.goTo({ liveScene: { mode: 'live' } }) }}>{ENTER[biomeOf(l)] ?? tr('Step into the grass')}</button>}<button onClick={() => { gone(); play.open(); v.goTo({ section: 'places', place: z.loc }) }}>{tr('What’s here')}</button></div></div>
}

export function Events() {
  const { bigOnes, smallOnes } = useQueue(), battle = useLive(d => !!d.battle), busy = useDirector(r => r.busy), v = useView(), [, keepAlive] = useState(0)
  const mode = v.liveScene?.mode, full = !!v.cinema || !!v.card || !!v.planetarium || battle || busy || (!!mode && mode !== 'live'), g = full ? undefined : bigOnes[0]
  useEffect(() => { const t = setInterval(() => { const oldOnes = [...useQueue.getState().bigOnes, ...useQueue.getState().smallOnes].filter(x => Date.now() - x.t > 150000); oldOnes.forEach(x => removeVoice(x.n)); keepAlive(x => x + 1) }, 15000); return () => clearInterval(t) }, []) // what happened too long ago is no longer news
  // an evolution deserves the whole scene
  useEffect(() => { if (g?.e.k !== 'evolve' || !can('scenes')) return; const { c, from } = g.e; removeVoice(g.n); useView.getState().goTo({ liveScene: { mode: 'evolve', from, id: c.id, name: c.name, shiny: c.shiny } }) }, [g])
  return <><Zone />{g && !(g.e.k === 'evolve' && can('scenes')) && <Big v={g} key={g.n} />}{!g && !battle && !busy && !v.cinema && mode !== 'evolve' && <ul className="smallOnes" aria-live="polite">{smallOnes.slice(0, 3).map(x => <SmallOne v={x} key={x.n} />)}</ul>}</>
}
