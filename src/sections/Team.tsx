import { midSentence, tr } from '../i18n'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DEX, LEARNS, MOVES, TYPE_NAMES, sinceWhen, tmName, species, visible } from '../lib/gamedata'
import { hits, advise, effectiveness, bestMove, suggestedMoves } from '../lib/battle'
import { useM, useJournal, useView, type Member } from '../lib/state'
import { STOPS } from '../data/stops'
import { ADVICE } from '../data/teams'
import { CHALLENGES, teamOf } from '../data/challenges'
import { Portrait, Type, Title } from '../ui/base'
import { activeChallenge } from './Journey'
import { FromBag } from './Bag'
import { play } from '../lib/sounds'

/** Scoreboard: for each pair, who goes down first. */
export function Board({ enemies, mine }: { enemies: [number, number, number[]][]; mine: Member[] }) {
  if (!mine.length) return null
  return <><div className="scrollRow"><table className="board"><thead><tr><th></th>{enemies.map(([p, l], i) => <th key={i}><Portrait id={p} /><span>{species(p).n}</span><small>{tr('Lv. ')}{l}</small></th>)}</tr></thead>
    <tbody>{mine.map((x, i) => <tr key={i}><th><Portrait id={x.id} /><span>{species(x.id).n}</span></th>{enemies.map(([p, l, mv], j) => { const n = { id: p, level: l, moves: mv, iv: 25 }, a = bestMove(x, n), b = bestMove(n, x), ca = hits(a.d), cb = hits(b.d), fast = species(x.id).s[5] * x.level >= species(p).s[5] * l, ok = ca < cb || (ca === cb && fast); return <td key={j} className={ca === Infinity ? 'no' : ok ? 'yes' : cb < ca - 1 ? 'no' : 'pari'}><b>{ca === Infinity ? tr('No damage') : ca === 1 ? tr('1 hit') : tr('{0} hits', ca > 8 ? '8+' : ca)}</b><small>{a.move ? MOVES[a.move][0] : ''}</small><small>{cb === Infinity ? tr('It can’t hurt you') : tr('You resist ') + (cb > 8 ? '8+' : cb - 1)}</small></td> })}</tr>)}</tbody></table></div>
    <p className="note">{tr('An average estimate with typical stats, without items or stat changes. In blue whoever wins the head-to-head, in red whoever loses it.')}</p></>
}
export function Team() {
  const m = useM(), s = useJournal(), goTo = useView(v => v.goTo), [search, setSearch] = useState(false), [ap, setAp] = useState<number | null>(null)
  const sf = activeChallenge(m, s.starter)[0] ?? CHALLENGES.filter(x => x.m <= m && (!x.starter || x.starter === s.starter)).at(-1), level = STOPS[s.m].level
  const foes = useMemo(() => (sf ? teamOf(sf.id).map(([id, l, moves]) => ({ id, level: l, moves })) : []), [sf])
  const ideas = useMemo(() => (foes.length ? advise(m, level, foes, s.team.map(x => x.id)) : []), [m, level, foes, s.team])
  const change = (i: number, p: Partial<Member>) => s.set({ team: s.team.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const addMesh = (id: number) => { play.open(); s.set({ team: [...s.team, { id, level, moves: suggestedMoves(id, level) }] }) }
  const off = TYPE_NAMES.map((_, t) => Math.max(0, ...s.team.flatMap(x => x.moves.filter(q => MOVES[q]?.[2] !== 1).map(q => effectiveness(MOVES[q][1], [t]))))), weak = TYPE_NAMES.map((_, t) => s.team.filter(x => effectiveness(t, species(x.id).t) > 1).length - s.team.filter(x => effectiveness(t, species(x.id).t) < 1).length)
  const uncovered = off.map((v, t) => ({ v, t })).filter(x => x.v < 2), risks = weak.map((v, t) => ({ v, t })).filter(x => x.v >= 2)
  if (search) return <Choose close={() => setSearch(false)} choose={id => { addMesh(id); setSearch(false) }} />
  return <section className="section larga"><Title>{tr('Team')}</Title>
    <div className="spots">{Array.from({ length: 6 }, (_, i) => { const x = s.team[i]; if (!x) return <button key={i} className="spot emptyTimer" disabled={i > s.team.length} onClick={() => setSearch(true)}>{i === s.team.length ? tr('Add') : ''}</button>; const d = species(x.id); return <button key={i} className={'spot' + (ap === i ? ' yes' : '')} aria-expanded={ap === i} onClick={() => setAp(ap === i ? null : i)}><Portrait id={x.id} mode="liveScene" /><b>{d.n}</b><span className="types">{d.t.map(t => <Type key={t} t={t} only />)}</span><small>{tr('Lv. ')}{x.level}</small></button> })}</div>
    {s.team.length > 0 && <div className="choices"><button className="primary" onClick={() => { play.open(); goTo({ liveScene: { mode: 'group', loc: STOPS[s.m].place } }) }}>{tr('Team photo')}</button>{sf && <button onClick={() => { play.open(); goTo({ liveScene: { mode: 'battle', challenge: sf.id } }) }}>{tr('Try against ')}{sf.name}</button>}</div>}
    {ap !== null && s.team[ap] && <Edit x={s.team[ap]} change={p => change(ap, p)} open={() => goTo({ section: 'pokedex', pkmn: s.team[ap].id })} remove={() => { s.set({ team: s.team.filter((_, k) => k !== ap) }); setAp(null) }} />}
    {s.team.length > 0 && <div className="two"><div><h2>{tr('What you don’t cover')}</h2>{uncovered.length ? <><p>{tr('None of your moves hits these types hard.')}</p><div className="types">{uncovered.map(x => <Type key={x.t} t={x.t} />)}</div></> : <p>{tr('You have a super effective hit for every type. Excellent work.')}</p>}</div>
      <div><h2>{tr('What hurts you')}</h2>{risks.length ? <><p>{tr('Too many partners fear the same attacks.')}</p><div className="types">{risks.map(x => <Type key={x.t} t={x.t} />)}</div></> : <p>{tr('No shared weakness: the team is balanced.')}</p>}</div></div>}
    {sf && s.team.length > 0 && <><h2>{tr('Against ')}{sf.name}, {midSentence(sf.role.charAt(0)) + sf.role.slice(1)}</h2><Board enemies={teamOf(sf.id)} mine={s.team} /><FromBag enemies={teamOf(sf.id)} versus={sf.name} /></>}
    {sf && ideas.length > 0 && s.team.length < 6 && <><h2>{tr('Who would help you against ')}{sf.name}</h2><p>{tr('Only Pokémon you can already have, at the level of this stop.')}</p><ul className="ideas">{ideas.map(x => { const d = species(x.id); return <li key={x.id}><button className="name" onClick={() => goTo({ section: 'pokedex', pkmn: x.id })}><Portrait id={x.id} /><b>{d.n}</b><span className="types">{d.t.map(t => <Type key={t} t={t} only />)}</span></button><span>{tr('Beats ')}{x.wins}{tr(' out of ')}{foes.length}</span><button onClick={() => addMesh(x.id)}>{tr('Add')}</button></li> })}</ul></>}
    <h2>{tr('Teams already planned for you')}</h2><p>{tr('They start from your starter and are completed only with catches from Pokémon White.')}</p>
    {ADVICE[s.starter].map(c => <div className="tip" key={c.name}><h3>{c.name}</h3><p>{c.idea}</p><ol>{c.members.map(([id, q, where, why]) => { const v = q <= m, base = (() => { let b = species(id); while (b.f && !visible(b.id, m)) b = species(b.f); return b })(); return <li key={id} className={v ? '' : 'shut'}><Portrait id={v ? base.id : id} hiddenPart={!v} /><div><b>{v ? base.n : tr('Comes later')}</b>{v && <><span>{where}</span><p>{why}</p></>}</div></li> })}</ol></div>)}
  </section>
}
function Edit({ x, change, remove, open }: { x: Member; change: (p: Partial<Member>) => void; remove: () => void; open: () => void }) {
  const L = LEARNS[x.id], level = L.l.filter(q => q[0] <= x.level), ids = [...new Set([...level.map(q => q[1]), ...L.t])]
  const here = useRef<HTMLDivElement>(null); useEffect(() => { here.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [x.id])
  return <div className="edit" ref={here}><div className="levelUp"><label htmlFor="level">{tr('Level ')}{x.level}</label><input id="level" type="range" min={1} max={100} value={x.level} onChange={e => change({ level: +e.target.value })} /></div>
    <div className="four">{[0, 1, 2, 3].map(i => <select key={i} id={'move' + i} aria-label={tr('Move ') + (i + 1)} value={x.moves[i] ?? ''} onChange={e => { const n = [...x.moves]; if (e.target.value) n[i] = +e.target.value; else n.splice(i, 1); change({ moves: [...new Set(n.filter(Boolean))] }) }}><option value="">{tr('No move')}</option>{ids.map(q => <option key={q} value={q}>{MOVES[q][0]} · {TYPE_NAMES[MOVES[q][1]]}{MOVES[q][3] ? ' ' + MOVES[q][3] : ''}{level.some(z => z[1] === q) ? '' : ' (' + tmName(q) + ')'}</option>)}</select>)}</div>
    <div className="choices snug"><button onClick={() => change({ moves: suggestedMoves(x.id, x.level) })}>{tr('Recommended moves')}</button><button onClick={open}>{tr('Open page')}</button><button className="text" onClick={remove}>{tr('Remove from party')}</button></div></div>
}
function Choose({ close, choose }: { close: () => void; choose: (id: number) => void }) {
  const m = useM(), caught = useJournal(s => s.caught), sq = useJournal(s => s.team), [q, setQ] = useState('')
  const l = DEX.filter(d => (sinceWhen(d.id) <= m || caught[d.id]) && !sq.some(x => x.id === d.id) && d.n.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (caught[b.id] ?? 0) - (caught[a.id] ?? 0) || (a.u ?? 999) - (b.u ?? 999))
  return <section className="section larga"><button className="text back" onClick={close}>{tr('Back to the team')}</button><Title>{tr('Who’s coming with you?')}</Title><input id="search-sq" type="search" autoFocus placeholder={tr('Search by name')} value={q} onChange={e => setQ(e.target.value)} /><p className="note">{tr('First the ones you’ve marked as caught, then all those already within reach.')}</p>
    <ul className="grid">{l.slice(0, 160).map(d => <li key={d.id}><button className={caught[d.id] ? 'caughtIt' : ''} onClick={() => choose(d.id)}><Portrait id={d.id} /><b>{d.n}</b></button></li>)}</ul></section>
}
