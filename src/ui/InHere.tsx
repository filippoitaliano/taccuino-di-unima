// On the map, when the player is inside a building and the scene is not open: a tag to step in, or to say which place it is.
import { tr } from '../i18n'
import { useState } from 'react'
import { place } from '../data/places'
import { SPOT_NAMES } from '../lib/buildings'
import { useJournal, useView } from '../lib/state'
import { useLive } from '../lib/live'
import { play } from '../lib/sounds'
import { Which } from './Interior'
import { enterHere, useDirector } from './director'

export function InHere() {
  const q = useDirector(r => r.spot), zone = useDirector(r => !!r.zone), liveScene = useView(v => !!v.liveScene || !!v.cinema || v.planetarium), battle = useLive(d => !!d.battle), m = useJournal(s => s.m), [ask, setAsk] = useState(false); if (!q || liveScene || battle || zone || place(q.loc).m > m) return null
  return <div className="here-inside"><div><b>{q.type ? SPOT_NAMES[q.type] : q.doubt ? tr('What place is this?') : tr('A new place')}</b>{(q.type || !q.doubt) && <button className="primary" onClick={enterHere}>{tr('Enter')}</button>}{!q.type && <button onClick={() => { play.tick(); setAsk(!ask) }} aria-expanded={ask}>{tr('I’ll tell you')}</button>}</div>{ask && !q.type && <Which map={q.map} loc={q.loc} doubt={q.doubt} isDone={() => setAsk(false)} />}</div>
}
