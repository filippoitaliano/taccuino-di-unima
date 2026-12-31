import { tr } from '../i18n'
import { SHEETS, LEGENDS } from '../data/legends'
import { place } from '../data/places'
import { useM, useJournal, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { Title } from '../ui/base'

export function Legends() {
  const m = useM(), readLegends = useJournal(s => s.readLegends), found = useJournal(s => s.found), goTo = useView(v => v.goTo)
  const ap = LEGENDS.filter(l => l.m <= m), note = ap.filter(l => !l.hiddenOne), hiddenLegends = ap.filter(l => l.hiddenOne), rest = LEGENDS.length - ap.length
  // hidden legends are earned by finding sheets on the scale model
  const threshold = (i: number) => (i + 1) * 2
  return <section className="section legends"><Title>{tr('Legends')}</Title><p className="voice">{tr('Stories, myths and silences of Unova. Each one takes you on a flight over the map.')}</p>
    <ul>{note.map(l => <li key={l.id}><button className={readLegends.includes(l.id) ? 'readOne' : ''} onClick={() => { play.open(); goTo({ cinema: { type: 'legend', id: l.id } }) }}><b>{l.title}</b><span>{l.below}</span></button></li>)}</ul>
    {rest > 0 && <p className="note">{rest}{tr(' stories are waiting for you to move ahead.')}</p>}
    {hiddenLegends.length > 0 && <><h2>{tr('Hidden legends')}</h2><p>{tr('They open as you collect the glowing pages scattered over the map.')}</p><ul>{hiddenLegends.map(l => { const i = LEGENDS.filter(x => x.hiddenOne).indexOf(l), ok = found.length >= threshold(i); return <li key={l.id}><button disabled={!ok} className={readLegends.includes(l.id) ? 'readOne' : ''} onClick={() => { play.open(); goTo({ cinema: { type: 'legend', id: l.id } }) }}><b>{ok ? l.title : tr('Sealed page')}</b><span>{ok ? l.below : tr('It takes {0} pages, you have {1}', threshold(i), found.length)}</span></button></li> })}</ul></>}
    <h2>{tr('Pages found')}</h2>{found.length ? <ul className="foundAgain">{SHEETS.filter(f => found.includes(f.id)).map(f => <li key={f.id}><p>{f.t}</p><small>{place(f.l).n}</small></li>)}</ul> : <p>{tr('None, for now. The first is near the first house of the journey: look for a small light on the map and tap it.')}</p>}</section>
}
