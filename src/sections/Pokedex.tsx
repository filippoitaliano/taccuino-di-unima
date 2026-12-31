import { num, tr } from '../i18n'
import { useMemo, useState } from 'react'
import { DEX, LEARNS, METHODS, MOVES, STAT, TYPE_NAMES, UNOVA_DEX, elsewhere, sinceWhen, whereYou, family, tmName, species, visible } from '../lib/gamedata'
import { effectiveness, suggestedMoves } from '../lib/battle'
import { useM, useJournal, useSky, useView } from '../lib/state'
import { place } from '../data/places'
import { STOPS } from '../data/stops'
import { Bar, MyImage, Portrait, Type, Title, TINTS } from '../ui/base'
import { urlCry } from '../lib/images'
import { play } from '../lib/sounds'
import { useVoice } from '../lib/dex-voice'
import { INSPIRATIONS } from '../data/inspirations'
import { ENTRIES } from '../data/encyclopedia'
import { ABILITY_TEXTS } from '../data/abilities'
import { GROWTH, GROUPS } from '../lib/lore'

export function Pokedex() {
  const id = useView(v => v.pkmn), m = useM()
  return id && visible(id, m) ? <InfoCard id={id} key={id} /> : <Catalogue />
}
function Catalogue() {
  const m = useM(), goTo = useView(v => v.goTo), caught = useJournal(s => s.caught), seen = useJournal(s => s.seen), [q, setQ] = useState(''), [t, setT] = useState(-1), [f, setF] = useState<'everyone' | 'mancanti' | 'caught'>('everyone'), [national, setNational] = useState(false)
  const base = national ? DEX : UNOVA_DEX
  const l = useMemo(() => base.filter(d => { const v = visible(d.id, m); if ((q || t >= 0 || f !== 'everyone') && !v) return false; return (!q || d.n.toLowerCase().includes(q.toLowerCase())) && (t < 0 || d.t.includes(t)) && (f === 'everyone' || (f === 'caught') === !!caught[d.id]) }), [base, q, t, f, m, caught])
  const atK = base.filter(d => sinceWhen(d.id) <= m).length, n = base.filter(d => caught[d.id]).length
  return <section className="section larga"><Title dx={m >= 27 ? <div className="segments"><button className={national ? '' : 'yes'} onClick={() => setNational(false)}>{tr('Unova')}</button><button className={national ? 'yes' : ''} onClick={() => setNational(true)}>{tr('National')}</button></div> : undefined}>{tr('Pokédex')}</Title>
    <p className="big-text">{tr('You have ')}{n}{tr('. Right now you can have ')}{atK}{tr(', the rest is covered.')}</p><Bar v={n} max={atK} c="var(--action)" />
    <div className="filters"><input id="search-pk" type="search" placeholder={tr('Search by name')} value={q} onChange={e => setQ(e.target.value)} />
      <select id="type-pk" value={t} onChange={e => setT(+e.target.value)} aria-label={tr('Type')}><option value={-1}>{tr('All types')}</option>{TYPE_NAMES.map((x, i) => <option key={x} value={i}>{x}</option>)}</select>
      <div className="segments">{([['everyone', tr('All')], ['mancanti', tr('To catch')], ['caught', tr('Caught')]] as const).map(([k, n]) => <button key={k} className={f === k ? 'yes' : ''} aria-pressed={f === k} onClick={() => setF(k)}>{n}</button>)}</div></div>
    <ul className="grid">{l.map(d => { const v = visible(d.id, m); return <li key={d.id}><button disabled={!v} className={(caught[d.id] ? 'caughtIt ' : seen[d.id] ? 'wasSeen ' : '') + (v ? '' : 'shut')} onClick={() => { play.tick(); goTo({ pkmn: d.id }) }}><small>{national ? d.id : String(d.u).padStart(3, '0')}</small><Portrait id={d.id} hiddenPart={!v} /><b>{v ? d.n : tr('Covered')}</b></button></li> })}</ul>
    {!l.length && <p className="note">{tr('No Pokémon among those already discovered matches the filters.')}</p>}</section>
}
function InfoCard({ id }: { id: number }) {
  const d = species(id), m = useM(), s = useJournal(), goTo = useView(v => v.goTo), { season } = useSky(), [tab, setTab] = useState<'where' | 'storyLine' | 'battle' | 'moves'>('where'), where = whereYou(id, m), alt = elsewhere(id)
  const total = d.s.reduce((a, b) => a + b, 0), relatives = family(id), weaknesses = TYPE_NAMES.map((_, i) => ({ i, x: effectiveness(i, d.t) }))
  const inTeam = s.team.some(x => x.id === id), level = STOPS[s.m].level, L = LEARNS[id]
  const heading = () => { const a = new Audio(urlCry(id)); a.volume = 0.4; a.play().catch(() => {}) }
  const group = (f: (x: number) => boolean) => weaknesses.filter(x => f(x.x))
  return <section className="section sheetOf"><button className="text back" onClick={() => goTo({ pkmn: null })}>{tr('The whole Pokédex')}</button>
    <div className="hero" style={{ background: `linear-gradient(118deg, ${TINTS[d.t[0]]} 0 56%, ${TINTS[d.t[1] ?? d.t[0]]} 56% 100%)` }}><div><small>{d.u !== null ? tr('No. ') + String(d.u).padStart(3, '0') : tr('National ') + d.id}</small><h1 style={d.n.length > 8 ? { fontSize: 'clamp(20px,5.8cqi,42px)' } : undefined}>{d.n}</h1><div className="types">{d.t.map(t => <Type key={t} t={t} />)}</div><button className="liveScene-here" onClick={() => { play.open(); goTo({ liveScene: { mode: 'real', id } }) }}>{tr('See it live')}</button></div><div className="figure"><Portrait id={id} mode="tavola" /></div></div>
    <div className="choices snug"><button className={s.caught[id] ? 'yes' : 'primary'} aria-pressed={!!s.caught[id]} onClick={() => { play.open(); s.toggle('caught', id) }}>{s.caught[id] ? tr('Caught@@one') : tr('Mark as caught')}</button><button className={s.seen[id] ? 'yes' : ''} aria-pressed={!!s.seen[id]} onClick={() => s.toggle('seen', id)}>{s.seen[id] ? tr('Seen') : tr('Mark as seen')}</button>
      <button disabled={inTeam || s.team.length > 5} onClick={() => { play.open(); s.set({ team: [...s.team, { id, level, moves: suggestedMoves(id, level) }] }) }}>{inTeam ? tr('In your party') : s.team.length > 5 ? tr('Party full') : tr('Add to party')}</button>{s.images && <button onClick={heading}>{tr('Cry')}</button>}</div>
    <MyImage k={'p' + id} />
    <div className="infoCards" role="tablist">{([['where', tr('Where to find it')], ['storyLine', tr('Story')], ['battle', tr('In battle')], ['moves', tr('Moves')]] as const).map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
    {tab === 'where' && <>
      {where.singles.map(u => <button key={u[1] + u[4]} className="rowOf-action" onClick={() => goTo({ section: 'places', place: u[1] })}><b>{place(u[1]).n}</b><span>{tr('Lv. ')}{u[3]}. {u[4]}</span></button>)}
      {where.zones.map((z, i) => { const r = z.rowsOf.find(x => x.p === id)!, now = r.r[season]; return <button key={i} className="rowOf-action" onClick={() => goTo({ section: 'places', place: z.loc })}><b>{place(z.loc).n}</b><span>{METHODS[z.met]}{z.zone && ', ' + z.zone.toLowerCase()}{tr('. Lv. ')}{r.a === r.b ? r.a : `${r.a}–${r.b}`}</span><em>{now ? now + '%' : tr('Another season')}</em></button> })}
      {!where.singles.length && !where.zones.length && <p>{alt ?? (d.f && sinceWhen(id) < 99 ? (where.coveredOnes > 0 ? tr('For now you only get it by evolving.') : tr('Not found in the wild: you get it by evolving.')) : tr('Not found in Pokémon White: it comes from trades, Poké Transfer or past events.'))}</p>}
      {where.coveredOnes > 0 && <p className="note">{tr('Later in the story you’ll meet it elsewhere too.')}</p>}
      <h2>{tr('Evolutions')}</h2><div className="evo">{relatives.map((g, i) => <div key={i}>{g.map(x => { const v = visible(x.id, m) || m >= 27; return <button key={x.id} disabled={!v} className={x.id === id ? 'here' : ''} onClick={() => goTo({ pkmn: x.id })}>{x.e && <small>{v ? x.e : tr('evolves later')}</small>}<Portrait id={x.id} hiddenPart={!v} /><b>{v ? x.n : '???'}</b></button> })}</div>)}</div>
      <h2>{tr('How to catch it')}</h2><p>{tr('Catch rate ')}{d.c}{tr(' out of 255. ')}{d.c >= 150 ? tr('Ordinary Poké Balls are enough.') : d.c >= 75 ? tr('Lower its HP and almost any Ball will do.') : d.c >= 25 ? tr('Weaken it and put it to sleep: a suitable Ball pays off.') : tr('Very hard: save, bring Dusk Balls or Timer Balls and lots of patience.')}</p></>}
    {tab === 'storyLine' && <StoryLine id={id} />}
    {tab === 'battle' && <><h2>{tr('Base stats, total ')}{total}</h2><div className="stat">{d.s.map((v, i) => <div key={i}><span>{STAT[i]}</span><b>{v}</b><Bar v={v} max={160} c={TINTS[d.t[0]]} /></div>)}</div>
      <h2>{tr('Abilities')}</h2><dl className="done-voice">{[...new Set(d.a)].map(a => <div key={a}><dt>{a}</dt><dd>{ABILITY_TEXTS[a]}</dd></div>)}{d.h && <div><dt>{d.h}<br /><small>{tr('special')}</small></dt><dd>{ABILITY_TEXTS[d.h]}</dd></div>}</dl>
      <h2>{tr('How much it takes')}</h2>{([[tr('Quadruple'), group(x => x === 4)], [tr('Double'), group(x => x === 2)], [tr('Half'), group(x => x === 0.5)], [tr('A quarter'), group(x => x === 0.25)], [tr('Nothing'), group(x => x === 0)]] as const).map(([n, g]) => g.length > 0 && <div key={n} className="takeHit"><b>{n}</b><div className="types">{g.map(x => <Type key={x.i} t={x.i} />)}</div></div>)}</>}
    {tab === 'moves' && L && <><h2>{tr('By leveling up')}</h2><Table rowsOf={L.l.map(([l, x]) => [l === 1 ? tr('Start') : tr('Lv. ') + l, x])} /><h2>{tr('With TMs and HMs')}</h2><Table rowsOf={L.t.map(x => [tmName(x) ?? '', x])} /></>}
  </section>
}
/** Who it is, even before what it can do: origin of the name, original entry, habits. */
function StoryLine({ id }: { id: number }) {
  const d = species(id), m = useM(), goTo = useView(v => v.goTo), inspiration = INSPIRATIONS[id], said = useVoice(id), entries = ENTRIES.filter(v => v.m <= m && v.pk?.includes(id)), eggs = d.gu.filter(g => g !== 15)
  return <>{inspiration && <div className="birth"><p><b>{tr('The name.')}</b> {inspiration[0]}</p><p>{inspiration[1]}</p></div>}
    {said && said.length > 0 && <figure className="quote-dex">{said.map(t => <blockquote key={t}>{t}</blockquote>)}<figcaption>{tr('From the game’s Pokédex, read online from PokeAPI.')}</figcaption></figure>}
    <dl className="done-voice">{d.gn && <div><dt>{tr('Category')}</dt><dd>{tr('Pokémon ')}{d.gn}</dd></div>}<div><dt>{tr('Height and weight')}</dt><dd>{num(d.ht / 10)} m, {num(d.w / 10)}{tr(' kg')}</dd></div><div><dt>{tr('Growth')}</dt><dd>{GROWTH[d.cr]}</dd></div><div><dt>{tr('Eggs')}</dt><dd>{eggs.length ? eggs.map(g => GROUPS[g]).join(tr(' and ')) : tr('It has none')}</dd></div><div><dt>{tr('If you beat it')}</dt><dd>{d.y.map(([s, n]) => `+${n} ${STAT[s]}`).join(', ') || tr('No base points')}</dd></div></dl>
    {entries.length > 0 && <><h2>{tr('The encyclopedia mentions it')}</h2><div className="closeOnes">{entries.map(v => <button key={v.id} onClick={() => { play.tick(); goTo({ section: 'encyclopedia', voice: v.id }) }}><b>{v.t}</b><span>{v.s}</span></button>)}</div></>}</>
}
const Table = ({ rowsOf }: { rowsOf: [string, number][] }) => <table className="moves"><thead><tr><th>{tr('When')}</th><th>{tr('Move')}</th><th>{tr('Power')}</th><th>{tr('Acc.')}</th></tr></thead><tbody>{rowsOf.map(([q, x], i) => { const y = MOVES[x]; return <tr key={i}><td>{q}</td><td><Type t={y[1]} only /> {y[0]}</td><td>{y[2] === 1 ? tr('Status@@all') : y[3] || tr('Varies')}</td><td>{y[4] || '—'}</td></tr> })}</tbody></table>
