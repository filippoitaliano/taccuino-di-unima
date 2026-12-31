import { midSentence, time, tr } from '../i18n'
import { useState } from 'react'
import { STOPS, LAST_STOP } from '../data/stops'
import { SHEETS, LEGENDS } from '../data/legends'
import { ENTRIES } from '../data/encyclopedia'
import { CHALLENGES } from '../data/challenges'
import { advance, snap, useSaves } from '../lib/saves'
import { when, saveNow } from './Saves'
import { PLACES, place } from '../data/places'
import { useJournal, useSky, useView } from '../lib/state'
import { IN_BATTLE, WEATHER_NAMES, DAYTIME_NAMES, SEASONS } from '../lib/time'
import { Window } from '../ui/Sky'
import { play } from '../lib/sounds'
import { theWorld } from '../ui/Scene'
import { Interview } from '../ui/Welcome'
import { HowToGetThere } from './Bag'
import { Portrait, Stamp, MEDAL_KIND } from '../ui/base'

export const activeChallenge = (m: number, starter: string) => CHALLENGES.filter(s => s.m <= m && s.end > m && (!s.starter || s.starter === starter))
/** `party`: the scene of the stop opens. Without it, a notice is enough. */
export function arrives(m: number, party = true) {
  if (m <= useJournal.getState().m || m > LAST_STOP) return
  advance(m) // with an automatic save
  if (!party) { useView.getState().goTo({ notice: { text: tr('New stop: {0}.', STOPS[m].name), action: { name: tr('Look'), act: () => useView.getState().goTo({ cinema: { type: 'stop', m } }) } } }); return }
  play.stop(); useView.getState().goTo({ cinema: { type: 'stop', m }, place: null })
  theWorld()?.goTo(STOPS[m].place, { gap: 40, dur: 3.6, polar: 1 }); if ([21, 24, 27, 29].includes(m)) setTimeout(() => theWorld()?.thunder(STOPS[m].place), 2600)
}
export function Journey() {
  const s = useJournal(), { season, daytime, weather, now } = useSky(), goTo = useView(v => v.goTo), from3ds = useView(v => v.from3ds), [change, setChange] = useState(false), fixed = s.daytime !== null || s.season !== null || s.weather !== null, m = s.m, f = STOPS[m], p = STOPS[m + 1], latest = useSaves(x => x.list[0])
  const sf = activeChallenge(m, s.starter), stars = ENTRIES.filter(v => v.m <= m && !s.entries.includes(v.id)).sort((x, y) => y.m - x.m), newOnes = LEGENDS.filter(l => l.m <= m && !l.hiddenOne && !s.readLegends.includes(l.id)), sheets = SHEETS.filter(x => place(x.l).m <= m && !s.found.includes(x.id)).length
  const today: string[] = []
  if (now.getDay() === 5 && m >= 27) today.push(tr('It’s Friday: there’s a special Musharna in the Dreamyard basement.'))
  if (now.getDay() === 5 && m >= 22) today.push(tr('On Friday evening the bikers gather on Tubeline Bridge.'))
  if ((now.getDay() === 0 || now.getDay() === 6) && m >= 12) today.push(tr('Weekend: people are trading items in Anville Town.'))
  if (season === 3 && m >= 18) today.push(tr('Winter: the snow opens new ways in Icirrus City, on Twist Mountain and at Dragonspiral Tower.'))
  if (IN_BATTLE[weather]) today.push(IN_BATTLE[weather]!)
  if (season === 1 && m >= 27) today.push(tr('Summer: the vacationers are in Undella Town, all of them up for a challenge.'))
  if (change) return <section className="section"><Interview end={x => { setChange(false); if (x === m) return; snap('before', tr('Before correcting the stop')); s.set({ m: x, wins: CHALLENGES.filter(y => y.end <= x).map(y => y.id) }); snap('stage'); theWorld()?.goTo(STOPS[x].place) }} /><button className="text" onClick={() => setChange(false)}>{tr('Leave everything as it is')}</button></section>
  return (
    <section className="section">
      <header className="topBar"><h1>{f.name}</h1><p className="voice">{f.echo}</p></header>
      <div className="clock"><button className="open-sky" aria-label={tr('Change time, season and weather')} onClick={() => goTo({ sky: true })}><Window season={season} daytime={daytime} weather={weather} /></button><div><b>{SEASONS[season]}</b><span>{DAYTIME_NAMES[daytime]}, {WEATHER_NAMES[weather].toLowerCase()}{fixed ? '' : ', ' + time(now) + (from3ds ? tr(' on the 3DS') : '')}</span>{today.map(o => <p key={o}>{o}</p>)}</div></div>
      <h2>{tr('Now')}</h2>
      <p className="big-text">{f.doIt}</p>
      {sf.map(x => <button key={x.id} className="rowOf-action" onClick={() => goTo({ section: 'challenges', challenge: x.id })}><b>{x.name}</b><span>{x.role}</span><em>{tr('Prepare for the challenge')}</em></button>)}
      <HowToGetThere />
      {p && <button className="primary big wide" onClick={() => arrives(m + 1)}>{p.badge ? tr('I won the ') + midSentence(p.name) : p.name.startsWith(tr('The ')) || p.name === tr('Champion') || p.name === tr('Elite Four') || p.name === tr('Credits') ? tr('Done, moving on') : tr('Stop reached: ') + p.name}</button>}
      <h2>{tr('Your line')}</h2>
      <ol className="line">
        {STOPS.slice(0, m + 1).map((x, i) => ({ x, i })).slice(-4).map(({ x, i }) => <li key={i} className={i === m ? 'here' : ''}><button onClick={() => theWorld()?.goTo(x.place)}><b>{x.name}</b>{i === m && <span>{tr('You are here')}</span>}</button></li>)}
        {p && <li className="after"><div><b>{p.name}</b><span>{tr('Next stop, team around level ')}{p.level}</span></div></li>}
        {m + 2 <= LAST_STOP && <li className="fog"><div><b>{LAST_STOP - m - 1}{tr(' stops in the fog')}</b><span>{tr('They’re revealed when you get there')}</span></div></li>}
      </ol>
      <button className="text" onClick={() => setChange(true)}>{tr('I’m not here, correct the stop')}</button>
      <h2>{tr('Badges')}</h2>
      <div className="stamps">{STOPS.filter(x => x.badge).map(x => <Stamp key={x.badge} name={x.badge!} type={MEDAL_KIND[x.badge!]} caughtIt={STOPS.indexOf(x) <= m} />)}</div>
      {s.team.length > 0 && <><h2>{tr('With you')}</h2><div className="companions">{s.team.map((x, i) => <button key={i} onClick={() => goTo({ section: 'pokedex', pkmn: x.id })} aria-label={tr('Open page@@pokemon')}><Portrait id={x.id} mode="liveScene" /><span>{tr('Lv. ')}{x.level}</span></button>)}</div></>}
      {(newOnes.length > 0 || sheets > 0 || stars.length > 0) && <><h2>{tr('To discover')}</h2><ul className="dots">{stars.slice(0, 3).map(v => <li key={v.id}><button className="text" onClick={() => goTo({ section: 'encyclopedia', voice: v.id })}>{v.t}</button> {v.s}</li>)}{newOnes.slice(0, 3).map(l => <li key={l.id}><button className="text" onClick={() => goTo({ cinema: { type: 'legend', id: l.id } })}>{l.title}</button> {l.below}</li>)}{sheets > 0 && <li>{sheets === 1 ? tr('One glowing page is hidden') : sheets + tr(' glowing pages are hidden')}{tr(' on the map, in the areas already open. Get close and tap them.')}</li>}</ul></>}
      <div className="latest"><p>{latest ? <>{tr('Last save: ')}<b>{when(latest.when)}</b></> : tr('You haven’t saved yet.')}</p><div className="choices snug"><button onClick={() => saveNow()}>{tr('Save now')}</button><button className="text" onClick={() => goTo({ section: 'saves' })}>{tr('All saves')}</button></div></div>
      <p className="note">{tr('Notebook of ')}{s.name}. {PLACES.filter(l => l.m <= m).length}{tr(' places open out of ')}{PLACES.length}.</p>
    </section>
  )
}
