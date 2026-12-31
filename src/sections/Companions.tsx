// What the cartridge has to tell when you take the time to listen: partners, Boxes, badges, diary.
import { date, money, num, time, tr } from '../i18n'
import { useMemo, useState, type CSSProperties } from 'react'
import { whoToBring, duplicates, verdict, everyone, once, useCartridge, type Cartridge, type Mine } from '../lib/cartridge'
import { minutes, tell, stages, useDiary, type Diary } from '../lib/diary'
import { MOVES, species, visible } from '../lib/gamedata'
import { BADGE_NAMES } from '../lib/names'
import { place } from '../data/places'
import { useM, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { Bar, Portrait, TINTS, MEDAL_KIND } from '../ui/base'

const openCard = (x: Mine) => { play.open(); useView.getState().goTo({ card: { c: x.c, where: x.where } }) }
const Slot = ({ x }: { x: Mine }) => <button className={'niche' + (x.c.shiny ? ' glint' : '')} onClick={() => openCard(x)} aria-label={tr('{0}, level {1}. Open the card', x.c.name || species(x.c.id).n, x.c.level)}><Portrait id={x.c.id} mode="liveScene" shiny={x.c.shiny} /><small>{x.c.level}</small></button>
const FILTERS = [['everyone', tr('All')], ['cromatici', tr('Shiny Pokémon')], ['talenti', tr('Most talented')], ['doppi', tr('Duplicates')]] as const
export function Companions({ k }: { k: Cartridge }) {
  const [b, setB] = useState(k.box?.current ?? 0), [filter, setF] = useState<(typeof FILTERS)[number][0]>('everyone'), m = useM(), box = k.box, dupes = useMemo(() => duplicates(k), [k]), dupeIds = new Set(dupes.map(x => x[0]))
  const v = everyone(k), chosenOnes = filter === 'cromatici' ? v.filter(x => x.c.shiny) : filter === 'talenti' ? [...v].sort((p, q) => verdict(q.c.iv).t - verdict(p.c.iv).t).slice(0, 12) : filter === 'doppi' ? v.filter(x => dupeIds.has(x.c.id)).sort((p, q) => p.c.id - q.c.id || verdict(q.c.iv).t - verdict(p.c.iv).t) : []
  return <><p className="voice">{tr('Tap a partner to see its card: talent, nature, the day you met.')}</p>
    <h2>{tr('In your party')}</h2><div className="shelf six-spots">{k.team.filter(c => !c.egg).map(c => <Slot key={c.pid} x={{ c, where: null }} />)}</div>
    {k.dayCare && k.dayCare.guests.length > 0 && <div className="dayCare"><h2>{tr('At the Day Care')}</h2><div className="guests">{k.dayCare.guests.map((o, i) => <button key={i} onClick={() => openCard({ c: o.c, where: null })}><Portrait id={o.c.id} mode="liveScene" /><span><b>{o.c.name || species(o.c.id).n}</b><small>{o.level > o.c.level ? tr('from level {0} to {1}', o.c.level, o.level) : tr('level {0}', o.level)}</small></span></button>)}{k.dayCare.egg && <span className="egg-ready"><i aria-hidden /><b>{tr('There’s an egg!')}</b><small>{tr('Stop by Route 3 to pick it up.')}</small></span>}</div></div>}
    {box && <><h2>{tr('In the PC ')}<small className="faint">{box.inside.length}{tr(' Pokémon')}</small></h2><div className="infoCards" role="group" aria-label={tr('Filter@@verb')}>{FILTERS.map(([f, n]) => <button key={f} aria-pressed={filter === f} className={filter === f ? 'yes' : ''} onClick={() => { play.tick(); setF(f) }}>{n}</button>)}</div>
      {filter === 'everyone' ? <div className="pc" style={{ '--background': TINTS[(box.backdrops[b] ?? 0) % TINTS.length] } as CSSProperties}><header><button aria-label={tr('Previous Box')} onClick={() => { play.tick(); setB((b + box.opened - 1) % box.opened) }}>‹</button><b>{box.names[b]}</b><button aria-label={tr('Next Box')} onClick={() => { play.tick(); setB((b + 1) % box.opened) }}>›</button></header><div className="shelf" key={b}>{Array.from({ length: 30 }, (_, i) => { const c = box.inside.find(x => x.box === b && x.spot === i); return c && !c.egg ? <Slot key={i} x={{ c, where: box.names[b] }} /> : <span key={i} className={'niche emptyOne' + (c ? ' withIt-egg' : '')} aria-hidden /> })}</div></div>
        : chosenOnes.length ? <div className="shelf">{chosenOnes.map((x, i) => <Slot key={i} x={x} />)}</div> : <p>{filter === 'cromatici' ? tr('No shiny, for now. One turns up in roughly every eight thousand encounters: the diary keeps count of yours.') : tr('No duplicates.')}</p>}</>}
    {!box && <p className="note">{tr('The Boxes take their time: from the 3DS they need a few seconds, from a .sav file they’re here at once.')}</p>}
    <h2>{tr('Only once')}</h2><ul className="oneOf-vault">{once(k).filter(u => u.m <= m && (!u.id || visible(u.id, m))).map(u => <li key={u.name} className={u.yes ? 'yes' : ''}>{u.id ? <Portrait id={u.id} /> : <i aria-hidden />}<div><b>{u.name}</b><small>{place(u.loc).n}</small></div><span>{u.yes ? tr('Done') : tr('Waiting for you')}</span></li>)}</ul></>
}

export function MedalCase({ k }: { k: Cartridge }) {
  const [ap, setAp] = useState<number | null>(null), owned = BADGE_NAMES.map((_, i) => !!((k.badges >> i) & 1)), n = owned.filter(Boolean).length
  const glossy = (e: React.PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--lx', ((e.clientX - b.left) / b.width).toFixed(3)); e.currentTarget.style.setProperty('--ly', ((e.clientY - b.top) / b.height).toFixed(3)) }
  return <><p className="voice">{n === 0 ? tr('The case is still empty. It’s waiting for the first one.') : tr('Your game remembers who was with you at every victory. Tap a Badge to see that team again.')}</p>
    <div className="badgeCase" onPointerMove={glossy}>{BADGE_NAMES.map((name, i) => owned[i] ? <button key={name} className={'badge' + (ap === i ? ' up' : '')} aria-pressed={ap === i} onClick={() => { play.tick(); setAp(ap === i ? null : i) }} style={{ '--m': TINTS[MEDAL_KIND[name]] } as CSSProperties}><Enamel i={i} /><b>{name}</b></button> : <span key={name} className="badge missing"><i aria-hidden /><b>?</b></span>)}</div>
    {ap !== null && <div className="victory" key={ap} aria-live="polite"><h2>{tr('Badge: ')}{BADGE_NAMES[ap]}</h2>{k.album[ap]?.length ? <><p>{tr('With you, that day:')}</p><div className="podium">{k.album[ap].map((id, j) => <span key={j} style={{ '--i': j } as CSSProperties}><Portrait id={id} mode="liveScene" /><b>{species(id).n}</b></span>)}</div></> : <p>{tr('Your game doesn’t remember the team for this victory.')}</p>}</div>}</>
}
/** Eight enamelled shapes, drawn by the notebook: they recall the type of the gym, not the official badges. */
const SHAPES = ['M40 8L68 30 58 66H22L12 30z', 'M12 20h56v40H12z', 'M40 8C66 8 70 40 40 72 10 40 14 8 40 8z', 'M46 6L16 46h18l-6 28 36-42H44z', 'M8 58L40 12l32 46-14 12H22z', 'M8 44C30 40 50 28 72 8 70 40 54 62 28 72z', 'M40 6l10 20 22 2-16 16 6 26-22-12-22 12 6-26L8 28l22-2z', 'M40 6c22 12 30 28 22 48L40 74 18 54C10 34 18 18 40 6z']
function Enamel({ i }: { i: number }) { return <svg viewBox="0 0 80 80" aria-hidden><defs><linearGradient id={'sm' + i} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient></defs><path d={SHAPES[i]} fill="var(--m)" stroke="#f3e3b0" strokeWidth="4" strokeLinejoin="round" /><path d={SHAPES[i]} fill={`url(#sm${i})`} /><path d={SHAPES[i]} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" strokeLinejoin="round" transform="translate(8 8) scale(.8)" /></svg> }

const hours = (m: number) => (m >= 60 ? tr('{0} h {1} min', Math.floor(m / 60), m % 60) : tr('{0} min', m))
export function Pages({ k }: { k: Cartridge | null }) {
  const d = useDiary(s => s.d), m = useM(), [amount, setQ] = useState(40)
  if (!d || (!d.done.length && !Object.keys(d.count).length)) return <><p className="voice">{tr('The diary writes itself while you play with the 3DS connected: arrivals, catches, evolutions, Badges, and defeats too.')}</p>{k?.beginning && <p>{tr('Your adventure began on ')}{longDate(new Date(k.beginning + 'Z'), 'UTC')}.</p>}<p className="note">{tr('With only the .sav file these pages stay blank: they need the moments, not just the final photograph.')}</p></>
  const s = d.sessions.at(-1)!, days = new Map<string, typeof d.done>(); for (const f of [...d.done].reverse().slice(0, amount)) { const g = longDate(new Date(f.t)); days.set(g, [...(days.get(g) ?? []), f]) }
  const count = Object.entries(d.count).map(([id, n]) => ({ id: +id, n })).sort((a, b) => b.n - a.n), total = count.reduce((a, x) => a + x.n, 0), earned = s.money1 - s.money0
  return <><div className="choices"><button className="primary big" disabled={stages(d).length < 2} onClick={() => { play.open(); useView.getState().goTo({ cinema: { type: 'diary' } }) }}>{tr('Relive the journey')}</button></div>{stages(d).length < 2 && <p className="note">{tr('It lights up when the diary has at least two stops.')}</p>}
    <h2>{tr('The last session')}</h2><dl className="figuresRow"><div><dd>{hours(minutes(s))}</dd><dt>{tr('of play')}</dt></div><div><dd>{s.battles}</dd><dt>{s.battles === 1 ? tr('battle') : tr('battles')}</dt></div><div><dd>{s.levels}</dd><dt>{s.levels === 1 ? tr('level gained') : tr('levels gained')}</dt></div><div><dd>{earned > 0 ? '+' : ''}{money(earned)}</dd><dt>{tr('in your wallet')}</dt></div></dl>
    {count.length > 0 && <Hunt count={count} total={total} m={m} />}
    <h2>{tr('The pages')}</h2>{[...days].map(([g, l]) => <section key={g} className="day"><h3>{g}</h3><ol>{l.map((f, i) => <li key={i} className={f.k}><time>{time(new Date(f.t))}</time>{f.id && f.k !== 'place' ? <Portrait id={f.id} /> : <i aria-hidden />}<p>{tell(f)}</p></li>)}</ol></section>)}{d.done.length > amount && <button onClick={() => setQ(amount + 60)}>{tr('Leaf further back')}</button>}
    {k?.beginning && <p className="note">{tr('The adventure of ')}{k.name}{tr(' began on ')}{longDate(new Date(k.beginning + 'Z'), 'UTC')}.</p>}</>
}
const longDate = (d: Date, z?: string) => date(d, { day: 'numeric', month: 'long', year: 'numeric', timeZone: z })
/** The counter for shiny hunters: encounters and accumulated probability. */
function Hunt({ count, total, m }: { count: { id: number; n: number }[]; total: number; m: number }) {
  const p = 1 - Math.pow(8191 / 8192, total), v = count.filter(x => visible(x.id, m)).slice(0, 5), top = v[0]?.n ?? 1
  return <><h2>{tr('Encounters in the grass')}</h2><p>{total === 1 ? tr('One encounter') : tr('{0} encounters', num(total))}{tr(' since the notebook has been watching. The chance of having already seen a shiny go by is ')}<b>{num(p * 100, { maximumFractionDigits: p < 0.1 ? 2 : 0 })}%</b>.</p><ul className="tally">{v.map(x => <li key={x.id}><Portrait id={x.id} /><b>{species(x.id).n}</b><Bar v={x.n} max={top} c="var(--action)" /><span>{x.n}</span></li>)}</ul></>
}

/** Inside a challenge: who is best to bring among all the Pokémon you really have, Boxes included. */
export function WhoToBring({ enemies, versus }: { enemies: [number, number, number[]][]; versus: string }) {
  const k = useCartridge(s => s.c), v = useMemo(() => (k ? whoToBring(k, enemies.map(([id, level, moves]) => ({ id, level, moves })), 6) : []), [k, enemies]); if (!k || !k.box?.inside.length || !v.length) return null
  const outside = v.filter(x => x.x.where)
  return <><h2>{tr('Who to bring, among yours')}</h2><p>{tr('I compared the ')}{everyone(k).length}{tr(' Pokémon you have, Boxes included, using their real stats.')}{outside.length > 0 && tr(' {0} in the PC.', outside.length === 1 ? tr('One is waiting') : tr('{0} are waiting', outside.length))}</p><ul className="toBring">{v.map((s, i) => <li key={i}><button onClick={() => openCard(s.x)}><Portrait id={s.x.c.id} mode="liveScene" shiny={s.x.c.shiny} /><div><b>{s.x.c.name || species(s.x.c.id).n} <small>{tr('Lv. ')}{s.x.c.level}</small></b>{s.versus ? <span>{MOVES[s.versus.move][0]}{tr(' out of ')}{species(s.versus.id).n}: {s.versus.hits === 1 ? tr('one hit is enough') : tr('{0} hits', s.versus.hits)}</span> : <span>{tr('No effective moves')}</span>}</div><em>{s.x.where ? tr('Box ') + s.x.where.replace(/^Box /, '') : tr('In your party')}<small>{s.wins === 0 ? tr('struggles against {0}', versus) : tr('ahead against {0} of {1}', s.wins, enemies.length)}</small></em></button></li>)}</ul></>
}
/** The legs of the diary, ready to be told on the map. */
export function diarySteps(d: Diary) { return stages(d).map((x, i) => ({ l: x.l, t: `${i === 0 ? tr('The diary begins here') : longDate(new Date(x.t))}: ${place(x.l).n}. ${x.f.length ? [...x.f].sort((a, b) => weight(b.k) - weight(a.k)).slice(0, 3).sort((a, b) => a.t - b.t).map(tell).join(' ') : i === 0 ? '' : tr('Just road, wind and footsteps.')}`.trim(), who: x.f.filter(f => f.id && f.k !== 'ko').at(-1)?.id })) }
const weight = (k: string) => ({ badge: 9, shiny: 9, evolve: 7, companion: 6, dex: 4, ko: 3, levelUp: 2 })[k] ?? 0
