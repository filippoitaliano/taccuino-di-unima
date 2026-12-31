// La carta di un compagno vero: si inclina sotto il dito, si gira, e racconta tutto quello che la cartuccia sa di lui.
import { num, tr } from '../i18n'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { crescita, giudizio, incontro, legameCon, naturaDi, prossime, talento } from '../lib/cartuccia'
import { OGGETTI } from '../lib/borsa'
import { MOSSE, STAT, specie } from '../lib/dati'
import { ABILITA, type Creatura } from '../lib/gen5'
import { urlVerso } from '../lib/immagini'
import { useStato, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { Barra, Ritratto, TINTE, Tipo } from './base'
import { Palla } from './palla'

/** Esagono delle statistiche, con i numeri sui vertici: PS in alto e poi in senso orario, come nel gioco. */
const GIRO = [0, 1, 2, 5, 4, 3], BREVI = ['PS', tr('Attack'), tr('Defense'), tr('Sp. Atk'), tr('Sp. Def'), tr('Speed')]
export function Esagono({ c }: { c: Pick<Creatura, 'st' | 'natura'> }) {
  const [su, setSu] = useState<number | null>(null), tetto = Math.max(60, ...c.st) * 1.06, n = naturaDi(c.natura), P = (i: number, r: number) => { const a = -Math.PI / 2 + (i / 6) * Math.PI * 2; return [100 + Math.cos(a) * r, 84 + Math.sin(a) * r] as const }, via = (r: (k: number) => number) => GIRO.map((s, i) => P(i, r(s)).map(x => x.toFixed(1)).join(' ')).join('L')
  return <figure className="esagono"><svg viewBox="-8 -6 216 184" role="img" aria-label={tr('Stats: ') + c.st.map((v, i) => `${STAT[i]} ${v}`).join(', ')}>
    {[62, 41, 20].map(r => <path key={r} d={'M' + via(() => r) + 'Z'} className="rete" />)}{GIRO.map((_, i) => { const [x, y] = P(i, 62); return <path key={i} d={`M100 84L${x} ${y}`} className="rete" /> })}
    <path d={'M' + via(k => 8 + (c.st[k] / tetto) * 54) + 'Z'} className="forma" />
    {GIRO.map((s, i) => { const [x, y] = P(i, 8 + (c.st[s] / tetto) * 54), [lx, ly] = P(i, 76), anc = i === 0 || i === 3 ? 'middle' : i < 3 ? 'start' : 'end', ox = anc === 'start' ? lx - 8 : anc === 'end' ? lx + 8 : lx; return <g key={s} onPointerEnter={() => setSu(s)} onPointerLeave={() => setSu(null)}><circle cx={x} cy={y} r={su === s ? 5.4 : 4} className="punto" /><circle cx={x} cy={y} r="15" fill="transparent" /><text x={ox} y={ly - (i === 0 ? -1 : 2)} textAnchor={anc} className={'nome' + (n.su === s ? ' su' : n.giu === s ? ' giu' : '')}>{BREVI[s]}{n.su === s ? ' ▲' : n.giu === s ? ' ▼' : ''}</text><text x={ox} y={ly + (i === 0 ? 14 : 12)} textAnchor={anc} className="valore">{c.st[s]}</text></g> })}
  </svg></figure>
}
export function Carta({ c, dove }: { c: Creatura; dove?: string | null }) {
  const d = specie(c.id), [retro, setRetro] = useState(false), rif = useRef<HTMLDivElement>(null), calmo = useStato(s => s.calmo), vai = useVista(v => v.vai), n = naturaDi(c.natura), q = giudizio(c.iv), cr = crescita(c), pro = prossime(c), ev = c.ev.reduce((a, x) => a + x, 0), t1 = TINTE[d.t[0]], t2 = TINTE[d.t[1] ?? d.t[0]]
  const muovi = (e: React.PointerEvent) => { const el = rif.current; if (!el || calmo) return; const b = el.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)); el.style.setProperty('--x', x.toFixed(3)); el.style.setProperty('--y', y.toFixed(3)); el.classList.add('viva') }, ferma = () => { const el = rif.current; if (!el) return; el.classList.remove('viva'); el.style.setProperty('--x', '.5'); el.style.setProperty('--y', '.5') }
  useEffect(() => { // sul telefono la carta segue l'inclinazione del dispositivo, dove il sistema lo permette
    if (calmo || !matchMedia('(pointer:coarse)').matches) return; const f = (e: DeviceOrientationEvent) => { const el = rif.current; if (!el || e.gamma === null || e.beta === null || el.classList.contains('viva')) return; el.style.setProperty('--x', String(Math.min(1, Math.max(0, 0.5 + e.gamma / 60)))); el.style.setProperty('--y', String(Math.min(1, Math.max(0, 0.5 + (e.beta - 45) / 60)))) }; addEventListener('deviceorientation', f); return () => removeEventListener('deviceorientation', f) }, [calmo])
  const gira = () => { suona.foglio(); setRetro(!retro) }, verso = () => { const s = useStato.getState(); if (!s.immagini) return; const a = new Audio(urlVerso(c.id)); a.volume = 0.4; a.play().catch(() => {}) }
  return <div className="banco-carta"><div ref={rif} className={'carta' + (retro ? ' retro' : '') + (c.cromatico ? ' cromatica' : '') + (q.stelle === 4 ? ' rara' : '')} style={{ '--t1': t1, '--t2': t2, '--x': 0.5, '--y': 0.5 } as CSSProperties} onPointerMove={muovi} onPointerLeave={ferma} onPointerCancel={ferma}><div className="corpo">
    <div className="faccia davanti" aria-hidden={retro} inert={retro}><i className="lamina fondo" aria-hidden /><header><h2>{c.nome || d.n}</h2><span>{tr('Lv. ')}<b>{c.liv}</b></span></header>
      <button className="finestra" onClick={verso} aria-label={tr('Hear the cry of ') + d.n}><svg viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden><circle cx="232" cy="50" r="27" fill="#fff" opacity=".5" /><path d="M0 128l46-34 40 26 58-52 52 44 40-24 64 40v72H0z" fill="var(--t2)" opacity=".34" /><path d="M0 152q60-34 128-10t172-12v70H0z" fill="var(--t1)" opacity=".5" /><path d="M0 174q90-26 170-8t130-6v40H0z" fill="var(--t1)" /></svg><i className="lamina" aria-hidden /><Ritratto id={c.id} modo="vivo" cromatico={c.cromatico} /></button>
      <div className="sotto-nome"><span className="tipi">{d.t.map(t => <Tipo key={t} t={t} />)}</span><span className="palla-c"><Palla id={c.ball} />{c.sesso && <i title={c.sesso === 'm' ? tr('Male') : tr('Female')}>{c.sesso === 'm' ? '♂' : '♀'}</i>}</span></div>
      <p className="cita">{d.gn ? tr('Pokémon ') + d.gn + '. ' : ''}{talento(c)}.</p><ul className="mosse-c">{c.mosse.map((m, i) => <li key={m}><Tipo t={MOSSE[m][1]} solo /><b>{MOSSE[m][0]}</b><small>{c.pp[i]}{tr(' PP')}</small></li>)}</ul>
      <footer><span className="stelle" role="img" aria-label={tr('Talent: {0}, {1} stars out of 4', q.voto, q.stelle)}>{'★'.repeat(q.stelle)}<i>{'★'.repeat(4 - q.stelle)}</i></span><b>{q.voto}</b></footer><i className="luce" aria-hidden /></div>
    <div className="faccia dietro" aria-hidden={!retro} inert={!retro}><header><h2>{c.nome || d.n}</h2><span>{n.nome}</span></header><Esagono c={c} /><p className="cita">{incontro(c)}</p><footer><b>{tr('Trainer: ')}{c.allenatore || tr('unknown')}</b></footer><i className="luce" aria-hidden /></div>
  </div></div>
    <div className="scelte centro"><button className="primario" onClick={gira}>{retro ? tr('Back to the front') : tr('Flip the card')}</button><button onClick={() => vai({ carta: null, sez: 'pokedex', pkmn: c.id })}>{tr('About ')}{d.n}</button></div>
    <div className="dettagli-c">
      {c.liv < 100 && <div className="cresce"><p><b>{num(cr.manca)}</b>{tr(' experience points to level ')}{c.liv + 1}</p><Barra v={cr.fatta} max={1} c="var(--azione)" />{(pro.evolve || pro.mossa) && <p className="nota">{pro.evolve && (pro.evolve.liv > c.liv ? tr('Evolves into {0} at level {1}. ', specie(pro.evolve.id).n, pro.evolve.liv) : tr('It’s ready to become {0}. ', specie(pro.evolve.id).n))}{pro.mossa && tr('At {0} it learns {1}.', pro.mossa.liv, MOSSE[pro.mossa.id][0])}</p>}</div>}
      <dl><div><dt>{tr('Nature')}</dt><dd>{n.nome}{n.su !== null ? tr(': more {0}, less {1}', STAT[n.su], STAT[n.giu!]) : tr(', balanced')}</dd></div><div><dt>{tr('Abilities')}</dt><dd>{ABILITA[c.abilita] ?? '?'}</dd></div><div><dt>{tr('Friendship')}</dt><dd>{legameCon(c.amicizia)} <small>({c.amicizia}{tr(' out of 255)')}</small></dd></div>{c.tiene > 0 && OGGETTI[c.tiene] && <div><dt>{tr('Holding')}</dt><dd>{OGGETTI[c.tiene]}</dd></div>}{c.pokerus > 0 && <div><dt>{tr('Pokérus')}</dt><dd>{c.pokerus === 1 ? tr('Active: earns double base points') : tr('Cured: double base points stay forever')}</dd></div>}{dove && <div><dt>{tr('Location')}</dt><dd>{tr('Box ')}{dove.replace(/^Box /, '')}</dd></div>}</dl>
      <table className="punti"><thead><tr><th scope="col">{tr('Stat')}</th><th scope="col">{tr('Value')}</th><th scope="col">{tr('Talent ')}<small>{tr('out of 31')}</small></th><th scope="col">{tr('Base points ')}<small>{tr('out of 255')}</small></th></tr></thead><tbody>{STAT.map((s, i) => <tr key={s}><th scope="row">{s}</th><td>{c.st[i]}</td><td className={c.iv[i] === 31 ? 'pieno' : ''}>{c.iv[i]}</td><td>{c.ev[i]}</td></tr>)}</tbody></table>
      <p className="nota">{tr('Talent is hidden by the game and never changes. Base points are earned by battling: so far ')}{ev}{tr(' out of 510.')}{Math.floor((510 - ev) / 4) > 0 ? tr(' There’s room for another {0} stat points at level 100.', Math.min(127, Math.floor((510 - ev) / 4))) : ''}</p></div></div>
}
/** La carta aperta sopra tutto il resto. */
export function CartaAperta() {
  const k = useVista(v => v.carta), vai = useVista(v => v.vai)
  useEffect(() => { if (!k) return; const f = (e: KeyboardEvent) => { if (e.key === tr('Escape')) vai({ carta: null }) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [k, vai])
  if (!k) return null
  return <div className="velo-carta" role="dialog" aria-modal="true" aria-label={tr('Card of ') + (k.c.nome || specie(k.c.id).n)} onClick={e => { if (e.target === e.currentTarget) vai({ carta: null }) }}><button className="chiudi-carta" autoFocus aria-label={tr('Close this card')} onClick={() => vai({ carta: null })}>✕</button><Carta c={k.c} dove={k.dove} key={k.c.pid} /></div>
}
