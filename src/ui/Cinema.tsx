import { tr } from '../i18n'
import { useEffect, useState } from 'react'
import { ENTRIES } from '../data/encyclopedia'
import { STOPS } from '../data/stops'
import { SHEETS, LEGENDS } from '../data/legends'
import { PLACES } from '../data/places'
import { useJournal, useView } from '../lib/state'
import { DEX, sinceWhen } from '../lib/gamedata'
import { play } from '../lib/sounds'
import { useSaves } from '../lib/saves'
import { theWorld } from './Scene'
import { Portrait, Stamp, MEDAL_KIND } from './base'
import { useDiary } from '../lib/diary'
import { diarySteps } from '../sections/Companions'

export function Cinema() {
  const c = useView(v => v.cinema), goTo = useView(v => v.goTo)
  useEffect(() => { if (!c) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') goTo({ cinema: null }) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [c, goTo])
  if (!c) return null
  return <div className="curtain" role="dialog" aria-modal="true">{c.type === 'legend' ? <Story key={c.id} id={c.id} /> : c.type === 'diary' ? <Relive /> : c.type === 'stop' ? <Arrival m={c.m} /> : <FoundIt id={c.id} />}</div>
}
function Story({ id }: { id: string }) {
  const l = LEGENDS.find(x => x.id === id)!, [i, setI] = useState(0), p = l.steps[i], goTo = useView(v => v.goTo), isLast = i === l.steps.length - 1
  useEffect(() => { theWorld()?.goTo(p.l, { gap: 27 + (i % 2) * 7, az: (i % 3) * 0.24 - 0.24, polar: 1.02, dur: 3.6 }) }, [i, p.l])
  const forward = () => { play.tick(); if (!isLast) setI(i + 1); else { const s = useJournal.getState(); if (!s.readLegends.includes(id)) s.set({ readLegends: [...s.readLegends, id] }); goTo({ cinema: null }) } }
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') forward(); if (e.key === 'ArrowLeft' && i) setI(i - 1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  return <div className="story"><h2>{l.title}</h2><p key={i} className="voice">{p.t}</p>
    <div className="steps"><button className="light" onClick={() => goTo({ cinema: null })}>{tr('Close')}</button><span>{l.steps.map((_, k) => <i key={k} className={k <= i ? 'yes' : ''} />)}</span><span className="rightSide">{i > 0 && <button className="light" onClick={() => setI(i - 1)}>{tr('Back')}</button>}<button className="primary" autoFocus onClick={forward}>{isLast ? tr('End') : tr('Continue')}</button></span></div></div>
}
/** The real journey, seen again from above: it moves on by itself, one leg after another. */
function Relive() {
  const d = useDiary(s => s.d), [steps] = useState(() => (d ? diarySteps(d) : [])), [i, setI] = useState(0), [still, setStill] = useState(false), p = steps[i], goTo = useView(v => v.goTo), isLast = i === steps.length - 1
  useEffect(() => { if (!p) return; const w = theWorld(); w?.goTo(p.l, { gap: 25 + (i % 3) * 6, az: (i % 3) * 0.24 - 0.24, polar: 0.98, dur: 3 }); if (i) play.tick(); if (still || isLast) return; const t = setTimeout(() => setI(i + 1), 3400 + p.t.length * 38); return () => clearTimeout(t) }, [i, p, still, isLast])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' && !isLast) setI(i + 1); if (e.key === 'ArrowLeft' && i) setI(i - 1); if (e.key === ' ') { e.preventDefault(); setStill(!still) } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  if (!p) return null
  return <div className="story relive"><h2>{tr('Your journey')}</h2><div className="rowOf-relive" key={i}>{p.who && <Portrait id={p.who} mode="liveScene" />}<p className="voice">{p.t}</p></div><div className="steps"><button className="light" onClick={() => goTo({ cinema: null })}>{tr('Close')}</button><span>{steps.map((_, k) => <i key={k} className={k <= i ? 'yes' : ''} />)}</span><span className="rightSide">{isLast ? <button className="primary" autoFocus onClick={() => goTo({ cinema: null })}>{tr('End')}</button> : <><button className="light" onClick={() => setStill(!still)}>{still ? tr('Resume') : tr('Pause')}</button><button className="primary" autoFocus onClick={() => setI(i + 1)}>{tr('Next@@step')}</button></>}</span></div></div>
}
function Arrival({ m }: { m: number }) {
  const f = STOPS[m], goTo = useView(v => v.goTo), starter = useJournal(s => s.m), savedAt = useSaves(x => x.list.some(s => s.kind === 'stage' && s.data.m === m && Date.now() - s.when < 6e5))
  const places = PLACES.filter(l => l.m === m).length, leg = LEGENDS.filter(l => l.m === m).length, pk = DEX.filter(d => sinceWhen(d.id) === m).length, st = ENTRIES.filter(v => v.m === m).length
  const entries = [places && tr('{0} {1} on the map', places, places > 1 ? tr('places') : tr('place')), pk && tr('{0} Pokémon in the Pokédex', pk), leg && tr('{0} {1} to hear', leg, leg > 1 ? tr('legends') : tr('legend')), st && tr('{0} {1} in the encyclopedia', st, st > 1 ? tr('stars') : tr('star'))].filter(Boolean)
  return <div className="arrival">{f.badge && <div className="printed"><Stamp name={f.badge} type={MEDAL_KIND[f.badge]} /></div>}<h2>{f.badge ? tr('Badge: ') + f.badge : f.name}</h2><p className="voice">{f.echo}</p>
    {entries.length > 0 && <p className="arrivals">{tr('Now open: ')}{entries.join(', ')}.</p>}<p className={'savedAt' + (savedAt ? '' : ' no')}>{savedAt ? tr('Saved automatically') : tr('The browser won’t let me save: download a file from the Saves page')}</p><button className="primary big" autoFocus onClick={() => { play.tick(); const live = useView.getState(); goTo(live.from3ds ? { cinema: null } : { cinema: null, section: 'travel' }); theWorld()?.visit(live.where ?? STOPS[starter].place) }}>{tr('Resume the journey')}</button></div>
}
function FoundIt({ id }: { id: string }) {
  const f = SHEETS.find(x => x.id === id)!, goTo = useView(v => v.goTo), n = useJournal(s => s.found.length)
  return <div className="foundIt"><div className="ticket"><p>{f.t}</p><small>{tr('Page ')}{n}{tr(' of ')}{SHEETS.length}</small></div><button className="primary" autoFocus onClick={() => goTo({ cinema: null })}>{tr('Put it in the notebook')}</button></div>
}
