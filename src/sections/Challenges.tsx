import { tr } from '../i18n'
import { CHALLENGES, teamOf } from '../data/challenges'
import { useM, useJournal, useView } from '../lib/state'
import { MOVES, species } from '../lib/gamedata'
import { effectiveness } from '../lib/battle'
import { TYPE_NAMES } from '../lib/gamedata'
import { place } from '../data/places'
import { Emblem, MyImage, Portrait, Type, Title } from '../ui/base'
import { Board } from './Team'
import { FromBag } from './Bag'
import { WhoToBring } from './Companions'
import { play } from '../lib/sounds'
import { arrives, activeChallenge } from './Journey'

export function Challenges() {
  const id = useView(v => v.challenge), m = useM(), goTo = useView(v => v.goTo), starter = useJournal(s => s.starter)
  const myOnes = CHALLENGES.filter(x => x.m <= m && (!x.starter || x.starter === starter)), s = myOnes.find(x => x.id === id)
  if (s) return <InfoCard id={s.id} />
  const now = activeChallenge(m, starter), doneOnes = myOnes.filter(x => !now.includes(x)).reverse(), rest = CHALLENGES.filter(x => x.m > m && (!x.starter || x.starter === starter)).length
  const RowOf = ({ x }: { x: (typeof CHALLENGES)[number] }) => <li><button className="challenge" onClick={() => goTo({ challenge: x.id })}><Emblem k={x.id.startsWith('n-') ? 'n' : x.id} name={x.name} type={x.type} /><span><b>{x.name}</b><small>{x.role}</small></span><span className="row">{teamOf(x.id).map(([p], i) => <Portrait key={i} id={p} />)}</span></button></li>
  return <section className="section"><Title>{tr('Challenges')}</Title>{now.length > 0 ? <><h2>{tr('Next up')}</h2><ul className="challenges">{now.map(x => <RowOf key={x.id} x={x} />)}</ul></> : <p>{tr('No big challenge nearby. Keep going and the next one will be revealed.')}</p>}
    {doneOnes.length > 0 && <><h2>{tr('Already beaten')}</h2><ul className="challenges">{doneOnes.map(x => <RowOf key={x.id} x={x} />)}</ul></>}{rest > 0 && <p className="note">{rest}{tr(' challenges are still covered.')}</p>}</section>
}
function InfoCard({ id }: { id: string }) {
  const s = CHALLENGES.find(x => x.id === id)!, st = useJournal(), goTo = useView(v => v.goTo), sq = teamOf(s.id), move = st.starter === 'grass' ? s.ifGrass : st.starter === 'fire' ? s.ifFire : s.ifWater
  const strongOnes = TYPE_NAMES.map((_, t) => ({ t, v: sq.reduce((a, [p]) => a + (effectiveness(t, species(p).t) > 1 ? 1 : 0) - (effectiveness(t, species(p).t) < 1 ? 0.5 : 0), 0) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 4), k = s.id.startsWith('n-') ? 'n' : s.id
  return <section className="section larga"><button className="text back" onClick={() => goTo({ challenge: null })}>{tr('All challenges')}</button>
    <header className="opponent"><Emblem k={k} name={s.name} type={s.type} big /><div><h1>{s.name}</h1><p>{s.role}</p><MyImage k={'s-' + k} text={tr('Add their portrait')} /></div></header>
    {st.team.length > 0 && <div className="choices"><button className="primary" onClick={() => { play.open(); goTo({ liveScene: { mode: 'battle', challenge: s.id } }) }}>{tr('Try the battle')}</button></div>}
    <h2>{tr('How to win')}</h2><ul className="plan">{s.plan.map(p => <li key={p}>{p}</li>)}{move && <li>{move}</li>}</ul>
    <div className="two"><div><h2>{tr('Types to bring')}</h2><div className="types">{strongOnes.map(x => <Type key={x.t} t={x.t} />)}</div></div>{s.reward && <div><h2>{tr('Prize')}</h2><p>{s.reward}</p></div>}</div>
    {s.hall && <><h2>{tr('The Gym')}</h2><p>{s.hall}</p></>}
    <h2>{tr('Their team')}</h2><ul className="roster">{sq.map(([p, l, mv], i) => { const d = species(p); return <li key={i}><button onClick={() => goTo({ section: 'pokedex', pkmn: p })}><Portrait id={p} mode="liveScene" /><b>{d.n}</b><small>{tr('Lv. ')}{l}</small><span className="types">{d.t.map(t => <Type key={t} t={t} only />)}</span></button><ul>{mv.length ? mv.map(x => <li key={x}><Type t={MOVES[x][1]} only />{MOVES[x][0]}</li>) : <li className="note">{tr('Moves not recorded')}</li>}</ul></li> })}</ul>
    <WhoToBring enemies={sq} versus={s.name} /><FromBag enemies={sq} versus={s.name} />
    <h2>{tr('Your team against theirs')}</h2>{st.team.length ? <Board enemies={sq} mine={st.team} /> : <p>{tr('Build your team and here you’ll see, matchup by matchup, who to send out. ')}<button className="text" onClick={() => goTo({ section: 'team' })}>{tr('Go to your team')}</button></p>}
    <div className="choices"><button onClick={() => goTo({ section: 'places', place: s.place })}>{place(s.place).n}</button>{s.end > st.m && s.end === st.m + 1 && <button className="primary" onClick={() => { goTo({ challenge: null }); arrives(s.end) }}>{tr('I won')}</button>}</div></section>
}
