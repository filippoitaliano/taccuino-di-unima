import { num, tr } from '../i18n'
import { purposeOf } from '../lib/items'
import { Item } from '../ui/item'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, ENTRIES, voice, type Category, type Entry } from '../data/encyclopedia'
import { ABILITY_TEXTS } from '../data/abilities'
import { ITEM_TEXTS } from '../data/held-items'
import { place } from '../data/places'
import { SKY, FIGURES, GROUPS, beside, search, complete, whereToTrain, light, crossRefs, type Constellation, type FoundIt } from '../lib/lore'
import { DEX, LEARNS, METHODS, MOVES, STAT, TYPE_NAMES, UNOVA_DEX, tmName, species, visible } from '../lib/gamedata'
import { NATURES } from '../lib/gen5'
import { ITEMS, amount } from '../lib/bag'
import { useCartridge } from '../lib/cartridge'
import { useM, useJournal, useSky, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { Portrait, Type, Title } from '../ui/base'
import { fieldNotes, withName, destinationOf, useMemory } from '../lib/juniper'
import { Bust, DESTINATION_NAMES, goToDest } from '../ui/Juniper'

/** Marks an entry as read and, if it completes its figure, celebrates it. */
export function read(id: string) {
  const s = useJournal.getState(), v = voice(id); if (!v || s.entries.includes(id)) return
  const readOnes = [...s.entries, id]; s.set({ entries: readOnes })
  if (complete(v.c, readOnes)) { play.stop(); useView.getState().goTo({ notice: { text: tr('Constellation complete: {0}.', CATEGORIES[v.c].n) } }) }
}
const chance = (m: number, readOnes: string[]) => { const a = ENTRIES.filter(v => v.m <= m), n = a.filter(v => !readOnes.includes(v.id)), l = n.length ? n : a; return l[Math.floor(Math.random() * l.length)].id }

/** A drawn constellation: antique engraving below, tappable stars above. */
export function Figure({ q, isOn, up, choose, smallOne }: { q: Constellation; isOn?: string | null; up?: (id: string | null) => void; choose?: (id: string) => void; smallOne?: boolean }) {
  const m = useM(), readOnes = useJournal(s => s.entries), l = q.stars.map(s => light(s.v, m, readOnes)), fullOne = complete(q.c, readOnes)
  return <svg className={'figure-c' + (fullOne ? ' fullOne' : '') + (smallOne ? ' smallOne' : '')} viewBox="-3 -1 106 102" role={smallOne ? 'presentation' : 'group'} aria-label={smallOne ? undefined : CATEGORIES[q.c].n}>
    <path className="engraving" d={FIGURES[q.c].drawing} />
    {q.lines.map(([a, b], i) => <line key={i} className={l[a] === 'readOne' && l[b] === 'readOne' ? 'liveData' : l[a] !== 'covered' && l[b] !== 'covered' ? 'isOpen' : ''} x1={q.stars[a].x} y1={q.stars[a].y} x2={q.stars[b].x} y2={q.stars[b].y} />)}
    {q.stars.map((s, i) => { const c = l[i] === 'covered', sel = isOn === s.v.id
      return <g key={s.v.id} className={'star ' + l[i] + (sel ? ' choice' : '')} style={{ '--f': (i * 0.37) % 1 } as React.CSSProperties} transform={`translate(${s.x} ${s.y})`} onPointerEnter={() => !c && up?.(s.v.id)} onPointerLeave={() => up?.(null)} onClick={choose && !c ? () => choose(s.v.id) : undefined}>{!smallOne && <circle className="grip" r="5.4" />}<circle className="alone" r={c ? 0 : sel ? 6 : 3.6} />{c ? <circle r=".7" /> : <path d={`M0-${sel ? 4.4 : 2.9}Q.35-.35 ${sel ? 4.4 : 2.9} 0 .35.35 0 ${sel ? 4.4 : 2.9}-.35.35-${sel ? 4.4 : 2.9} 0-.35-.35 0-${sel ? 4.4 : 2.9}Z`} />}</g> })}</svg>
}

const Text = ({ t, m }: { t: string; m: number }) => { const goTo = useView(v => v.goTo), goes = (p: Parameters<typeof goTo>[0]) => { play.tick(); goTo({ ...p, planetarium: false }) }
  return <p>{crossRefs(t, m).map((x, i) => typeof x === 'string' ? x : <button key={i} className="crossRef" onClick={() => goes(x.t === 'pk' ? { section: 'pokedex', pkmn: x.id } : { section: 'places', place: x.id })}>{x.n}</button>)}</p> }

/** The page of an entry. It lives in the panel and, just the same, inside the planetarium. */
export function Page({ v, open, tall = true }: { v: Entry; open: (id: string) => void; tall?: boolean }) {
  const m = useM(), goTo = useView(x => x.goTo), readOnes = useJournal(s => s.entries), q = SKY.find(c => c.c === v.c)!, pk = (v.pk ?? []).filter(p => visible(p, m)), nearbyStars = (v.v ?? []).map(voice).filter((x): x is Entry => !!x), ap = nearbyStars.filter(x => x.m <= m), before = beside(v.id, -1, m), after = beside(v.id, 1, m)
  useEffect(() => { play.sheet(); const t = setTimeout(() => read(v.id), 900); return () => clearTimeout(t) }, [v.id])
  return <article className="page-voice" key={v.id}>
    <header className={tall ? 'sky-voice' : 'head-voice'}>{tall && <Figure q={q} isOn={v.id} smallOne />}<div><small>{CATEGORIES[v.c].n}{tr(', star ')}{q.stars.findIndex(s => s.v.id === v.id) + 1}{tr(' of ')}{q.stars.length}</small><h1>{v.t}</h1><p className="voice">{v.s}</p></div></header>
    <div className="body-voice">{v.p.map((t, i) => <Text key={i} t={t} m={m} />)}</div>
    {v.f && <dl className="done-voice">{v.f.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
    {pk.length > 0 && <div className="portraits-voice">{pk.map(p => <button key={p} onClick={() => { play.tick(); goTo({ section: 'pokedex', pkmn: p, planetarium: false }) }}><Portrait id={p} mode="liveScene" /><b>{species(p).n}</b></button>)}</div>}
    {v.l && place(v.l).m <= m && <button className="rowOf-action" onClick={() => { play.open(); goTo({ section: 'places', place: v.l!, planetarium: false }) }}><b>{place(v.l).n}</b><span>{tr('See it on the map')}</span></button>}
    {nearbyStars.length > 0 && <><h2>{tr('Nearby stars')}</h2><div className="closeOnes">{ap.map(x => <button key={x.id} className={readOnes.includes(x.id) ? 'readOne' : ''} onClick={() => open(x.id)}><b>{x.t}</b><span>{x.s}</span></button>)}{nearbyStars.length > ap.length && <p className="note">{nearbyStars.length - ap.length === 1 ? tr('One more lights up') : tr('{0} more light up', nearbyStars.length - ap.length)}{tr(' further along the journey.')}</p>}</div></>}
    <div className="choices">{before && <button onClick={() => open(before)}>{tr('Previous')}</button>}{after && <button onClick={() => open(after)}>{tr('Next')}</button>}<button onClick={() => open(chance(m, readOnes))}>{tr('A random one')}</button></div>
  </article>
}

type InfoCard = 'stars' | 'moves' | 'ability' | 'natures' | 'tools' | 'training' | 'eggs' | 'juniper'
const INFO_CARDS: [InfoCard, string][] = [['stars', tr('The sky')], ['juniper', tr('Juniper’s notes')], ['training', tr('Where to train')], ['moves', tr('Moves')], ['ability', tr('Abilities')], ['natures', tr('Natures')], ['tools', tr('Tools')], ['eggs', tr('Eggs')]]
export function Encyclopedia() {
  const m = useM(), id = useView(v => v.voice), goTo = useView(v => v.goTo), last = useRef<Category | null>(null), [tab, setTab] = useState<InfoCard>('stars'), [q, setQ] = useState(''), [view, setView] = useState(''), v = id ? voice(id) : undefined
  const open = (x: string) => { play.tick(); last.current = voice(x)!.c; goTo({ voice: x }) }
  useEffect(() => { if (id || !last.current) return; const c = last.current; const t = setTimeout(() => document.getElementById('fig-' + c)?.scrollIntoView({ block: 'start' }), 30); return () => clearTimeout(t) }, [id])
  if (v && v.m <= m) return <section className="section encyclopedia"><button className="text back" onClick={() => goTo({ voice: null })}>{tr('The whole sky')}</button><Page v={v} open={open} /></section>
  const goes = (x: FoundIt) => { setQ(''); play.tick(); if (x.t === 'voice') open(x.id); else if (x.t === 'pokemon') goTo({ section: 'pokedex', pkmn: +x.id }); else if (x.t === 'place') goTo({ section: 'places', place: x.id }); else { setView(x.n); setTab(x.t === 'move' ? 'moves' : x.t === 'ability' ? 'ability' : 'tools') } }
  const found = search(q, m)
  return <section className="section encyclopedia"><Title>{tr('Encyclopedia')}</Title>
    <div className="search-everything"><input id="search-all" type="search" placeholder={tr('Search entries, Pokémon, places, moves, items')} value={q} onChange={e => setQ(e.target.value)} aria-label={tr('Search the whole notebook')} />
      {q.trim().length > 1 && <ul>{found.map(x => <li key={x.t + x.id}><button onClick={() => goes(x)}>{x.t === 'pokemon' ? <Portrait id={+x.id} /> : <i className={'sign ' + x.t} aria-hidden />}<b>{x.n}</b><span>{x.s}</span></button></li>)}{!found.length && <li className="note">{tr('Nothing, among what you can already know.')}</li>}</ul>}</div>
    <div className="infoCards" role="tablist">{INFO_CARDS.map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { play.tick(); setView(''); setTab(k) }}>{n}</button>)}</div>
    {tab === 'stars' ? <Stars open={open} /> : tab === 'moves' ? <Moves from={view} key={view} /> : tab === 'ability' ? <Ability from={view} key={view} /> : tab === 'natures' ? <Natures /> : tab === 'tools' ? <Things from={view} key={view} /> : tab === 'training' ? <Training /> : tab === 'juniper' ? <FieldNotes /> : <Eggs />}
  </section>
}

/** What the Professor has already told: whoever was looking at the 3DS can read it again in peace. */
function FieldNotes() {
  const journey = useJournal(s => s.journey), name = useJournal(s => s.name), m = useM(), said = useMemory(x => x.said[journey]), l = useMemo(() => fieldNotes(said ?? []), [said])
  return <div className="fieldNotes-ar"><div className="head-fieldNotes"><Bust u={l.length ? 'happy' : 'think'} /><p className="voice">{l.length ? tr('Did you miss it while you were playing? Here’s everything I’ve told you, most recent first.') : tr('I haven’t told you anything yet. Play, discover something, and I’ll drop by.')}</p></div>
    <ol>{l.map(x => { const destination = destinationOf(x, m), title = 'loc' in x && x.loc ? place(x.loc).n : 'pk' in x && x.pk ? species(x.pk).n : null; return <li key={x.k}>{title && <b>{title}</b>}<p>{withName(x.d.t, name)}</p>{destination && <button className="text" onClick={() => { play.open(); goToDest(destination) }}>{DESTINATION_NAMES[destination.t]}</button>}</li> })}</ol></div>
}

function Stars({ open }: { open: (id: string) => void }) {
  const m = useM(), readOnes = useJournal(s => s.entries), goTo = useView(v => v.goTo), [up, setUp] = useState<string | null>(null), openOnes = ENTRIES.filter(v => v.m <= m).length, viewed = ENTRIES.filter(v => v.m <= m && readOnes.includes(v.id)).length
  return <><div className="vault">
    <div className="welcome"><p className="voice">{tr('Every entry is a star. Read it and it lights up; when they’re all lit, the figure reveals itself.')}</p><div className="choices"><button className="primary" onClick={() => { play.open(); goTo({ planetarium: true }) }}>{tr('Enter the planetarium')}</button><button onClick={() => open(chance(m, readOnes))}>{tr('A random star')}</button></div><small>{viewed}{tr(' lit out of ')}{openOnes}. {ENTRIES.length > openOnes && tr('{0} more are waiting further on.', ENTRIES.length - openOnes)}</small></div>
    {SKY.map((q, i) => { const myOnes = q.stars.filter(s => s.v.m <= m), doneOnes = myOnes.filter(s => readOnes.includes(s.v.id)).length
      return <section key={q.c} id={'fig-' + q.c} className={'constellate' + (i % 2 ? ' dx' : '')}><Figure q={q} isOn={up} up={setUp} choose={open} /><div className="catalogue-stars"><header><h2>{CATEGORIES[q.c].n}</h2><p>{CATEGORIES[q.c].d}</p><small>{doneOnes}{tr(' of ')}{myOnes.length}{myOnes.length < q.stars.length && tr(', {0} still unlit', q.stars.length - myOnes.length)}</small></header>
        <ul>{myOnes.map(s => <li key={s.v.id}><button className={(readOnes.includes(s.v.id) ? 'readOne' : '') + (up === s.v.id ? ' up' : '')} onPointerEnter={() => setUp(s.v.id)} onPointerLeave={() => setUp(null)} onFocus={() => setUp(s.v.id)} onBlur={() => setUp(null)} onClick={() => open(s.v.id)}>{s.v.t}</button></li>)}</ul></div></section> })}
  </div></>
}

// ── the dictionary ──
const minus = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Who, among the Unova Pokémon already revealed, learns a move. */
const whoLearns = (x: number, m: number) => UNOVA_DEX.filter(d => visible(d.id, m)).map(d => { const l = LEARNS[d.id]?.l.find(q => q[1] === x), t = LEARNS[d.id]?.t.includes(x); return l || t ? { d, l: l?.[0] ?? null } : null }).filter(q => !!q)
const Faces = ({ l }: { l: { id: number; note?: string }[] }) => { const goTo = useView(v => v.goTo), [everyone, setEveryone] = useState(false), q = everyone ? l : l.slice(0, 18)
  return <div className="faces">{q.map(x => <button key={x.id} title={species(x.id).n} onClick={() => { play.tick(); goTo({ section: 'pokedex', pkmn: x.id }) }}><Portrait id={x.id} /><b>{species(x.id).n}</b>{x.note && <small>{x.note}</small>}</button>)}{l.length > q.length && <button className="text" onClick={() => setEveryone(true)}>{tr('More: ')}{l.length - q.length}</button>}</div> }
const CLASS = ['', tr('Status@@move'), tr('Physical'), tr('Special')]
function Moves({ from }: { from: string }) {
  const m = useM(), [q, setQ] = useState(from), [t, setT] = useState(-1), [c, setC] = useState(0), [n, setN] = useState(40), [ap, setAp] = useState<string | null>(null)
  const l = useMemo(() => Object.keys(MOVES).filter(i => (!q || minus(MOVES[i][0]).includes(minus(q))) && (t < 0 || MOVES[i][1] === t) && (!c || MOVES[i][2] === c)).sort((a, b) => (q || (t < 0 && !c) ? MOVES[a][0].localeCompare(MOVES[b][0]) : MOVES[b][3] - MOVES[a][3])), [q, t, c]), singleOne = l.length === 1 ? l[0] : ap
  return <><div className="filters"><input id="search-move" type="search" placeholder={tr('Search for a move')} value={q} onChange={e => { setQ(e.target.value); setN(40) }} /><select id="type-move" aria-label={tr('Type')} value={t} onChange={e => setT(+e.target.value)}><option value={-1}>{tr('All types')}</option>{TYPE_NAMES.map((x, i) => <option key={x} value={i}>{x}</option>)}</select><div className="segments">{[tr('All@@moves'), tr('Status@@move'), tr('Physical@@all'), tr('Special@@all')].map((x, i) => <button key={x} className={c === i ? 'yes' : ''} aria-pressed={c === i} onClick={() => setC(i)}>{x}</button>)}</div></div>
    <ul className="dictionary">{l.slice(0, n).map(i => { const x = MOVES[i], up = singleOne === i, tm = tmName(+i), who = up ? whoLearns(+i, m) : []; return <li key={i}><button aria-expanded={up} onClick={() => setAp(ap === i ? null : i)}><Type t={x[1]} only /><b>{x[0]}</b><span>{x[2] === 1 ? tr('Status@@all') : x[3] || tr('Varies')}</span></button>
      {up && <div className="opening"><dl className="done-voice"><div><dt>{tr('Type')}</dt><dd>{TYPE_NAMES[x[1]]}, {CLASS[x[2]].toLowerCase()}</dd></div>{x[2] !== 1 && <div><dt>{tr('Power')}</dt><dd>{x[3] || tr('Depends on the situation')}</dd></div>}<div><dt>{tr('Accuracy')}</dt><dd>{x[4] ? tr('{0} out of 100', x[4]) : tr('Never misses, or doesn’t need to')}</dd></div><div><dt>{tr('PP')}</dt><dd>{x[5]}</dd></div>{tm && <div><dt>{tr('Machine')}</dt><dd>{tm}</dd></div>}</dl>{who.length ? <><h3>{tr('Who learns it, among those you know')}</h3><Faces l={who.map(y => ({ id: y.d.id, note: y.l ? (y.l === 1 ? tr('from the start') : tr('Lv. ') + y.l) : tm ?? undefined }))} /></> : <p className="note">{tr('Nobody, among the Unova Pokémon you can already meet.')}</p>}</div>}</li> })}</ul>
    {l.length > n && <button onClick={() => setN(n + 60)}>{tr('Show more: ')}{Math.min(60, l.length - n)}</button>}{!l.length && <p className="note">{tr('No moves with these filters.')}</p>}</>
}
function Ability({ from }: { from: string }) {
  const m = useM(), [q, setQ] = useState(from), l = Object.keys(ABILITY_TEXTS).filter(a => !q || minus(a).includes(minus(q)) || (q.length > 3 && minus(ABILITY_TEXTS[a]).includes(minus(q)))), [ap, setAp] = useState<string | null>(null), singleOne = l.length === 1 ? l[0] : ap
  return <><input id="search-ability" type="search" placeholder={tr('Search for an Ability, or an effect')} value={q} onChange={e => setQ(e.target.value)} aria-label={tr('Search for an Ability')} />
    <ul className="dictionary texts">{l.map(a => { const up = singleOne === a, who = up ? DEX.filter(d => visible(d.id, m) && (d.a.includes(a) || d.h === a)) : []; return <li key={a}><button aria-expanded={up} onClick={() => setAp(ap === a ? null : a)}><b>{a}</b><span>{ABILITY_TEXTS[a]}</span></button>{up && <div className="opening">{who.length ? <Faces l={who.map(d => ({ id: d.id, note: d.a.includes(a) ? undefined : tr('hidden') }))} /> : <p className="note">{tr('None of the Pokémon you can already meet.')}</p>}</div>}</li> })}</ul>{!l.length && <p className="note">{tr('No Ability with this name.')}</p>}</>
}
/** Twenty-five natures in a grid: row is what goes up, column what goes down. */
function Natures() {
  const sq = useCartridge(c => c.c?.team) ?? [], [k, setK] = useState<number | null>(null), A = [1, 2, 3, 4, 5], myPeople = (i: number) => sq.filter(c => !c.egg && c.nature === i), n = k === null ? null : NATURES[k]
  return <><p>{tr('Row: the stat that rises. Column: the one that drops. On the diagonal nothing changes.')}</p><div className="scrollRow"><table className="natures"><thead><tr><th scope="col"><span className="srOnly">{tr('Salt')}</span></th>{A.map(s => <th key={s} scope="col">{tr('Minus ')}{STAT[s]}</th>)}</tr></thead><tbody>{A.map(up => <tr key={up}><th scope="row">{tr('Plus ')}{STAT[up]}</th>{A.map(down => { const idx = NATURES.map((x, i) => ({ x, i })).filter(({ x }) => (up === down ? x[1] === up && x[2] === up : x[1] === up && x[2] === down)); return <td key={down} className={up === down ? 'neutral' : ''}>{idx.map(({ x, i }) => <button key={i} aria-pressed={k === i} className={k === i ? 'yes' : ''} onClick={() => { play.tick(); setK(k === i ? null : i) }}>{x[0]}{myPeople(i).length > 0 && <em aria-label={tr('{0} in your party', myPeople(i).length)}>{myPeople(i).length}</em>}</button>)}</td> })}</tr>)}</tbody></table></div>
    {n && <div className="tip-nature"><h2>{n[0]}</h2><p>{n[1] === n[2] ? tr('It shifts nothing: every stat grows by the book.') : tr('{0} grows by ten percent, {1} drops by ten percent.', STAT[n[1]], STAT[n[2]])}</p>{myPeople(k!).length > 0 && <Faces l={myPeople(k!).map(c => ({ id: c.id, note: c.name }))} />}</div>}
    {sq.length > 0 && <p className="note">{tr('The numbers in the grid count the partners in your party in the game.')}</p>}</>
}
function Things({ from }: { from: string }) {
  const bag = useJournal(s => s.bag), [q, setQ] = useState(from), [myOnes, setMyOnes] = useState(false), texts = useMemo(() => Object.keys(ITEMS).filter(i => !/^M[TN]\d/.test(ITEMS[i])), [])
  const l = texts.filter(i => (!q ? !!ITEM_TEXTS[ITEMS[i]] || myOnes : minus(ITEMS[i]).includes(minus(q))) && (!myOnes || amount(bag, +i))).sort((a, b) => +!ITEM_TEXTS[ITEMS[a]] - +!ITEM_TEXTS[ITEMS[b]] || ITEMS[a].localeCompare(ITEMS[b]))
  return <><input id="search-item" type="search" placeholder={tr('Search for an item')} value={q} onChange={e => setQ(e.target.value)} aria-label={tr('Search for an item')} />{bag.length > 0 && <div className="segments"><button className={myOnes ? '' : 'yes'} aria-pressed={!myOnes} onClick={() => setMyOnes(false)}>{tr('All')}</button><button className={myOnes ? 'yes' : ''} aria-pressed={myOnes} onClick={() => setMyOnes(true)}>{tr('In your bag')}</button></div>}
    <ul className="dictionary texts stoppedOnes">{l.slice(0, 90).map(i => { const n = amount(bag, +i); return <li key={i} className="withIt-figure"><Item id={+i} /><div><b>{ITEMS[i]}{n > 0 && <em>{tr('You have ')}{n}</em>}</b><span>{purposeOf(+i)}</span></div></li> })}</ul>{!l.length && <p className="note">{tr('No item with this name.')}</p>}</>
}
function Training() {
  const m = useM(), { season } = useSky(), goTo = useView(v => v.goTo), [s, setS] = useState(5), l = whereToTrain(s, m, season), max = Math.max(0.01, ...l.map(x => x.media))
  return <><p>{tr('Every opponent you beat gives points in a stat. Choose what you want to raise: these are the places that pay best, among those already open and in this season.')}</p><div className="segments">{STAT.map((n, i) => <button key={n} className={s === i ? 'yes' : ''} aria-pressed={s === i} onClick={() => { play.tick(); setS(i) }}>{n}</button>)}</div>
    <ol className="training">{l.map(x => <li key={x.loc}><button onClick={() => { play.tick(); goTo({ section: 'places', place: x.loc }) }}><b>{place(x.loc).n}</b><span>{METHODS[x.met]}{x.zone && ', ' + x.zone.toLowerCase()}{tr('. Lv. ')}{x.a}–{x.b}</span><em>{num(x.media, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}<small>{tr(' points per battle')}</small></em><span className="bar"><i style={{ width: (x.media / max) * 100 + '%' }} /></span></button><Faces l={x.who.slice(0, 5).map(c => ({ id: c.id, note: `+${c.y}, ${Math.round(c.p)}%` }))} />{x.pure < 0.6 && <p className="note">{tr('Many others here give different points: choose who to battle.')}</p>}</li>)}</ol>{!l.length && <p className="note">{tr('No open area gives points in ')}{STAT[s]}{tr(', for now.')}</p>}</>
}
function Eggs() {
  const m = useM(), [g, setG] = useState(5), l = DEX.filter(d => d.gu.includes(g) && visible(d.id, m))
  return <><p>{tr('Two Pokémon make an egg if they share a group and are of opposite genders. The baby belongs to the mother’s species.')}</p><div className="segments">{GROUPS.map((n, i) => i > 0 && i !== 13 && <button key={n} className={g === i ? 'yes' : ''} aria-pressed={g === i} onClick={() => { play.tick(); setG(i) }}>{n}</button>)}</div>
    <h2>{GROUPS[g]}</h2>{g === 15 && <p>{tr('Legendaries and babies: nothing is born from them.')}</p>}{l.length ? <Faces key={g} l={l.map(d => ({ id: d.id, note: d.gu.filter(x => x !== g).map(x => GROUPS[x]).join() || undefined }))} /> : <p className="note">{tr('Nobody, among those you can already meet.')}</p>}</>
}
