// The card of a real partner: it tilts under your finger, it turns, and tells everything the cartridge knows about it.
import { num, tr } from '../i18n'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { growth, verdict, encounter, bondWith, natureOf, upcoming, knack } from '../lib/cartridge'
import { ITEMS } from '../lib/bag'
import { MOVES, STAT, species } from '../lib/gamedata'
import { ABILITIES, type Creature } from '../lib/gen5'
import { urlCry } from '../lib/images'
import { useJournal, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { Bar, Portrait, TINTS, Type } from './base'
import { Sphere } from './ball'

/** Hexagon of the stats, with the numbers at the corners: HP at the top and then clockwise, as in the game. */
const TURN = [0, 1, 2, 5, 4, 3], SHORT_ONES = ['PS', tr('Attack'), tr('Defense'), tr('Sp. Atk'), tr('Sp. Def'), tr('Speed')]
export function Hexagon({ c }: { c: Pick<Creature, 'st' | 'nature'> }) {
  const [up, setUp] = useState<number | null>(null), roof = Math.max(60, ...c.st) * 1.06, n = natureOf(c.nature), P = (i: number, r: number) => { const a = -Math.PI / 2 + (i / 6) * Math.PI * 2; return [100 + Math.cos(a) * r, 84 + Math.sin(a) * r] as const }, gone = (r: (k: number) => number) => TURN.map((s, i) => P(i, r(s)).map(x => x.toFixed(1)).join(' ')).join('L')
  return <figure className="hexagon"><svg viewBox="-8 -6 216 184" role="img" aria-label={tr('Stats: ') + c.st.map((v, i) => `${STAT[i]} ${v}`).join(', ')}>
    {[62, 41, 20].map(r => <path key={r} d={'M' + gone(() => r) + 'Z'} className="network" />)}{TURN.map((_, i) => { const [x, y] = P(i, 62); return <path key={i} d={`M100 84L${x} ${y}`} className="network" /> })}
    <path d={'M' + gone(k => 8 + (c.st[k] / roof) * 54) + 'Z'} className="shape" />
    {TURN.map((s, i) => { const [x, y] = P(i, 8 + (c.st[s] / roof) * 54), [lx, ly] = P(i, 76), anchor = i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end', ox = anchor === 'start' ? lx - 8 : anchor === 'end' ? lx + 8 : lx; return <g key={s} onPointerEnter={() => setUp(s)} onPointerLeave={() => setUp(null)}><circle cx={x} cy={y} r={up === s ? 5.4 : 4} className="point" /><circle cx={x} cy={y} r="15" fill="transparent" /><text x={ox} y={ly - (i === 0 ? -1 : 2)} textAnchor={anchor} className={'name' + (n.up === s ? ' up' : n.down === s ? ' down' : '')}>{SHORT_ONES[s]}{n.up === s ? ' ▲' : n.down === s ? ' ▼' : ''}</text><text x={ox} y={ly + (i === 0 ? 14 : 12)} textAnchor={anchor} className="valueText">{c.st[s]}</text></g> })}
  </svg></figure>
}
export function Card({ c, where }: { c: Creature; where?: string | null }) {
  const d = species(c.id), [backSide, setBackSide] = useState(false), ref = useRef<HTMLDivElement>(null), calm = useJournal(s => s.calm), goTo = useView(v => v.goTo), n = natureOf(c.nature), q = verdict(c.iv), cr = growth(c), nextOnes = upcoming(c), ev = c.ev.reduce((a, x) => a + x, 0), t1 = TINTS[d.t[0]], t2 = TINTS[d.t[1] ?? d.t[0]]
  const moveIt = (e: React.PointerEvent) => { const el = ref.current; if (!el || calm) return; const b = el.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)); el.style.setProperty('--x', x.toFixed(3)); el.style.setProperty('--y', y.toFixed(3)); el.classList.add('liveData') }, stopped = () => { const el = ref.current; if (!el) return; el.classList.remove('liveData'); el.style.setProperty('--x', '.5'); el.style.setProperty('--y', '.5') }
  useEffect(() => { // on a phone the card follows the tilt of the device, where the system allows it
    if (calm || !matchMedia('(pointer:coarse)').matches) return; const f = (e: DeviceOrientationEvent) => { const el = ref.current; if (!el || e.gamma === null || e.beta === null || el.classList.contains('liveData')) return; el.style.setProperty('--x', String(Math.min(1, Math.max(0, 0.5 + e.gamma / 60)))); el.style.setProperty('--y', String(Math.min(1, Math.max(0, 0.5 + (e.beta - 45) / 60)))) }; addEventListener('deviceorientation', f); return () => removeEventListener('deviceorientation', f) }, [calm])
  const turnAround = () => { play.sheet(); setBackSide(!backSide) }, heading = () => { const s = useJournal.getState(); if (!s.images) return; const a = new Audio(urlCry(c.id)); a.volume = 0.4; a.play().catch(() => {}) }
  return <div className="counterDesk-card"><div ref={ref} className={'card' + (backSide ? ' backSide' : '') + (c.shiny ? ' shinyOne' : '') + (q.stars === 4 ? ' rare' : '')} style={{ '--t1': t1, '--t2': t2, '--x': 0.5, '--y': 0.5 } as CSSProperties} onPointerMove={moveIt} onPointerLeave={stopped} onPointerCancel={stopped}><div className="body">
    <div className="face inFront" aria-hidden={backSide} inert={backSide}><i className="foil backdrop" aria-hidden /><header><h2>{c.name || d.n}</h2><span>{tr('Lv. ')}<b>{c.level}</b></span></header>
      <button className="window" onClick={heading} aria-label={tr('Hear the cry of ') + d.n}><svg viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden><circle cx="232" cy="50" r="27" fill="#fff" opacity=".5" /><path d="M0 128l46-34 40 26 58-52 52 44 40-24 64 40v72H0z" fill="var(--t2)" opacity=".34" /><path d="M0 152q60-34 128-10t172-12v70H0z" fill="var(--t1)" opacity=".5" /><path d="M0 174q90-26 170-8t130-6v40H0z" fill="var(--t1)" /></svg><i className="foil" aria-hidden /><Portrait id={c.id} mode="liveScene" shiny={c.shiny} /></button>
      <div className="below-name"><span className="types">{d.t.map(t => <Type key={t} t={t} />)}</span><span className="sphere-c"><Sphere id={c.ball} />{c.gender && <i title={c.gender === 'm' ? tr('Male') : tr('Female')}>{c.gender === 'm' ? '♂' : '♀'}</i>}</span></div>
      <p className="quote">{d.gn ? tr('Pokémon ') + d.gn + '. ' : ''}{knack(c)}.</p><ul className="moves-c">{c.moves.map((m, i) => <li key={m}><Type t={MOVES[m][1]} only /><b>{MOVES[m][0]}</b><small>{c.pp[i]}{tr(' PP')}</small></li>)}</ul>
      <footer><span className="stars" role="img" aria-label={tr('Talent: {0}, {1} stars out of 4', q.score, q.stars)}>{'★'.repeat(q.stars)}<i>{'★'.repeat(4 - q.stars)}</i></span><b>{q.score}</b></footer><i className="glare" aria-hidden /></div>
    <div className="face behind" aria-hidden={!backSide} inert={!backSide}><header><h2>{c.name || d.n}</h2><span>{n.name}</span></header><Hexagon c={c} /><p className="quote">{encounter(c)}</p><footer><b>{tr('Trainer: ')}{c.trainer || tr('unknown')}</b></footer><i className="glare" aria-hidden /></div>
  </div></div>
    <div className="choices center"><button className="primary" onClick={turnAround}>{backSide ? tr('Back to the front') : tr('Flip the card')}</button><button onClick={() => goTo({ card: null, section: 'pokedex', pkmn: c.id })}>{tr('About ')}{d.n}</button></div>
    <div className="details-c">
      {c.level < 100 && <div className="grows"><p><b>{num(cr.missing)}</b>{tr(' experience points to level ')}{c.level + 1}</p><Bar v={cr.made} max={1} c="var(--action)" />{(nextOnes.evolve || nextOnes.move) && <p className="note">{nextOnes.evolve && (nextOnes.evolve.level > c.level ? tr('Evolves into {0} at level {1}. ', species(nextOnes.evolve.id).n, nextOnes.evolve.level) : tr('It’s ready to become {0}. ', species(nextOnes.evolve.id).n))}{nextOnes.move && tr('At {0} it learns {1}.', nextOnes.move.level, MOVES[nextOnes.move.id][0])}</p>}</div>}
      <dl><div><dt>{tr('Nature')}</dt><dd>{n.name}{n.up !== null ? tr(': more {0}, less {1}', STAT[n.up], STAT[n.down!]) : tr(', balanced')}</dd></div><div><dt>{tr('Abilities')}</dt><dd>{ABILITIES[c.ability] ?? '?'}</dd></div><div><dt>{tr('Friendship')}</dt><dd>{bondWith(c.friendship)} <small>({c.friendship}{tr(' out of 255)')}</small></dd></div>{c.holds > 0 && ITEMS[c.holds] && <div><dt>{tr('Holding')}</dt><dd>{ITEMS[c.holds]}</dd></div>}{c.pokerus > 0 && <div><dt>{tr('Pokérus')}</dt><dd>{c.pokerus === 1 ? tr('Active: earns double base points') : tr('Cured: double base points stay forever')}</dd></div>}{where && <div><dt>{tr('Location')}</dt><dd>{tr('Box ')}{where.replace(/^Box /, '')}</dd></div>}</dl>
      <table className="points"><thead><tr><th scope="col">{tr('Stat')}</th><th scope="col">{tr('Value')}</th><th scope="col">{tr('Talent ')}<small>{tr('out of 31')}</small></th><th scope="col">{tr('Base points ')}<small>{tr('out of 255')}</small></th></tr></thead><tbody>{STAT.map((s, i) => <tr key={s}><th scope="row">{s}</th><td>{c.st[i]}</td><td className={c.iv[i] === 31 ? 'full' : ''}>{c.iv[i]}</td><td>{c.ev[i]}</td></tr>)}</tbody></table>
      <p className="note">{tr('Talent is hidden by the game and never changes. Base points are earned by battling: so far ')}{ev}{tr(' out of 510.')}{Math.floor((510 - ev) / 4) > 0 ? tr(' There’s room for another {0} stat points at level 100.', Math.min(127, Math.floor((510 - ev) / 4))) : ''}</p></div></div>
}
/** The card open above everything else. */
export function OpenCard() {
  const k = useView(v => v.card), goTo = useView(v => v.goTo)
  useEffect(() => { if (!k) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') goTo({ card: null }) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [k, goTo])
  if (!k) return null
  return <div className="veilTimer-card" role="dialog" aria-modal="true" aria-label={tr('Card of ') + (k.c.name || species(k.c.id).n)} onClick={e => { if (e.target === e.currentTarget) goTo({ card: null }) }}><button className="close-card" autoFocus aria-label={tr('Close this card')} onClick={() => goTo({ card: null })}>✕</button><Card c={k.c} where={k.where} key={k.c.pid} /></div>
}
