import { num, tr } from '../i18n'
import { useMemo, useState } from 'react'
import { catturabili, DEX, TIPI, daQuando, doveSi, specie } from '../lib/dati'
import { cattura, efficacia } from '../lib/lotta'
import { useM, useStato, useTempo } from '../lib/stato'
import { LUOGHI, luogo } from '../data/luoghi'
import { STAGIONI } from '../lib/tempo'
import { suona } from '../lib/suoni'
import { Barra, Ritratto, Tipo, Titolo } from '../ui/base'
import { LaBorsa } from './Borsa'

const VOCI = [['borsa', tr('Bag')], ['cattura', tr('Catching')], ['tipi', tr('Types')], ['raccolta', tr('To collect')], ['stagioni', tr('Seasons')], ['indovina', tr('Who’s that')]] as const
export function Strumenti() {
  const [v, setV] = useState<(typeof VOCI)[number][0]>(() => (useStato.getState().borsa.length ? 'borsa' : 'cattura'))
  return <section className="sez"><Titolo>{tr('Tools')}</Titolo><div className="schede" role="tablist">{VOCI.map(([k, n]) => <button key={k} role="tab" aria-selected={v === k} onClick={() => setV(k)}>{n}</button>)}</div>{v === 'borsa' ? <LaBorsa /> : v === 'cattura' ? <Cattura /> : v === 'tipi' ? <Tipi /> : v === 'raccolta' ? <Raccolta /> : v === 'stagioni' ? <Stagioni /> : <Indovina />}</section>
}
function Cattura() {
  const m = useM(), l = useMemo(() => catturabili(Math.max(m, 1)).sort((a, b) => a.n.localeCompare(b.n)), [m]), [id, setId] = useState(l[0].id), [ps, setPs] = useState(30), [st, setSt] = useState(1), [t, setT] = useState(1), [buio, setBuio] = useState(false), d = specie(l.some(x => x.id === id) ? id : l[0].id)
  const balls: [string, number][] = [[tr('Poké Ball'), 1], [tr('Great Ball'), 1.5], [tr('Ultra Ball'), 2], [tr('Net Ball'), d.t.includes(10) || d.t.includes(6) ? 3 : 1], [tr('Dusk Ball'), buio ? 3.5 : 1], [tr('Quick Ball'), t === 1 ? 5 : 1], [tr('Timer Ball'), Math.min(4, 1 + t * 0.3)]]
  const r = balls.map(([n, b]) => [n, cattura(d.c, ps / 100, b, st)] as const).sort((a, b) => b[1] - a[1])
  return <><p>{tr('Choose the Pokémon and the situation: I’ll tell you which Ball to throw.')}</p><div className="modulo"><label>{tr('Pokémon')}<select id="c-pk" value={d.id} onChange={e => setId(+e.target.value)}>{l.map(x => <option key={x.id} value={x.id}>{x.n}</option>)}</select></label>
    <label>{tr('HP left: ')}{ps}%<input id="c-ps" type="range" min={1} max={100} value={ps} onChange={e => setPs(+e.target.value)} /></label>
    <label>{tr('Status@@all')}<select id="c-st" value={st} onChange={e => setSt(+e.target.value)}><option value={1}>{tr('None')}</option><option value={2.5}>{tr('Asleep or frozen')}</option><option value={1.5}>{tr('Paralyzed, burned or poisoned')}</option></select></label>
    <label>{tr('Turn: ')}{t}<input id="c-t" type="range" min={1} max={20} value={t} onChange={e => setT(+e.target.value)} /></label><label className="casella"><input id="c-b" type="checkbox" checked={buio} onChange={e => setBuio(e.target.checked)} />{tr('At night or in a cave')}</label></div>
    <ul className="balls">{r.map(([n, p], i) => <li key={n} className={i ? '' : 'primo'}><b>{n}</b><Barra v={p} max={1} c="var(--azione)" /><em>{p >= 1 ? '100' : (p * 100).toFixed(p < 0.1 ? 1 : 0)}%</em><small>{p >= 1 ? tr('certain') : Math.ceil(1 / p) === 1 ? tr('about 1 throw') : tr('about {0} throws', Math.ceil(1 / p))}</small></li>)}</ul></>
}
function Tipi() {
  const [s, setS] = useState<number[]>([10]), tocca = (t: number) => { suona.tic(); setS(s.includes(t) ? s.filter(x => x !== t) : [...s, t].slice(-2)) }
  const g = [4, 2, 0.5, 0.25, 0].map(v => [v, TIPI.map((_, i) => i).filter(i => s.length && efficacia(i, s) === v)] as const)
  return <><p>{tr('Tap one or two of the opponent’s types. Fairy doesn’t exist here yet, and Steel resists Ghost and Dark.')}</p><div className="tastiera">{TIPI.map((n, i) => <button key={n} aria-pressed={s.includes(i)} className={s.includes(i) ? 'si' : ''} onClick={() => tocca(i)}><Tipo t={i} /></button>)}</div>
    {g.map(([v, l]) => l.length > 0 && <div className="subisce" key={v}><b>{{ 4: tr('Takes quadruple damage'), 2: tr('Takes double damage'), 0.5: tr('Takes half damage'), 0.25: tr('Takes a quarter'), 0: tr('Immune') }[v]}</b><div className="tipi">{l.map(i => <Tipo key={i} t={i} />)}</div></div>)}</>
}
function Raccolta() {
  const m = useM(), f = useStato(s => s.fatti), scambia = useStato(s => s.scambia), [solo, setSolo] = useState(true)
  const v = LUOGHI.filter(l => l.m <= m).flatMap(l => l.p.map((p, i) => ({ l, p, k: l.id + ':' + i }))).filter(x => (x.p[1] === 'oggetto' || x.p[1] === 'leggenda') && x.p[0] <= m), n = v.filter(x => f[x.k]).length, mostra = v.filter(x => !solo || !f[x.k])
  return <><p className="grande-testo">{n}{tr(' out of ')}{v.length}{tr(' among items and encounters already within reach.')}</p><Barra v={n} max={v.length} c="var(--azione)" /><label className="casella"><input id="r-solo" type="checkbox" checked={solo} onChange={e => setSolo(e.target.checked)} />{tr('Show only what’s missing')}</label>
    <ul className="lista-fatti">{mostra.map(x => <li key={x.k}><label><input id={'r-' + x.k} type="checkbox" checked={!!f[x.k]} onChange={() => { suona.tic(); scambia('fatti', x.k) }} /><span><b>{x.l.n}</b>{x.p[2]}</span></label></li>)}</ul>{!mostra.length && <p>{tr('You’ve collected everything you can, so far.')}</p>}</>
}
function Stagioni() {
  const { stagione } = useTempo(), MESI = [tr('January'), tr('February'), tr('March'), tr('April'), tr('May'), tr('June'), tr('July'), tr('August'), tr('September'), tr('October'), tr('November'), tr('December')], COSE = [tr('Deerling and Sawsbuck are pink. There are more flower Pokémon around.'), tr('The days are very long and vacationers arrive in Undella Town.'), tr('Early sunsets and orange leaves. Some encounters change.'), tr('Long nights. Snow covers the north and opens passages. It’s Cubchoo’s season.')]
  return <><p>{tr('Unova follows your DS’s clock: every real month is a season.')}</p><ol className="stagioni">{STAGIONI.map((s, i) => <li key={s} className={i === stagione ? 'ora' : ''}><b>{s}</b><span>{MESI.filter((_, k) => k % 4 === i).join(', ')}</span><p>{COSE[i]}</p></li>)}</ol></>
}
function Indovina() {
  const m = useM(), s = useStato(), pool = useMemo(() => DEX.filter(d => d.u !== null && daQuando(d.id) <= m), [m]), nuovo = () => { const x = [...pool].sort(() => Math.random() - 0.5).slice(0, 4); return { giusto: x[Math.floor(Math.random() * x.length)], op: x } }
  const [g, setG] = useState(nuovo), [r, setR] = useState<number | null>(null), [serie, setSerie] = useState(0), d = g.giusto, dove = doveSi(d.id, m), z = dove.zone[0]?.loc ?? dove.unici[0]?.[1]
  const scegli = (id: number) => { if (r !== null) return; setR(id); if (id === d.id) { suona.foglio(); const n = serie + 1; setSerie(n); if (n > s.record) s.set({ record: n }) } else { suona.no(); setSerie(0) } }
  return <div className="indovina"><p>{tr('Only Pokémon you may already have met: no surprises spoiled.')}</p><div className={'ombra' + (r !== null ? ' svelato' : '')}><Ritratto id={d.id} modo="tavola" /></div>
    <ul className="puntini"><li>{tr('It’s ')}{num(d.ht / 10)}{tr(' m tall and weighs ')}{num(d.w / 10)}{tr(' kg.')}</li><li>{tr('Its best stat is ')}{[tr('HP@@the'), tr('Attack@@the'), tr('Defense@@the'), tr('Special Attack@@the'), tr('Special Defense@@the'), tr('Speed@@the')][d.s.indexOf(Math.max(...d.s))]}.</li>{z && <li>{tr('You may have seen it here: ')}{luogo(z).n}.</li>}</ul>
    <div className="opzioni">{g.op.map(x => <button key={x.id} className={r === null ? '' : x.id === d.id ? 'giusta' : x.id === r ? 'sbagliata' : ''} onClick={() => scegli(x.id)}>{x.n}</button>)}</div>{r !== null && <button className="primario" onClick={() => { setG(nuovo()); setR(null) }}>{r === d.id ? tr('Correct! Another one') : tr('It was ') + d.n + tr('. Try again')}</button>}<p className="nota">{tr('Current streak ')}{serie}{tr(', record ')}{s.record}.</p></div>
}
