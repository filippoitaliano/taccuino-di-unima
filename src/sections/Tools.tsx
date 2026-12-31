import { num, tr } from '../i18n'
import { useMemo, useState } from 'react'
import { catchable, DEX, TYPE_NAMES, sinceWhen, whereYou, species } from '../lib/gamedata'
import { captureScene, effectiveness } from '../lib/battle'
import { useM, useJournal, useSky } from '../lib/state'
import { PLACES, place } from '../data/places'
import { SEASONS } from '../lib/time'
import { play } from '../lib/sounds'
import { Bar, Portrait, Type, Title } from '../ui/base'
import { TheBag } from './Bag'

const ENTRIES = [['bag', tr('Bag')], ['captureScene', tr('Catching')], ['types', tr('Types')], ['collection', tr('To collect')], ['seasons', tr('Seasons')], ['guess', tr('Who’s that')]] as const
export function Tools() {
  const [v, setV] = useState<(typeof ENTRIES)[number][0]>(() => (useJournal.getState().bag.length ? 'bag' : 'captureScene'))
  return <section className="section"><Title>{tr('Tools')}</Title><div className="infoCards" role="tablist">{ENTRIES.map(([k, n]) => <button key={k} role="tab" aria-selected={v === k} onClick={() => setV(k)}>{n}</button>)}</div>{v === 'bag' ? <TheBag /> : v === 'captureScene' ? <CaptureScene /> : v === 'types' ? <Types /> : v === 'collection' ? <Collection /> : v === 'seasons' ? <Seasons /> : <Guess />}</section>
}
function CaptureScene() {
  const m = useM(), l = useMemo(() => catchable(Math.max(m, 1)).sort((a, b) => a.n.localeCompare(b.n)), [m]), [id, setId] = useState(l[0].id), [hp, setHp] = useState(30), [st, setSt] = useState(1), [t, setT] = useState(1), [dark, setDark] = useState(false), d = species(l.some(x => x.id === id) ? id : l[0].id)
  const balls: [string, number][] = [[tr('Poké Ball'), 1], [tr('Great Ball'), 1.5], [tr('Ultra Ball'), 2], [tr('Net Ball'), d.t.includes(10) || d.t.includes(6) ? 3 : 1], [tr('Dusk Ball'), dark ? 3.5 : 1], [tr('Quick Ball'), t === 1 ? 5 : 1], [tr('Timer Ball'), Math.min(4, 1 + t * 0.3)]]
  const r = balls.map(([n, b]) => [n, captureScene(d.c, hp / 100, b, st)] as const).sort((a, b) => b[1] - a[1])
  return <><p>{tr('Choose the Pokémon and the situation: I’ll tell you which Ball to throw.')}</p><div className="formRow"><label>{tr('Pokémon')}<select id="c-pk" value={d.id} onChange={e => setId(+e.target.value)}>{l.map(x => <option key={x.id} value={x.id}>{x.n}</option>)}</select></label>
    <label>{tr('HP left: ')}{hp}%<input id="c-ps" type="range" min={1} max={100} value={hp} onChange={e => setHp(+e.target.value)} /></label>
    <label>{tr('Status@@all')}<select id="c-st" value={st} onChange={e => setSt(+e.target.value)}><option value={1}>{tr('None')}</option><option value={2.5}>{tr('Asleep or frozen')}</option><option value={1.5}>{tr('Paralyzed, burned or poisoned')}</option></select></label>
    <label>{tr('Turn: ')}{t}<input id="c-t" type="range" min={1} max={20} value={t} onChange={e => setT(+e.target.value)} /></label><label className="checkboxRow"><input id="c-b" type="checkbox" checked={dark} onChange={e => setDark(e.target.checked)} />{tr('At night or in a cave')}</label></div>
    <ul className="balls">{r.map(([n, p], i) => <li key={n} className={i ? '' : 'first'}><b>{n}</b><Bar v={p} max={1} c="var(--action)" /><em>{p >= 1 ? '100' : (p * 100).toFixed(p < 0.1 ? 1 : 0)}%</em><small>{p >= 1 ? tr('certain') : Math.ceil(1 / p) === 1 ? tr('about 1 throw') : tr('about {0} throws', Math.ceil(1 / p))}</small></li>)}</ul></>
}
function Types() {
  const [s, setS] = useState<number[]>([10]), touch = (t: number) => { play.tick(); setS(s.includes(t) ? s.filter(x => x !== t) : [...s, t].slice(-2)) }
  const g = [4, 2, 0.5, 0.25, 0].map(v => [v, TYPE_NAMES.map((_, i) => i).filter(i => s.length && effectiveness(i, s) === v)] as const)
  return <><p>{tr('Tap one or two of the opponent’s types. Fairy doesn’t exist here yet, and Steel resists Ghost and Dark.')}</p><div className="keyboard">{TYPE_NAMES.map((n, i) => <button key={n} aria-pressed={s.includes(i)} className={s.includes(i) ? 'yes' : ''} onClick={() => touch(i)}><Type t={i} /></button>)}</div>
    {g.map(([v, l]) => l.length > 0 && <div className="takeHit" key={v}><b>{{ 4: tr('Takes quadruple damage'), 2: tr('Takes double damage'), 0.5: tr('Takes half damage'), 0.25: tr('Takes a quarter'), 0: tr('Immune') }[v]}</b><div className="types">{l.map(i => <Type key={i} t={i} />)}</div></div>)}</>
}
function Collection() {
  const m = useM(), f = useJournal(s => s.done), toggle = useJournal(s => s.toggle), [only, setOnly] = useState(true)
  const v = PLACES.filter(l => l.m <= m).flatMap(l => l.p.map((p, i) => ({ l, p, k: l.id + ':' + i }))).filter(x => (x.p[1] === 'item' || x.p[1] === 'legend') && x.p[0] <= m), n = v.filter(x => f[x.k]).length, show = v.filter(x => !only || !f[x.k])
  return <><p className="big-text">{n}{tr(' out of ')}{v.length}{tr(' among items and encounters already within reach.')}</p><Bar v={n} max={v.length} c="var(--action)" /><label className="checkboxRow"><input id="r-only" type="checkbox" checked={only} onChange={e => setOnly(e.target.checked)} />{tr('Show only what’s missing')}</label>
    <ul className="list-done">{show.map(x => <li key={x.k}><label><input id={'r-' + x.k} type="checkbox" checked={!!f[x.k]} onChange={() => { play.tick(); toggle('done', x.k) }} /><span><b>{x.l.n}</b>{x.p[2]}</span></label></li>)}</ul>{!show.length && <p>{tr('You’ve collected everything you can, so far.')}</p>}</>
}
function Seasons() {
  const { season } = useSky(), MONTHS = [tr('January'), tr('February'), tr('March'), tr('April'), tr('May'), tr('June'), tr('July'), tr('August'), tr('September'), tr('October'), tr('November'), tr('December')], THINGS = [tr('Deerling and Sawsbuck are pink. There are more flower Pokémon around.'), tr('The days are very long and vacationers arrive in Undella Town.'), tr('Early sunsets and orange leaves. Some encounters change.'), tr('Long nights. Snow covers the north and opens passages. It’s Cubchoo’s season.')]
  return <><p>{tr('Unova follows your DS’s clock: every real month is a season.')}</p><ol className="seasons">{SEASONS.map((s, i) => <li key={s} className={i === season ? 'now' : ''}><b>{s}</b><span>{MONTHS.filter((_, k) => k % 4 === i).join(', ')}</span><p>{THINGS[i]}</p></li>)}</ol></>
}
function Guess() {
  const m = useM(), s = useJournal(), pool = useMemo(() => DEX.filter(d => d.u !== null && sinceWhen(d.id) <= m), [m]), fresh = () => { const x = [...pool].sort(() => Math.random() - 0.5).slice(0, 4); return { correct: x[Math.floor(Math.random() * x.length)], op: x } }
  const [g, setG] = useState(fresh), [r, setR] = useState<number | null>(null), [series, setSeries] = useState(0), d = g.correct, where = whereYou(d.id, m), z = where.zones[0]?.loc ?? where.singles[0]?.[1]
  const choose = (id: number) => { if (r !== null) return; setR(id); if (id === d.id) { play.sheet(); const n = series + 1; setSeries(n); if (n > s.record) s.set({ record: n }) } else { play.no(); setSeries(0) } }
  return <div className="guess"><p>{tr('Only Pokémon you may already have met: no surprises spoiled.')}</p><div className={'shade' + (r !== null ? ' revealed' : '')}><Portrait id={d.id} mode="tavola" /></div>
    <ul className="dots"><li>{tr('It’s ')}{num(d.ht / 10)}{tr(' m tall and weighs ')}{num(d.w / 10)}{tr(' kg.')}</li><li>{tr('Its best stat is ')}{[tr('HP@@the'), tr('Attack@@the'), tr('Defense@@the'), tr('Special Attack@@the'), tr('Special Defense@@the'), tr('Speed@@the')][d.s.indexOf(Math.max(...d.s))]}.</li>{z && <li>{tr('You may have seen it here: ')}{place(z).n}.</li>}</ul>
    <div className="options">{g.op.map(x => <button key={x.id} className={r === null ? '' : x.id === d.id ? 'rightAnswer' : x.id === r ? 'wrong' : ''} onClick={() => choose(x.id)}>{x.n}</button>)}</div>{r !== null && <button className="primary" onClick={() => { setG(fresh()); setR(null) }}>{r === d.id ? tr('Correct! Another one') : tr('It was ') + d.n + tr('. Try again')}</button>}<p className="note">{tr('Current streak ')}{series}{tr(', record ')}{s.record}.</p></div>
}
