// The cartridge's bag, and everything that can be suggested knowing what is in it.
import { tr } from '../i18n'
import { purposeOf } from '../lib/items'
import { Item } from '../ui/item'
import { useMemo } from 'react'
import { STOPS } from '../data/stops'
import { place } from '../data/places'
import { withHM, evolutions, learns, hmList, machine, usefulTMs, ITEMS, amount, reached, routeLine, usefulItems, pockets, type Bag } from '../lib/bag'
import { MOVES, TM, species } from '../lib/gamedata'
import { useM, useJournal, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { theWorld } from '../ui/Scene'
import { Portrait, Type } from '../ui/base'
import { Sphere } from '../ui/ball'
import { useLivePlace } from './From3ds'

export const Amount = ({ n }: { n: number }) => <em className="amount">×{n}</em>
const names = (l: string[]) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + tr(' or ') + l.at(-1))
/** The way to the next stop, on foot or flying, without naming places still covered. */
export function HowToGetThere() {
  const m = useJournal(s => s.m), bag = useJournal(s => s.bag), team = useJournal(s => s.team), liveScene = useLivePlace(), p = STOPS[m + 1], from = liveScene ?? STOPS[m].place
  const [r, flight, better] = useMemo(() => { const v = hmList(bag, team)[1]; if (!p) return [null, v, null]; const a = routeLine(from, p.place, m, v.knows !== null), b = v.knows === null && v.have ? routeLine(from, p.place, m, true) : null; return [a, v, b?.flight ? b : null] }, [bag, team, from, m, p])
  if (!p || !r) return null
  const name = (id: string) => (place(id).m <= m ? place(id).n : tr('beyond the clouds')), stages = r.steps, jumps = better && stages.length - better.steps.length - 1
  if (!r.flight && stages.length < 2) return <p className="arrived">{tr('You’re already in the right place: ')}<b>{name(from)}</b>.</p>
  const longOne = stages.length > 6 ? [...stages.slice(0, 3), null, ...stages.slice(-2)] : stages
  return <div className="stretch"><h3>{tr('How to get there')}{liveScene && <small>{tr(' from where you are now')}</small>}</h3>
    <ol>{r.flight && <li className="fly"><span>{name(from)}</span></li>}{longOne.map((id, i) => id === null ? <li key="half" className="half"><span>{tr('another ')}{stages.length - 5}{tr(' stops')}</span></li> : <li key={id} className={i === longOne.length - 1 ? 'destination' : ''}><span>{name(id)}</span></li>)}</ol>
    {r.flight && <p>{tr('With ')}<b>{tr('Fly')}</b>{tr(' you land in ')}{name(r.flight)}{flight.knows !== null && <>{tr(': your ride is ')}{species(team[flight.knows].id).n}</>}.</p>}
    {better && <p>{tr('You have HM02 Fly')}{flight.can.length ? <>{tr(' and ')}{names(flight.can.map(i => species(team[i].id).n))}{tr(' can learn it: you’d land in ')}{name(better.flight!)}{tr(', with ')}{jumps}{tr(' fewer stops.')}</> : <>{tr(', but nobody in your party can learn it. A Flying-type Pokémon would save you ')}{jumps}{tr(' stops.')}</>}</p>}
    <div className="choices snug"><button onClick={() => { play.open(); theWorld()?.trace(stages, r.flight ? from : null) }}>{tr('Show on the map')}</button></div></div>
}
/** What in the bag is useful against these opponents. If there is nothing to say, it says nothing. */
export function FromBag({ enemies, versus }: { enemies: [number, number, number[]][]; versus: string }) {
  const bag = useJournal(s => s.bag), team = useJournal(s => s.team), m = useJournal(s => s.m)
  const { tm, st, ev, supplies } = useMemo(() => { const n = enemies.map(([id, level, moves]) => ({ id, level, moves, iv: 25 })), t = pockets(bag); return { tm: usefulTMs(bag, team, n), st: usefulItems(bag, team, team.map(x => x.holds ?? 0)), ev: evolutions(bag, team, m), supplies: t.heals.filter(([id]) => id <= 37) } }, [bag, team, enemies, m])
  if (!bag.length || !team.length) return null
  const who = (i: number) => species(team[i].id).n
  return <div className="fromThe-bag"><h2>{tr('With what’s in your bag')}</h2>
    {tm.length + st.length + ev.length > 0 ? <ul>
      {tm.map(x => <li key={x.id}><Portrait id={team[x.who].id} mode="liveScene" /><div><b>{tr('Teach ')}{MOVES[x.move][0]}{tr(' to ')}{who(x.who)}</b><span>{ITEMS[x.id]}{tr(': it hits much harder against ')}{x.versus.slice(0, 3).map(i => species(i).n).join(', ')}{tr('. TMs are never used up.')}</span></div><Type t={MOVES[x.move][1]} only /></li>)}
      {st.slice(0, 3).map(x => <li key={x.id}><Portrait id={team[x.who].id} mode="liveScene" /><div><b>{tr('Give ')}{ITEMS[x.id]}{tr(' to ')}{who(x.who)}</b><span>{tr('Its moves of this type do a fifth more damage.')}</span></div><Type t={x.type} only /></li>)}
      {ev.slice(0, 3).map(x => <li key={x.who + ':' + x.in}><Portrait id={team[x.who].id} mode="liveScene" /><div><b>{who(x.who)} {x.how === 'levelUp' ? tr('is about to evolve') : tr('can evolve right now')}</b><span>{x.how === 'levelUp' ? (x.missing === 1 ? tr('At the next level') : tr('In {0} levels', x.missing)) : tr('With {0}, which you already have', ITEMS[x.id!])}{x.note ? tr(' it becomes {0}', species(x.in).n) : tr(' a surprise is waiting')}.</span></div></li>)}</ul> : <p>{tr('No TM or item that would change things against ')}{versus}{tr(': strategy is what counts.')}</p>}
    {supplies.length > 0 ? <p className="supplies">{tr('Medicine ready: ')}{supplies.map(([id, n], i) => <span key={id}>{i > 0 && ', '}{ITEMS[id]} <Amount n={n} /></span>)}.</p> : <p className="supplies">{tr('You have no medicine: stop by a Poké Mart before you go in.')}</p>}</div>
}
/** The “Bag” tab of the Tools. */
export function TheBag() {
  const bag = useJournal(s => s.bag), team = useJournal(s => s.team), m = useM(), goTo = useView(v => v.goTo), t = pockets(bag), hm = hmList(bag, team), name = (i: number) => species(team[i].id).n
  if (!bag.length) return <><p className="big-text">{tr('If the notebook reads your game, here you’ll find your real bag and what you can do with it.')}</p><div className="choices"><button className="primary" onClick={() => goTo({ section: 'live' })}>{tr('Connect the 3DS or open a .sav')}</button></div></>
  const List = ({ l, title }: { l: Bag; title: string }) => l.length > 0 && <><h2>{title}</h2><ul className="pocket">{l.map(([id, n]) => <li key={id}><Item id={id} /><div><b>{ITEMS[id]}</b><small>{purposeOf(id)}</small></div><Amount n={n} /></li>)}</ul></>
  const have = hm.filter(x => x.have), remain = 6 - have.length
  return <>{t.ball.length > 0 && <><h2>{tr('Balls')}</h2><ul className="rack">{t.ball.map(([id, n]) => <li key={id}><Sphere id={id} /><b>{ITEMS[id]}</b><Amount n={n} /></li>)}</ul></>}
    <h2>{tr('Travel moves')}</h2>{have.length > 0 ? <ul className="travel-hm">{have.map(x => { const spots = withHM(x.n, m); return <li key={x.n} className={x.knows !== null ? 'ready' : ''}><span className="initials">{tr('HM0')}{x.n}</span><div><b>{MOVES[x.move][0]}</b><span>{x.knows !== null ? tr('{0} uses it.', name(x.knows)) : x.can.length ? tr('{0} can learn it.', names(x.can.map(name))) : tr('Nobody in your party can learn it.')}{x.n === 2 && x.knows !== null ? tr(' You can land in {0} cities.', STOPS.map(f => f.place).filter((l, i, a) => a.indexOf(l) === i && place(l).k === 'city' && reached(l, m)).length) : ''}</span>{spots.map(p => <button key={p.l + p.i} className="text" onClick={() => goTo({ section: 'places', place: p.l })}>{place(p.l).n}: {p.t}</button>)}</div></li> })}</ul> : <p>{tr('No HMs, for now.')}</p>}{remain > 0 && have.length > 0 && <p className="note">{remain === 1 ? tr('One is missing') : tr('{0} are missing', remain)}{tr(': they come with the journey.')}</p>}
    <List l={t.heals} title={tr('Medicine and vitamins')} /><List l={t.berries} title={tr('Berries')} />
    {t.tm.length > 0 && <><h2>{tr('TMs')}</h2><ul className="tm">{t.tm.map(([id]) => { const q = TM[machine(id)!], who = team.filter(x => learns(x.id, q)); return <li key={id}><Type t={MOVES[q][1]} only /><div><b>{MOVES[q][0]}</b><small>{ITEMS[id]}{MOVES[q][3] ? tr(', power {0}', MOVES[q][3]) : ''}</small></div><span className="who">{who.map(x => <span key={x.id} className={x.moves.includes(q) ? 'knows' : ''} title={species(x.id).n + (x.moves.includes(q) ? tr(' knows it') : tr(' can learn it'))}><Portrait id={x.id} /></span>)}{!who.length && <small>{tr('nobody')}</small>}</span></li> })}</ul><p className="note">{tr('On the right, who in your party can learn it. A solid border means they already know it.')}</p></>}
    <List l={t.other} title={tr('Other items')} /><List l={t.base} title={tr('Key items')} />{amount(bag, 1) > 0 && <p className="note">{tr('I never recommend the Master Ball: that one’s up to you.')}</p>}</>
}
