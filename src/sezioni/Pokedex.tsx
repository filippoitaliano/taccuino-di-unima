import { num, tr } from '../i18n'
import { useMemo, useState } from 'react'
import { DEX, IMPARA, METODI, MOSSE, STAT, TIPI, UNIMA, altrove, daQuando, doveSi, famiglia, nomeMT, specie, visibile } from '../lib/dati'
import { efficacia, mosseConsigliate } from '../lib/lotta'
import { useM, useStato, useTempo, useVista } from '../lib/stato'
import { luogo } from '../data/luoghi'
import { FERMATE } from '../data/fermate'
import { Barra, MiaImmagine, Ritratto, Tipo, Titolo, TINTE } from '../ui/base'
import { urlVerso } from '../lib/immagini'
import { suona } from '../lib/suoni'
import { useVoce } from '../lib/vocedex'
import { ISPIRAZIONI } from '../data/ispirazioni'
import { VOCI } from '../data/enciclopedia'
import { ABILITA_TESTI } from '../data/abilita'
import { CRESCITA, GRUPPI } from '../lib/sapere'

export function Pokedex() {
  const id = useVista(v => v.pkmn), m = useM()
  return id && visibile(id, m) ? <Scheda id={id} key={id} /> : <Elenco />
}
function Elenco() {
  const m = useM(), vai = useVista(v => v.vai), presi = useStato(s => s.presi), visti = useStato(s => s.visti), [q, setQ] = useState(''), [t, setT] = useState(-1), [f, setF] = useState<'tutti' | 'mancanti' | 'presi'>('tutti'), [naz, setNaz] = useState(false)
  const base = naz ? DEX : UNIMA
  const l = useMemo(() => base.filter(d => { const v = visibile(d.id, m); if ((q || t >= 0 || f !== 'tutti') && !v) return false; return (!q || d.n.toLowerCase().includes(q.toLowerCase())) && (t < 0 || d.t.includes(t)) && (f === 'tutti' || (f === 'presi') === !!presi[d.id]) }), [base, q, t, f, m, presi])
  const alla = base.filter(d => daQuando(d.id) <= m).length, n = base.filter(d => presi[d.id]).length
  return <section className="sez larga"><Titolo dx={m >= 27 ? <div className="segmenti"><button className={naz ? '' : 'si'} onClick={() => setNaz(false)}>{tr('Unova')}</button><button className={naz ? 'si' : ''} onClick={() => setNaz(true)}>{tr('National')}</button></div> : undefined}>{tr('Pokédex')}</Titolo>
    <p className="grande-testo">{tr('You have ')}{n}{tr('. Right now you can have ')}{alla}{tr(', the rest is covered.')}</p><Barra v={n} max={alla} c="var(--azione)" />
    <div className="filtri"><input id="cerca-pk" type="search" placeholder={tr('Search by name')} value={q} onChange={e => setQ(e.target.value)} />
      <select id="tipo-pk" value={t} onChange={e => setT(+e.target.value)} aria-label={tr('Type')}><option value={-1}>{tr('All types')}</option>{TIPI.map((x, i) => <option key={x} value={i}>{x}</option>)}</select>
      <div className="segmenti">{([['tutti', tr('All')], ['mancanti', tr('To catch')], ['presi', tr('Caught')]] as const).map(([k, n]) => <button key={k} className={f === k ? 'si' : ''} aria-pressed={f === k} onClick={() => setF(k)}>{n}</button>)}</div></div>
    <ul className="griglia">{l.map(d => { const v = visibile(d.id, m); return <li key={d.id}><button disabled={!v} className={(presi[d.id] ? 'preso ' : visti[d.id] ? 'visto ' : '') + (v ? '' : 'chiuso')} onClick={() => { suona.tic(); vai({ pkmn: d.id }) }}><small>{naz ? d.id : String(d.u).padStart(3, '0')}</small><Ritratto id={d.id} coperto={!v} /><b>{v ? d.n : tr('Covered')}</b></button></li> })}</ul>
    {!l.length && <p className="nota">{tr('No Pokémon among those already discovered matches the filters.')}</p>}</section>
}
function Scheda({ id }: { id: number }) {
  const d = specie(id), m = useM(), s = useStato(), vai = useVista(v => v.vai), { stagione } = useTempo(), [tab, setTab] = useState<'dove' | 'storia' | 'lotta' | 'mosse'>('dove'), dove = doveSi(id, m), alt = altrove(id)
  const tot = d.s.reduce((a, b) => a + b, 0), fam = famiglia(id), dif = TIPI.map((_, i) => ({ i, x: efficacia(i, d.t) }))
  const inSq = s.squadra.some(x => x.id === id), liv = FERMATE[s.m].liv, L = IMPARA[id]
  const verso = () => { const a = new Audio(urlVerso(id)); a.volume = 0.4; a.play().catch(() => {}) }
  const gruppo = (f: (x: number) => boolean) => dif.filter(x => f(x.x))
  return <section className="sez scheda"><button className="testo indietro" onClick={() => vai({ pkmn: null })}>{tr('The whole Pokédex')}</button>
    <div className="eroe" style={{ background: `linear-gradient(118deg, ${TINTE[d.t[0]]} 0 56%, ${TINTE[d.t[1] ?? d.t[0]]} 56% 100%)` }}><div><small>{d.u !== null ? tr('No. ') + String(d.u).padStart(3, '0') : tr('National ') + d.id}</small><h1 style={d.n.length > 8 ? { fontSize: 'clamp(20px,5.8cqi,42px)' } : undefined}>{d.n}</h1><div className="tipi">{d.t.map(t => <Tipo key={t} t={t} />)}</div><button className="vivo-qui" onClick={() => { suona.apri(); vai({ vivo: { modo: 'vero', id } }) }}>{tr('See it live')}</button></div><div className="figura"><Ritratto id={id} modo="tavola" /></div></div>
    <div className="scelte strette"><button className={s.presi[id] ? 'si' : 'primario'} aria-pressed={!!s.presi[id]} onClick={() => { suona.apri(); s.scambia('presi', id) }}>{s.presi[id] ? tr('Caught@@one') : tr('Mark as caught')}</button><button className={s.visti[id] ? 'si' : ''} aria-pressed={!!s.visti[id]} onClick={() => s.scambia('visti', id)}>{s.visti[id] ? tr('Seen') : tr('Mark as seen')}</button>
      <button disabled={inSq || s.squadra.length > 5} onClick={() => { suona.apri(); s.set({ squadra: [...s.squadra, { id, liv, mosse: mosseConsigliate(id, liv) }] }) }}>{inSq ? tr('In your party') : s.squadra.length > 5 ? tr('Party full') : tr('Add to party')}</button>{s.immagini && <button onClick={verso}>{tr('Cry')}</button>}</div>
    <MiaImmagine k={'p' + id} />
    <div className="schede" role="tablist">{([['dove', tr('Where to find it')], ['storia', tr('Story')], ['lotta', tr('In battle')], ['mosse', tr('Moves')]] as const).map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
    {tab === 'dove' && <>
      {dove.unici.map(u => <button key={u[1] + u[4]} className="riga-azione" onClick={() => vai({ sez: 'luoghi', luogo: u[1] })}><b>{luogo(u[1]).n}</b><span>{tr('Lv. ')}{u[3]}. {u[4]}</span></button>)}
      {dove.zone.map((z, i) => { const r = z.righe.find(x => x.p === id)!, ora = r.r[stagione]; return <button key={i} className="riga-azione" onClick={() => vai({ sez: 'luoghi', luogo: z.loc })}><b>{luogo(z.loc).n}</b><span>{METODI[z.met]}{z.zona && ', ' + z.zona.toLowerCase()}{tr('. Lv. ')}{r.a === r.b ? r.a : `${r.a}–${r.b}`}</span><em>{ora ? ora + '%' : tr('Another season')}</em></button> })}
      {!dove.unici.length && !dove.zone.length && <p>{alt ?? (d.f && daQuando(id) < 99 ? (dove.coperte > 0 ? tr('For now you only get it by evolving.') : tr('Not found in the wild: you get it by evolving.')) : tr('Not found in Pokémon White: it comes from trades, Poké Transfer or past events.'))}</p>}
      {dove.coperte > 0 && <p className="nota">{tr('Later in the story you’ll meet it elsewhere too.')}</p>}
      <h2>{tr('Evolutions')}</h2><div className="evo">{fam.map((g, i) => <div key={i}>{g.map(x => { const v = visibile(x.id, m) || m >= 27; return <button key={x.id} disabled={!v} className={x.id === id ? 'qui' : ''} onClick={() => vai({ pkmn: x.id })}>{x.e && <small>{v ? x.e : tr('evolves later')}</small>}<Ritratto id={x.id} coperto={!v} /><b>{v ? x.n : '???'}</b></button> })}</div>)}</div>
      <h2>{tr('How to catch it')}</h2><p>{tr('Catch rate ')}{d.c}{tr(' out of 255. ')}{d.c >= 150 ? tr('Ordinary Poké Balls are enough.') : d.c >= 75 ? tr('Lower its HP and almost any Ball will do.') : d.c >= 25 ? tr('Weaken it and put it to sleep: a suitable Ball pays off.') : tr('Very hard: save, bring Dusk Balls or Timer Balls and lots of patience.')}</p></>}
    {tab === 'storia' && <Storia id={id} />}
    {tab === 'lotta' && <><h2>{tr('Base stats, total ')}{tot}</h2><div className="stat">{d.s.map((v, i) => <div key={i}><span>{STAT[i]}</span><b>{v}</b><Barra v={v} max={160} c={TINTE[d.t[0]]} /></div>)}</div>
      <h2>{tr('Abilities')}</h2><dl className="fatti-voce">{[...new Set(d.a)].map(a => <div key={a}><dt>{a}</dt><dd>{ABILITA_TESTI[a]}</dd></div>)}{d.h && <div><dt>{d.h}<br /><small>{tr('special')}</small></dt><dd>{ABILITA_TESTI[d.h]}</dd></div>}</dl>
      <h2>{tr('How much it takes')}</h2>{([[tr('Quadruple'), gruppo(x => x === 4)], [tr('Double'), gruppo(x => x === 2)], [tr('Half'), gruppo(x => x === 0.5)], [tr('A quarter'), gruppo(x => x === 0.25)], [tr('Nothing'), gruppo(x => x === 0)]] as const).map(([n, g]) => g.length > 0 && <div key={n} className="subisce"><b>{n}</b><div className="tipi">{g.map(x => <Tipo key={x.i} t={x.i} />)}</div></div>)}</>}
    {tab === 'mosse' && L && <><h2>{tr('By leveling up')}</h2><Tabella righe={L.l.map(([l, x]) => [l === 1 ? tr('Start') : tr('Lv. ') + l, x])} /><h2>{tr('With TMs and HMs')}</h2><Tabella righe={L.t.map(x => [nomeMT(x) ?? '', x])} /></>}
  </section>
}
/** Chi è, prima ancora di che cosa sa fare: origine del nome, voce originale, abitudini. */
function Storia({ id }: { id: number }) {
  const d = specie(id), m = useM(), vai = useVista(v => v.vai), isp = ISPIRAZIONI[id], detto = useVoce(id), voci = VOCI.filter(v => v.m <= m && v.pk?.includes(id)), uova = d.gu.filter(g => g !== 15)
  return <>{isp && <div className="nascita"><p><b>{tr('The name.')}</b> {isp[0]}</p><p>{isp[1]}</p></div>}
    {detto && detto.length > 0 && <figure className="cita-dex">{detto.map(t => <blockquote key={t}>{t}</blockquote>)}<figcaption>{tr('From the game’s Pokédex, read online from PokeAPI.')}</figcaption></figure>}
    <dl className="fatti-voce">{d.gn && <div><dt>{tr('Category')}</dt><dd>{tr('Pokémon ')}{d.gn}</dd></div>}<div><dt>{tr('Height and weight')}</dt><dd>{num(d.ht / 10)} m, {num(d.w / 10)}{tr(' kg')}</dd></div><div><dt>{tr('Growth')}</dt><dd>{CRESCITA[d.cr]}</dd></div><div><dt>{tr('Eggs')}</dt><dd>{uova.length ? uova.map(g => GRUPPI[g]).join(tr(' and ')) : tr('It has none')}</dd></div><div><dt>{tr('If you beat it')}</dt><dd>{d.y.map(([s, n]) => `+${n} ${STAT[s]}`).join(', ') || tr('No base points')}</dd></div></dl>
    {voci.length > 0 && <><h2>{tr('The encyclopedia mentions it')}</h2><div className="vicine">{voci.map(v => <button key={v.id} onClick={() => { suona.tic(); vai({ sez: 'enciclopedia', voce: v.id }) }}><b>{v.t}</b><span>{v.s}</span></button>)}</div></>}</>
}
const Tabella = ({ righe }: { righe: [string, number][] }) => <table className="mosse"><thead><tr><th>{tr('When')}</th><th>{tr('Move')}</th><th>{tr('Power')}</th><th>{tr('Acc.')}</th></tr></thead><tbody>{righe.map(([q, x], i) => { const y = MOSSE[x]; return <tr key={i}><td>{q}</td><td><Tipo t={y[1]} solo /> {y[0]}</td><td>{y[2] === 1 ? tr('Status@@all') : y[3] || tr('Varies')}</td><td>{y[4] || '—'}</td></tr> })}</tbody></table>
