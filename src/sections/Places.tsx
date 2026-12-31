import { tr } from '../i18n'
import { useState } from 'react'
import { PLACES, place, type Note } from '../data/places'
import { ENTRIES } from '../data/encyclopedia'
import { useM, useJournal, useSky, useView } from '../lib/state'
import { METHODS, SINGLES, ENCOUNTER_ZONES, species, visible } from '../lib/gamedata'
import { SEASONS } from '../lib/time'
import { play } from '../lib/sounds'
import { Bar, Portrait, Title } from '../ui/base'

const NOTE: Record<Note, string> = { item: tr('Item@@place'), person: tr('Person'), gameEvent: tr('Event'), secret: tr('Secret'), tip: tr('Tip'), legend: tr('Legendary') }
export function Places() {
  const m = useM(), id = useView(v => v.place), goTo = useView(v => v.goTo), [q, setQ] = useState('')
  if (id) return <InfoCard id={id} />
  const opened = PLACES.filter(l => l.m <= m && l.n.toLowerCase().includes(q.toLowerCase()))
  const groups = [[tr('Cities and towns'), ['city']], [tr('Routes'), ['route']], [tr('Caves, woods and ruins'), ['cave', 'forest', 'ruin']], [tr('Buildings, bridges and waters'), ['building', 'bridge', 'water']]] as const
  return <section className="section"><Title>{tr('Places')}</Title><p>{tr('Tap a sign on the map or choose from here.')}</p><input id="search-place" type="search" placeholder={tr('Search for a place')} value={q} onChange={e => setQ(e.target.value)} />
    {groups.map(([t, k]) => { const l = opened.filter(x => (k as readonly string[]).includes(x.k)); return l.length > 0 && <div key={t}><h2>{t}</h2><ul className="catalogue">{l.map(x => <li key={x.id}><button onClick={() => goTo({ place: x.id })}><b>{x.n}</b><span>{x.d}</span></button></li>)}</ul></div> })}
    {!opened.length && <p className="note">{tr('No open place with this name. If it exists, it’s still under the clouds.')}</p>}
    {m < 28 && <p className="note">{PLACES.filter(l => l.m > m).length}{tr(' places are still under the clouds.')}</p>}</section>
}
function InfoCard({ id }: { id: string }) {
  const l = place(id), m = useM(), goTo = useView(v => v.goTo), { season } = useSky(), done = useJournal(s => s.done), toggle = useJournal(s => s.toggle), caught = useJournal(s => s.caught), team = useJournal(s => s.team.length), [st, setSt] = useState(season)
  if (l.m > m) return <section className="section"><Title>{tr('Under the clouds')}</Title><p>{tr('This place is discovered later, by getting there.')}</p><button onClick={() => goTo({ place: null })}>{tr('All places')}</button></section>
  const zones = ENCOUNTER_ZONES.filter(z => z.loc === id && z.m <= m), after = ENCOUNTER_ZONES.filter(z => z.loc === id && z.m > m).length, change = zones.some(z => z.rowsOf.some(r => new Set(r.r).size > 1)), note = l.p.filter(p => p[0] <= m), coveredOnes = l.p.length - note.length
  const singles = SINGLES.filter(u => u[1] === id && u[2] <= m)
  return <section className="section"><button className="text back" onClick={() => goTo({ place: null })}>{tr('All places')}</button><Title>{l.n}</Title><p className="voice">{l.d}</p>
    <div className="choices">{zones.length > 0 && <button className="primary" onClick={() => { play.open(); goTo({ liveScene: { mode: 'encounter', loc: id } }) }}>{l.k === 'water' || l.k === 'bridge' ? tr('Go into the water') : l.k === 'cave' ? tr('Enter the cave') : tr('Step into the tall grass')}</button>}{team > 0 && <button onClick={() => { play.open(); goTo({ liveScene: { mode: 'group', loc: id } }) }}>{tr('Team photo here')}</button>}</div>
    {note.length > 0 && <ul className="notes">{note.map(([, k, t]) => { const c = id + ':' + l.p.findIndex(p => p[2] === t), tick = k === 'item' || k === 'legend'; return <li key={c} className={k + (done[c] ? ' isDone' : '')}><b>{NOTE[k]}</b><span>{t}</span>{tick && <label className="tick"><input id={'n-' + c} type="checkbox" checked={!!done[c]} onChange={() => toggle('done', c)} /><span className="srOnly">{tr('Done')}</span></label>}</li> })}</ul>}
    {coveredOnes > 0 && <p className="note">{coveredOnes === 1 ? tr('One more thing is waiting for you') : tr('{0} more things are waiting for you', coveredOnes)}{tr(' here, later in the story.')}</p>}
    {ENTRIES.some(v => v.l === l.id && v.m <= m) && <><h2>{tr('In the encyclopedia')}</h2><div className="closeOnes">{ENTRIES.filter(v => v.l === l.id && v.m <= m).map(v => <button key={v.id} onClick={() => { play.tick(); goTo({ section: 'encyclopedia', voice: v.id }) }}><b>{v.t}</b><span>{v.s}</span></button>)}</div></>}
    {singles.length > 0 && <><h2>{tr('Gifts and one-time encounters')}</h2><ul className="encounters">{singles.map(u => <li key={u[0] + u[4]}><button onClick={() => goTo({ section: 'pokedex', pkmn: u[0] })}><Portrait id={u[0]} /><b>{species(u[0]).n}</b><span>{tr('Lv. ')}{u[3]}. {u[4]}</span></button></li>)}</ul></>}
    {zones.length > 0 && <><Title dx={change ? <div className="segments">{SEASONS.map((s, i) => <button key={s} className={st === i ? 'yes' : ''} aria-pressed={st === i} onClick={() => setSt(i)}>{s}</button>)}</div> : undefined}><span className="how-h2">{tr('Wild Pokémon')}</span></Title>
      {zones.map((z, i) => { const r = z.rowsOf.filter(x => x.r[st] > 0).sort((a, b) => b.r[st] - a.r[st]); return r.length > 0 && <div key={i} className="zone"><h3>{METHODS[z.met]}{z.zone && <span>, {z.zone.toLowerCase()}</span>}</h3><ul className="encounters">{r.map(x => <li key={x.p} className={caught[x.p] ? 'caughtIt' : ''}><button onClick={() => goTo({ section: 'pokedex', pkmn: x.p })}><Portrait id={x.p} hiddenPart={!visible(x.p, m)} /><b>{species(x.p).n}</b><span>{tr('Lv. ')}{x.a === x.b ? x.a : `${x.a}–${x.b}`}</span><Bar v={x.r[st]} max={100} /><em>{x.r[st]}%</em></button></li>)}</ul></div> })}</>}
    {after > 0 && <p className="note">{tr('There are more encounters here, and they open later.')}</p>}</section>
}
