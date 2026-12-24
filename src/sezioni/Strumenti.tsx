import { useMemo, useState } from 'react'
import { catturabili, DEX, TIPI, daQuando, doveSi, specie } from '../lib/dati'
import { cattura, efficacia } from '../lib/lotta'
import { useM, useStato, useTempo } from '../lib/stato'
import { LUOGHI, luogo } from '../data/luoghi'
import { STAGIONI } from '../lib/tempo'
import { suona } from '../lib/suoni'
import { Barra, Ritratto, Tipo, Titolo } from '../ui/base'
import { LaBorsa } from './Borsa'

const VOCI = [['borsa', 'Borsa'], ['cattura', 'Cattura'], ['tipi', 'Tipi'], ['raccolta', 'Da raccogliere'], ['stagioni', 'Stagioni'], ['indovina', 'Indovina chi']] as const
export function Strumenti() {
  const [v, setV] = useState<(typeof VOCI)[number][0]>(() => (useStato.getState().borsa.length ? 'borsa' : 'cattura'))
  return <section className="sez"><Titolo>Strumenti</Titolo><div className="schede" role="tablist">{VOCI.map(([k, n]) => <button key={k} role="tab" aria-selected={v === k} onClick={() => setV(k)}>{n}</button>)}</div>{v === 'borsa' ? <LaBorsa /> : v === 'cattura' ? <Cattura /> : v === 'tipi' ? <Tipi /> : v === 'raccolta' ? <Raccolta /> : v === 'stagioni' ? <Stagioni /> : <Indovina />}</section>
}
function Cattura() {
  const m = useM(), l = useMemo(() => catturabili(Math.max(m, 1)).sort((a, b) => a.n.localeCompare(b.n)), [m]), [id, setId] = useState(l[0].id), [ps, setPs] = useState(30), [st, setSt] = useState(1), [t, setT] = useState(1), [buio, setBuio] = useState(false), d = specie(l.some(x => x.id === id) ? id : l[0].id)
  const balls: [string, number][] = [['Poké Ball', 1], ['Mega Ball', 1.5], ['Ultra Ball', 2], ['Rete Ball', d.t.includes(10) || d.t.includes(6) ? 3 : 1], ['Scuro Ball', buio ? 3.5 : 1], ['Velox Ball', t === 1 ? 5 : 1], ['Timer Ball', Math.min(4, 1 + t * 0.3)]]
  const r = balls.map(([n, b]) => [n, cattura(d.c, ps / 100, b, st)] as const).sort((a, b) => b[1] - a[1])
  return <><p>Scegli il Pokémon e la situazione: ti dico quale Ball lanciare.</p><div className="modulo"><label>Pokémon<select id="c-pk" value={d.id} onChange={e => setId(+e.target.value)}>{l.map(x => <option key={x.id} value={x.id}>{x.n}</option>)}</select></label>
    <label>PS rimasti: {ps}%<input id="c-ps" type="range" min={1} max={100} value={ps} onChange={e => setPs(+e.target.value)} /></label>
    <label>Stato<select id="c-st" value={st} onChange={e => setSt(+e.target.value)}><option value={1}>Nessuno</option><option value={2.5}>Addormentato o congelato</option><option value={1.5}>Paralizzato, scottato o avvelenato</option></select></label>
    <label>Turno: {t}<input id="c-t" type="range" min={1} max={20} value={t} onChange={e => setT(+e.target.value)} /></label><label className="casella"><input id="c-b" type="checkbox" checked={buio} onChange={e => setBuio(e.target.checked)} />Di notte o in grotta</label></div>
    <ul className="balls">{r.map(([n, p], i) => <li key={n} className={i ? '' : 'primo'}><b>{n}</b><Barra v={p} max={1} c="var(--azione)" /><em>{p >= 1 ? '100' : (p * 100).toFixed(p < 0.1 ? 1 : 0)}%</em><small>{p >= 1 ? 'sicura' : 'circa ' + Math.ceil(1 / p) + (Math.ceil(1 / p) === 1 ? ' lancio' : ' lanci')}</small></li>)}</ul></>
}
function Tipi() {
  const [s, setS] = useState<number[]>([10]), tocca = (t: number) => { suona.tic(); setS(s.includes(t) ? s.filter(x => x !== t) : [...s, t].slice(-2)) }
  const g = [4, 2, 0.5, 0.25, 0].map(v => [v, TIPI.map((_, i) => i).filter(i => s.length && efficacia(i, s) === v)] as const)
  return <><p>Tocca uno o due tipi dell’avversario. Qui il tipo Folletto non esiste ancora, e Acciaio resiste a Spettro e Buio.</p><div className="tastiera">{TIPI.map((n, i) => <button key={n} aria-pressed={s.includes(i)} className={s.includes(i) ? 'si' : ''} onClick={() => tocca(i)}><Tipo t={i} /></button>)}</div>
    {g.map(([v, l]) => l.length > 0 && <div className="subisce" key={v}><b>{{ 4: 'Subisce il quadruplo', 2: 'Subisce il doppio', 0.5: 'Subisce la metà', 0.25: 'Subisce un quarto', 0: 'Immune' }[v]}</b><div className="tipi">{l.map(i => <Tipo key={i} t={i} />)}</div></div>)}</>
}
function Raccolta() {
  const m = useM(), f = useStato(s => s.fatti), scambia = useStato(s => s.scambia), [solo, setSolo] = useState(true)
  const v = LUOGHI.filter(l => l.m <= m).flatMap(l => l.p.map((p, i) => ({ l, p, k: l.id + ':' + i }))).filter(x => (x.p[1] === 'oggetto' || x.p[1] === 'leggenda') && x.p[0] <= m), n = v.filter(x => f[x.k]).length, mostra = v.filter(x => !solo || !f[x.k])
  return <><p className="grande-testo">{n} su {v.length} tra oggetti e incontri già alla tua portata.</p><Barra v={n} max={v.length} c="var(--azione)" /><label className="casella"><input id="r-solo" type="checkbox" checked={solo} onChange={e => setSolo(e.target.checked)} />Mostra solo quello che manca</label>
    <ul className="lista-fatti">{mostra.map(x => <li key={x.k}><label><input id={'r-' + x.k} type="checkbox" checked={!!f[x.k]} onChange={() => { suona.tic(); scambia('fatti', x.k) }} /><span><b>{x.l.n}</b>{x.p[2]}</span></label></li>)}</ul>{!mostra.length && <p>Hai raccolto tutto quello che si può, fin qui.</p>}</>
}
function Stagioni() {
  const { stagione } = useTempo(), MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'], COSE = ['Deerling e Sawsbuck sono rosa. In giro ci sono più Pokémon da fiore.', 'Le giornate sono lunghissime e a Spiraria arrivano i villeggianti.', 'Tramonti anticipati e foglie arancio. Alcuni incontri cambiano.', 'Notti lunghe. La neve copre il nord e apre passaggi. È la stagione di Cubchoo.']
  return <><p>Unima segue l’orologio del tuo DS: ogni mese vero è una stagione.</p><ol className="stagioni">{STAGIONI.map((s, i) => <li key={s} className={i === stagione ? 'ora' : ''}><b>{s}</b><span>{MESI.filter((_, k) => k % 4 === i).join(', ')}</span><p>{COSE[i]}</p></li>)}</ol></>
}
function Indovina() {
  const m = useM(), s = useStato(), pool = useMemo(() => DEX.filter(d => d.u !== null && daQuando(d.id) <= m), [m]), nuovo = () => { const x = [...pool].sort(() => Math.random() - 0.5).slice(0, 4); return { giusto: x[Math.floor(Math.random() * x.length)], op: x } }
  const [g, setG] = useState(nuovo), [r, setR] = useState<number | null>(null), [serie, setSerie] = useState(0), d = g.giusto, dove = doveSi(d.id, m), z = dove.zone[0]?.loc ?? dove.unici[0]?.[1]
  const scegli = (id: number) => { if (r !== null) return; setR(id); if (id === d.id) { suona.foglio(); const n = serie + 1; setSerie(n); if (n > s.record) s.set({ record: n }) } else { suona.no(); setSerie(0) } }
  return <div className="indovina"><p>Solo Pokémon che puoi già aver incontrato: nessuna sorpresa rovinata.</p><div className={'ombra' + (r !== null ? ' svelato' : '')}><Ritratto id={d.id} modo="tavola" /></div>
    <ul className="puntini"><li>Alto {(d.ht / 10).toLocaleString('it-IT')} m, pesa {(d.w / 10).toLocaleString('it-IT')} kg.</li><li>La sua statistica migliore è {['i PS', 'l’Attacco', 'la Difesa', 'l’Attacco Speciale', 'la Difesa Speciale', 'la Velocità'][d.s.indexOf(Math.max(...d.s))]}.</li>{z && <li>L’hai forse visto qui: {luogo(z).n}.</li>}</ul>
    <div className="opzioni">{g.op.map(x => <button key={x.id} className={r === null ? '' : x.id === d.id ? 'giusta' : x.id === r ? 'sbagliata' : ''} onClick={() => scegli(x.id)}>{x.n}</button>)}</div>{r !== null && <button className="primario" onClick={() => { setG(nuovo()); setR(null) }}>{r === d.id ? 'Esatto! Un altro' : 'Era ' + d.n + '. Riprova'}</button>}<p className="nota">Serie attuale {serie}, record {s.record}.</p></div>
}
