import { num, tr } from '../i18n'
import { aCheServe } from '../lib/oggetti'
import { Oggetto } from '../ui/oggetto'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIE, VOCI, voce, type Categoria, type Voce } from '../data/enciclopedia'
import { ABILITA_TESTI } from '../data/abilita'
import { STRUMENTI_TESTI } from '../data/strumenti'
import { luogo } from '../data/luoghi'
import { CIELO, FIGURE, GRUPPI, accanto, cerca, completa, doveAllenarsi, luce, rimandi, type Costellazione, type Trovato } from '../lib/sapere'
import { DEX, IMPARA, METODI, MOSSE, STAT, TIPI, UNIMA, nomeMT, specie, visibile } from '../lib/dati'
import { NATURE } from '../lib/gen5'
import { OGGETTI, quanti } from '../lib/borsa'
import { useCartuccia } from '../lib/cartuccia'
import { useM, useStato, useTempo, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { Ritratto, Tipo, Titolo } from '../ui/base'
import { appunti, conNome, metaDi, useMemoria } from '../lib/aralia'
import { Busto, NOMI_META, vaiA } from '../ui/Aralia'

/** Segna una voce come letta e, se completa la sua figura, lo festeggia. */
export function leggi(id: string) {
  const s = useStato.getState(), v = voce(id); if (!v || s.voci.includes(id)) return
  const lette = [...s.voci, id]; s.set({ voci: lette })
  if (completa(v.c, lette)) { suona.fermata(); useVista.getState().vai({ avviso: { testo: tr('Constellation complete: {0}.', CATEGORIE[v.c].n) } }) }
}
const caso = (m: number, lette: string[]) => { const a = VOCI.filter(v => v.m <= m), n = a.filter(v => !lette.includes(v.id)), l = n.length ? n : a; return l[Math.floor(Math.random() * l.length)].id }

/** Una costellazione disegnata: incisione antica sotto, stelle toccabili sopra. */
export function Figura({ q, accesa, su, scegli, piccola }: { q: Costellazione; accesa?: string | null; su?: (id: string | null) => void; scegli?: (id: string) => void; piccola?: boolean }) {
  const m = useM(), lette = useStato(s => s.voci), l = q.stelle.map(s => luce(s.v, m, lette)), piena = completa(q.c, lette)
  return <svg className={'figura-c' + (piena ? ' piena' : '') + (piccola ? ' piccola' : '')} viewBox="-3 -1 106 102" role={piccola ? 'presentation' : 'group'} aria-label={piccola ? undefined : CATEGORIE[q.c].n}>
    <path className="incisione" d={FIGURE[q.c].disegno} />
    {q.linee.map(([a, b], i) => <line key={i} className={l[a] === 'letta' && l[b] === 'letta' ? 'viva' : l[a] !== 'coperta' && l[b] !== 'coperta' ? 'aperta' : ''} x1={q.stelle[a].x} y1={q.stelle[a].y} x2={q.stelle[b].x} y2={q.stelle[b].y} />)}
    {q.stelle.map((s, i) => { const c = l[i] === 'coperta', sel = accesa === s.v.id
      return <g key={s.v.id} className={'stella ' + l[i] + (sel ? ' scelta' : '')} style={{ '--f': (i * 0.37) % 1 } as React.CSSProperties} transform={`translate(${s.x} ${s.y})`} onPointerEnter={() => !c && su?.(s.v.id)} onPointerLeave={() => su?.(null)} onClick={scegli && !c ? () => scegli(s.v.id) : undefined}>{!piccola && <circle className="presa" r="5.4" />}<circle className="alone" r={c ? 0 : sel ? 6 : 3.6} />{c ? <circle r=".7" /> : <path d={`M0-${sel ? 4.4 : 2.9}Q.35-.35 ${sel ? 4.4 : 2.9} 0 .35.35 0 ${sel ? 4.4 : 2.9}-.35.35-${sel ? 4.4 : 2.9} 0-.35-.35 0-${sel ? 4.4 : 2.9}Z`} />}</g> })}</svg>
}

const Testo = ({ t, m }: { t: string; m: number }) => { const vai = useVista(v => v.vai), va = (p: Parameters<typeof vai>[0]) => { suona.tic(); vai({ ...p, planetario: false }) }
  return <p>{rimandi(t, m).map((x, i) => typeof x === 'string' ? x : <button key={i} className="rimando" onClick={() => va(x.t === 'pk' ? { sez: 'pokedex', pkmn: x.id } : { sez: 'luoghi', luogo: x.id })}>{x.n}</button>)}</p> }

/** La pagina di una voce. Vive nel pannello e, uguale, dentro al planetario. */
export function Pagina({ v, apri, alto = true }: { v: Voce; apri: (id: string) => void; alto?: boolean }) {
  const m = useM(), vai = useVista(x => x.vai), lette = useStato(s => s.voci), q = CIELO.find(c => c.c === v.c)!, pk = (v.pk ?? []).filter(p => visibile(p, m)), vic = (v.v ?? []).map(voce).filter((x): x is Voce => !!x), ap = vic.filter(x => x.m <= m), prima = accanto(v.id, -1, m), dopo = accanto(v.id, 1, m)
  useEffect(() => { suona.foglio(); const t = setTimeout(() => leggi(v.id), 900); return () => clearTimeout(t) }, [v.id])
  return <article className="pagina-voce" key={v.id}>
    <header className={alto ? 'cielo-voce' : 'testa-voce'}>{alto && <Figura q={q} accesa={v.id} piccola />}<div><small>{CATEGORIE[v.c].n}{tr(', star ')}{q.stelle.findIndex(s => s.v.id === v.id) + 1}{tr(' of ')}{q.stelle.length}</small><h1>{v.t}</h1><p className="voce">{v.s}</p></div></header>
    <div className="corpo-voce">{v.p.map((t, i) => <Testo key={i} t={t} m={m} />)}</div>
    {v.f && <dl className="fatti-voce">{v.f.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
    {pk.length > 0 && <div className="ritratti-voce">{pk.map(p => <button key={p} onClick={() => { suona.tic(); vai({ sez: 'pokedex', pkmn: p, planetario: false }) }}><Ritratto id={p} modo="vivo" /><b>{specie(p).n}</b></button>)}</div>}
    {v.l && luogo(v.l).m <= m && <button className="riga-azione" onClick={() => { suona.apri(); vai({ sez: 'luoghi', luogo: v.l!, planetario: false }) }}><b>{luogo(v.l).n}</b><span>{tr('See it on the map')}</span></button>}
    {vic.length > 0 && <><h2>{tr('Nearby stars')}</h2><div className="vicine">{ap.map(x => <button key={x.id} className={lette.includes(x.id) ? 'letta' : ''} onClick={() => apri(x.id)}><b>{x.t}</b><span>{x.s}</span></button>)}{vic.length > ap.length && <p className="nota">{vic.length - ap.length === 1 ? tr('One more lights up') : tr('{0} more light up', vic.length - ap.length)}{tr(' further along the journey.')}</p>}</div></>}
    <div className="scelte">{prima && <button onClick={() => apri(prima)}>{tr('Previous')}</button>}{dopo && <button onClick={() => apri(dopo)}>{tr('Next')}</button>}<button onClick={() => apri(caso(m, lette))}>{tr('A random one')}</button></div>
  </article>
}

type Scheda = 'stelle' | 'mosse' | 'abilita' | 'nature' | 'strumenti' | 'allenarsi' | 'uova' | 'aralia'
const SCHEDE: [Scheda, string][] = [['stelle', tr('The sky')], ['aralia', tr('Juniper’s notes')], ['allenarsi', tr('Where to train')], ['mosse', tr('Moves')], ['abilita', tr('Abilities')], ['nature', tr('Natures')], ['strumenti', tr('Tools')], ['uova', tr('Eggs')]]
export function Enciclopedia() {
  const m = useM(), id = useVista(v => v.voce), vai = useVista(v => v.vai), ultima = useRef<Categoria | null>(null), [tab, setTab] = useState<Scheda>('stelle'), [q, setQ] = useState(''), [vista, setVista] = useState(''), v = id ? voce(id) : undefined
  const apri = (x: string) => { suona.tic(); ultima.current = voce(x)!.c; vai({ voce: x }) }
  useEffect(() => { if (id || !ultima.current) return; const c = ultima.current; const t = setTimeout(() => document.getElementById('fig-' + c)?.scrollIntoView({ block: 'start' }), 30); return () => clearTimeout(t) }, [id])
  if (v && v.m <= m) return <section className="sez enciclopedia"><button className="testo indietro" onClick={() => vai({ voce: null })}>{tr('The whole sky')}</button><Pagina v={v} apri={apri} /></section>
  const va = (x: Trovato) => { setQ(''); suona.tic(); if (x.t === 'voce') apri(x.id); else if (x.t === 'pokemon') vai({ sez: 'pokedex', pkmn: +x.id }); else if (x.t === 'luogo') vai({ sez: 'luoghi', luogo: x.id }); else { setVista(x.n); setTab(x.t === 'mossa' ? 'mosse' : x.t === 'abilita' ? 'abilita' : 'strumenti') } }
  const trovati = cerca(q, m)
  return <section className="sez enciclopedia"><Titolo>{tr('Encyclopedia')}</Titolo>
    <div className="cerca-tutto"><input id="cerca-tutto" type="search" placeholder={tr('Search entries, Pokémon, places, moves, items')} value={q} onChange={e => setQ(e.target.value)} aria-label={tr('Search the whole notebook')} />
      {q.trim().length > 1 && <ul>{trovati.map(x => <li key={x.t + x.id}><button onClick={() => va(x)}>{x.t === 'pokemon' ? <Ritratto id={+x.id} /> : <i className={'segno ' + x.t} aria-hidden />}<b>{x.n}</b><span>{x.s}</span></button></li>)}{!trovati.length && <li className="nota">{tr('Nothing, among what you can already know.')}</li>}</ul>}</div>
    <div className="schede" role="tablist">{SCHEDE.map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { suona.tic(); setVista(''); setTab(k) }}>{n}</button>)}</div>
    {tab === 'stelle' ? <Stelle apri={apri} /> : tab === 'mosse' ? <Mosse da={vista} key={vista} /> : tab === 'abilita' ? <Abilita da={vista} key={vista} /> : tab === 'nature' ? <Nature /> : tab === 'strumenti' ? <Cose da={vista} key={vista} /> : tab === 'allenarsi' ? <Allenarsi /> : tab === 'aralia' ? <Appunti /> : <Uova />}
  </section>
}

/** Quello che la Professoressa ha già raccontato: chi guardava il 3DS può rileggerlo con calma. */
function Appunti() {
  const partita = useStato(s => s.partita), nome = useStato(s => s.nome), m = useM(), dette = useMemoria(x => x.dette[partita]), l = useMemo(() => appunti(dette ?? []), [dette])
  return <div className="appunti-ar"><div className="testa-appunti"><Busto u={l.length ? 'felice' : 'pensa'} /><p className="voce">{l.length ? tr('Did you miss it while you were playing? Here’s everything I’ve told you, most recent first.') : tr('I haven’t told you anything yet. Play, discover something, and I’ll drop by.')}</p></div>
    <ol>{l.map(x => { const meta = metaDi(x, m), titolo = 'loc' in x && x.loc ? luogo(x.loc).n : 'pk' in x && x.pk ? specie(x.pk).n : null; return <li key={x.k}>{titolo && <b>{titolo}</b>}<p>{conNome(x.d.t, nome)}</p>{meta && <button className="testo" onClick={() => { suona.apri(); vaiA(meta) }}>{NOMI_META[meta.t]}</button>}</li> })}</ol></div>
}

function Stelle({ apri }: { apri: (id: string) => void }) {
  const m = useM(), lette = useStato(s => s.voci), vai = useVista(v => v.vai), [su, setSu] = useState<string | null>(null), aperte = VOCI.filter(v => v.m <= m).length, viste = VOCI.filter(v => v.m <= m && lette.includes(v.id)).length
  return <><div className="volta">
    <div className="benvenuto"><p className="voce">{tr('Every entry is a star. Read it and it lights up; when they’re all lit, the figure reveals itself.')}</p><div className="scelte"><button className="primario" onClick={() => { suona.apri(); vai({ planetario: true }) }}>{tr('Enter the planetarium')}</button><button onClick={() => apri(caso(m, lette))}>{tr('A random star')}</button></div><small>{viste}{tr(' lit out of ')}{aperte}. {VOCI.length > aperte && tr('{0} more are waiting further on.', VOCI.length - aperte)}</small></div>
    {CIELO.map((q, i) => { const mie = q.stelle.filter(s => s.v.m <= m), fatte = mie.filter(s => lette.includes(s.v.id)).length
      return <section key={q.c} id={'fig-' + q.c} className={'costella' + (i % 2 ? ' dx' : '')}><Figura q={q} accesa={su} su={setSu} scegli={apri} /><div className="elenco-stelle"><header><h2>{CATEGORIE[q.c].n}</h2><p>{CATEGORIE[q.c].d}</p><small>{fatte}{tr(' of ')}{mie.length}{mie.length < q.stelle.length && tr(', {0} still unlit', q.stelle.length - mie.length)}</small></header>
        <ul>{mie.map(s => <li key={s.v.id}><button className={(lette.includes(s.v.id) ? 'letta' : '') + (su === s.v.id ? ' su' : '')} onPointerEnter={() => setSu(s.v.id)} onPointerLeave={() => setSu(null)} onFocus={() => setSu(s.v.id)} onBlur={() => setSu(null)} onClick={() => apri(s.v.id)}>{s.v.t}</button></li>)}</ul></div></section> })}
  </div></>
}

// ── il dizionario ──
const minus = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Chi, tra i Pokémon di Unima già scoperti, impara una mossa. */
const chiImpara = (x: number, m: number) => UNIMA.filter(d => visibile(d.id, m)).map(d => { const l = IMPARA[d.id]?.l.find(q => q[1] === x), t = IMPARA[d.id]?.t.includes(x); return l || t ? { d, l: l?.[0] ?? null } : null }).filter(q => !!q)
const Facce = ({ l }: { l: { id: number; nota?: string }[] }) => { const vai = useVista(v => v.vai), [tutti, setTutti] = useState(false), q = tutti ? l : l.slice(0, 18)
  return <div className="facce">{q.map(x => <button key={x.id} title={specie(x.id).n} onClick={() => { suona.tic(); vai({ sez: 'pokedex', pkmn: x.id }) }}><Ritratto id={x.id} /><b>{specie(x.id).n}</b>{x.nota && <small>{x.nota}</small>}</button>)}{l.length > q.length && <button className="testo" onClick={() => setTutti(true)}>{tr('More: ')}{l.length - q.length}</button>}</div> }
const CLASSE = ['', tr('Status@@move'), tr('Physical'), tr('Special')]
function Mosse({ da }: { da: string }) {
  const m = useM(), [q, setQ] = useState(da), [t, setT] = useState(-1), [c, setC] = useState(0), [n, setN] = useState(40), [ap, setAp] = useState<string | null>(null)
  const l = useMemo(() => Object.keys(MOSSE).filter(i => (!q || minus(MOSSE[i][0]).includes(minus(q))) && (t < 0 || MOSSE[i][1] === t) && (!c || MOSSE[i][2] === c)).sort((a, b) => (q || (t < 0 && !c) ? MOSSE[a][0].localeCompare(MOSSE[b][0]) : MOSSE[b][3] - MOSSE[a][3])), [q, t, c]), unica = l.length === 1 ? l[0] : ap
  return <><div className="filtri"><input id="cerca-mossa" type="search" placeholder={tr('Search for a move')} value={q} onChange={e => { setQ(e.target.value); setN(40) }} /><select id="tipo-mossa" aria-label={tr('Type')} value={t} onChange={e => setT(+e.target.value)}><option value={-1}>{tr('All types')}</option>{TIPI.map((x, i) => <option key={x} value={i}>{x}</option>)}</select><div className="segmenti">{[tr('All@@moves'), tr('Status@@move'), tr('Physical@@all'), tr('Special@@all')].map((x, i) => <button key={x} className={c === i ? 'si' : ''} aria-pressed={c === i} onClick={() => setC(i)}>{x}</button>)}</div></div>
    <ul className="diz">{l.slice(0, n).map(i => { const x = MOSSE[i], su = unica === i, mt = nomeMT(+i), chi = su ? chiImpara(+i, m) : []; return <li key={i}><button aria-expanded={su} onClick={() => setAp(ap === i ? null : i)}><Tipo t={x[1]} solo /><b>{x[0]}</b><span>{x[2] === 1 ? tr('Status@@all') : x[3] || tr('Varies')}</span></button>
      {su && <div className="aperto"><dl className="fatti-voce"><div><dt>{tr('Type')}</dt><dd>{TIPI[x[1]]}, {CLASSE[x[2]].toLowerCase()}</dd></div>{x[2] !== 1 && <div><dt>{tr('Power')}</dt><dd>{x[3] || tr('Depends on the situation')}</dd></div>}<div><dt>{tr('Accuracy')}</dt><dd>{x[4] ? tr('{0} out of 100', x[4]) : tr('Never misses, or doesn’t need to')}</dd></div><div><dt>{tr('PP')}</dt><dd>{x[5]}</dd></div>{mt && <div><dt>{tr('Machine')}</dt><dd>{mt}</dd></div>}</dl>{chi.length ? <><h3>{tr('Who learns it, among those you know')}</h3><Facce l={chi.map(y => ({ id: y.d.id, nota: y.l ? (y.l === 1 ? tr('from the start') : tr('Lv. ') + y.l) : mt ?? undefined }))} /></> : <p className="nota">{tr('Nobody, among the Unova Pokémon you can already meet.')}</p>}</div>}</li> })}</ul>
    {l.length > n && <button onClick={() => setN(n + 60)}>{tr('Show more: ')}{Math.min(60, l.length - n)}</button>}{!l.length && <p className="nota">{tr('No moves with these filters.')}</p>}</>
}
function Abilita({ da }: { da: string }) {
  const m = useM(), [q, setQ] = useState(da), l = Object.keys(ABILITA_TESTI).filter(a => !q || minus(a).includes(minus(q)) || (q.length > 3 && minus(ABILITA_TESTI[a]).includes(minus(q)))), [ap, setAp] = useState<string | null>(null), unica = l.length === 1 ? l[0] : ap
  return <><input id="cerca-abilita" type="search" placeholder={tr('Search for an Ability, or an effect')} value={q} onChange={e => setQ(e.target.value)} aria-label={tr('Search for an Ability')} />
    <ul className="diz testi">{l.map(a => { const su = unica === a, chi = su ? DEX.filter(d => visibile(d.id, m) && (d.a.includes(a) || d.h === a)) : []; return <li key={a}><button aria-expanded={su} onClick={() => setAp(ap === a ? null : a)}><b>{a}</b><span>{ABILITA_TESTI[a]}</span></button>{su && <div className="aperto">{chi.length ? <Facce l={chi.map(d => ({ id: d.id, nota: d.a.includes(a) ? undefined : tr('hidden') }))} /> : <p className="nota">{tr('None of the Pokémon you can already meet.')}</p>}</div>}</li> })}</ul>{!l.length && <p className="nota">{tr('No Ability with this name.')}</p>}</>
}
/** Venticinque nature in una griglia: riga ciò che sale, colonna ciò che scende. */
function Nature() {
  const sq = useCartuccia(c => c.c?.squadra) ?? [], [k, setK] = useState<number | null>(null), A = [1, 2, 3, 4, 5], miei = (i: number) => sq.filter(c => !c.uovo && c.natura === i), n = k === null ? null : NATURE[k]
  return <><p>{tr('Row: the stat that rises. Column: the one that drops. On the diagonal nothing changes.')}</p><div className="scorri"><table className="nature"><thead><tr><th scope="col"><span className="sr">{tr('Salt')}</span></th>{A.map(s => <th key={s} scope="col">{tr('Minus ')}{STAT[s]}</th>)}</tr></thead><tbody>{A.map(su => <tr key={su}><th scope="row">{tr('Plus ')}{STAT[su]}</th>{A.map(giu => { const idx = NATURE.map((x, i) => ({ x, i })).filter(({ x }) => (su === giu ? x[1] === su && x[2] === su : x[1] === su && x[2] === giu)); return <td key={giu} className={su === giu ? 'neutra' : ''}>{idx.map(({ x, i }) => <button key={i} aria-pressed={k === i} className={k === i ? 'si' : ''} onClick={() => { suona.tic(); setK(k === i ? null : i) }}>{x[0]}{miei(i).length > 0 && <em aria-label={tr('{0} in your party', miei(i).length)}>{miei(i).length}</em>}</button>)}</td> })}</tr>)}</tbody></table></div>
    {n && <div className="consiglio-natura"><h2>{n[0]}</h2><p>{n[1] === n[2] ? tr('It shifts nothing: every stat grows by the book.') : tr('{0} grows by ten percent, {1} drops by ten percent.', STAT[n[1]], STAT[n[2]])}</p>{miei(k!).length > 0 && <Facce l={miei(k!).map(c => ({ id: c.id, nota: c.nome }))} />}</div>}
    {sq.length > 0 && <p className="nota">{tr('The numbers in the grid count the partners in your party in the game.')}</p>}</>
}
function Cose({ da }: { da: string }) {
  const borsa = useStato(s => s.borsa), [q, setQ] = useState(da), [mie, setMie] = useState(false), testi = useMemo(() => Object.keys(OGGETTI).filter(i => !/^M[TN]\d/.test(OGGETTI[i])), [])
  const l = testi.filter(i => (!q ? !!STRUMENTI_TESTI[OGGETTI[i]] || mie : minus(OGGETTI[i]).includes(minus(q))) && (!mie || quanti(borsa, +i))).sort((a, b) => +!STRUMENTI_TESTI[OGGETTI[a]] - +!STRUMENTI_TESTI[OGGETTI[b]] || OGGETTI[a].localeCompare(OGGETTI[b]))
  return <><input id="cerca-strumento" type="search" placeholder={tr('Search for an item')} value={q} onChange={e => setQ(e.target.value)} aria-label={tr('Search for an item')} />{borsa.length > 0 && <div className="segmenti"><button className={mie ? '' : 'si'} aria-pressed={!mie} onClick={() => setMie(false)}>{tr('All')}</button><button className={mie ? 'si' : ''} aria-pressed={mie} onClick={() => setMie(true)}>{tr('In your bag')}</button></div>}
    <ul className="diz testi fermi">{l.slice(0, 90).map(i => { const n = quanti(borsa, +i); return <li key={i} className="con-figura"><Oggetto id={+i} /><div><b>{OGGETTI[i]}{n > 0 && <em>{tr('You have ')}{n}</em>}</b><span>{aCheServe(+i)}</span></div></li> })}</ul>{!l.length && <p className="nota">{tr('No item with this name.')}</p>}</>
}
function Allenarsi() {
  const m = useM(), { stagione } = useTempo(), vai = useVista(v => v.vai), [s, setS] = useState(5), l = doveAllenarsi(s, m, stagione), max = Math.max(0.01, ...l.map(x => x.media))
  return <><p>{tr('Every opponent you beat gives points in a stat. Choose what you want to raise: these are the places that pay best, among those already open and in this season.')}</p><div className="segmenti">{STAT.map((n, i) => <button key={n} className={s === i ? 'si' : ''} aria-pressed={s === i} onClick={() => { suona.tic(); setS(i) }}>{n}</button>)}</div>
    <ol className="allenarsi">{l.map(x => <li key={x.loc}><button onClick={() => { suona.tic(); vai({ sez: 'luoghi', luogo: x.loc }) }}><b>{luogo(x.loc).n}</b><span>{METODI[x.met]}{x.zona && ', ' + x.zona.toLowerCase()}{tr('. Lv. ')}{x.a}–{x.b}</span><em>{num(x.media, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}<small>{tr(' points per battle')}</small></em><span className="barra"><i style={{ width: (x.media / max) * 100 + '%' }} /></span></button><Facce l={x.chi.slice(0, 5).map(c => ({ id: c.id, nota: `+${c.y}, ${Math.round(c.p)}%` }))} />{x.pura < 0.6 && <p className="nota">{tr('Many others here give different points: choose who to battle.')}</p>}</li>)}</ol>{!l.length && <p className="nota">{tr('No open area gives points in ')}{STAT[s]}{tr(', for now.')}</p>}</>
}
function Uova() {
  const m = useM(), [g, setG] = useState(5), l = DEX.filter(d => d.gu.includes(g) && visibile(d.id, m))
  return <><p>{tr('Two Pokémon make an egg if they share a group and are of opposite genders. The baby belongs to the mother’s species.')}</p><div className="segmenti">{GRUPPI.map((n, i) => i > 0 && i !== 13 && <button key={n} className={g === i ? 'si' : ''} aria-pressed={g === i} onClick={() => { suona.tic(); setG(i) }}>{n}</button>)}</div>
    <h2>{GRUPPI[g]}</h2>{g === 15 && <p>{tr('Legendaries and babies: nothing is born from them.')}</p>}{l.length ? <Facce key={g} l={l.map(d => ({ id: d.id, nota: d.gu.filter(x => x !== g).map(x => GRUPPI[x]).join() || undefined }))} /> : <p className="nota">{tr('Nobody, among those you can already meet.')}</p>}</>
}
