import { useEffect, useMemo, useRef, useState } from 'react'
import { DEX, IMPARA, MOSSE, TIPI, daQuando, nomeMT, specie, visibile } from '../lib/dati'
import { colpi, consiglia, efficacia, migliore, mosseConsigliate } from '../lib/lotta'
import { useM, useStato, useVista, type Membro } from '../lib/stato'
import { FERMATE } from '../data/fermate'
import { CONSIGLI } from '../data/squadre'
import { SFIDE, squadraDi } from '../data/sfide'
import { Ritratto, Tipo, Titolo } from '../ui/base'
import { sfidaAttiva } from './Viaggio'
import { DallaBorsa } from './Borsa'
import { suona } from '../lib/suoni'

/** Tabellone: per ogni coppia, chi va giù prima. */
export function Tabellone({ nemici, mia }: { nemici: [number, number, number[]][]; mia: Membro[] }) {
  if (!mia.length) return null
  return <><div className="scorri"><table className="tabellone"><thead><tr><th></th>{nemici.map(([p, l], i) => <th key={i}><Ritratto id={p} /><span>{specie(p).n}</span><small>Lv. {l}</small></th>)}</tr></thead>
    <tbody>{mia.map((x, i) => <tr key={i}><th><Ritratto id={x.id} /><span>{specie(x.id).n}</span></th>{nemici.map(([p, l, mv], j) => { const n = { id: p, liv: l, mosse: mv, iv: 25 }, a = migliore(x, n), b = migliore(n, x), ca = colpi(a.d), cb = colpi(b.d), veloce = specie(x.id).s[5] * x.liv >= specie(p).s[5] * l, ok = ca < cb || (ca === cb && veloce); return <td key={j} className={ca === Infinity ? 'no' : ok ? 'si' : cb < ca - 1 ? 'no' : 'pari'}><b>{ca === Infinity ? 'Nessun danno' : ca === 1 ? '1 colpo' : (ca > 8 ? '8+' : ca) + ' colpi'}</b><small>{a.mossa ? MOSSE[a.mossa][0] : ''}</small><small>{cb === Infinity ? 'Non ti fa nulla' : 'Resisti a ' + (cb > 8 ? '8+' : cb - 1)}</small></td> })}</tr>)}</tbody></table></div>
    <p className="nota">Stima media con statistiche tipiche, senza strumenti né cambi di statistica. In azzurro chi vince lo scontro diretto, in rosso chi lo perde.</p></>
}
export function Squadra() {
  const m = useM(), s = useStato(), vai = useVista(v => v.vai), [cerca, setCerca] = useState(false), [ap, setAp] = useState<number | null>(null)
  const sf = sfidaAttiva(m, s.starter)[0] ?? SFIDE.filter(x => x.m <= m && (!x.starter || x.starter === s.starter)).at(-1), liv = FERMATE[s.m].liv
  const nem = useMemo(() => (sf ? squadraDi(sf.id).map(([id, l, mosse]) => ({ id, liv: l, mosse })) : []), [sf])
  const idee = useMemo(() => (nem.length ? consiglia(m, liv, nem, s.squadra.map(x => x.id)) : []), [m, liv, nem, s.squadra])
  const cambia = (i: number, p: Partial<Membro>) => s.set({ squadra: s.squadra.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const agg = (id: number) => { suona.apri(); s.set({ squadra: [...s.squadra, { id, liv, mosse: mosseConsigliate(id, liv) }] }) }
  const off = TIPI.map((_, t) => Math.max(0, ...s.squadra.flatMap(x => x.mosse.filter(q => MOSSE[q]?.[2] !== 1).map(q => efficacia(MOSSE[q][1], [t]))))), deb = TIPI.map((_, t) => s.squadra.filter(x => efficacia(t, specie(x.id).t) > 1).length - s.squadra.filter(x => efficacia(t, specie(x.id).t) < 1).length)
  const scop = off.map((v, t) => ({ v, t })).filter(x => x.v < 2), rischi = deb.map((v, t) => ({ v, t })).filter(x => x.v >= 2)
  if (cerca) return <Scegli chiudi={() => setCerca(false)} scegli={id => { agg(id); setCerca(false) }} />
  return <section className="sez larga"><Titolo>Squadra</Titolo>
    <div className="posti">{Array.from({ length: 6 }, (_, i) => { const x = s.squadra[i]; if (!x) return <button key={i} className="posto vuoto" disabled={i > s.squadra.length} onClick={() => setCerca(true)}>{i === s.squadra.length ? 'Aggiungi' : ''}</button>; const d = specie(x.id); return <button key={i} className={'posto' + (ap === i ? ' si' : '')} aria-expanded={ap === i} onClick={() => setAp(ap === i ? null : i)}><Ritratto id={x.id} modo="vivo" /><b>{d.n}</b><span className="tipi">{d.t.map(t => <Tipo key={t} t={t} solo />)}</span><small>Lv. {x.liv}</small></button> })}</div>
    {s.squadra.length > 0 && <div className="scelte"><button className="primario" onClick={() => { suona.apri(); vai({ vivo: { modo: 'gruppo', loc: FERMATE[s.m].luogo } }) }}>Foto di gruppo</button>{sf && <button onClick={() => { suona.apri(); vai({ vivo: { modo: 'lotta', sfida: sf.id } }) }}>Prova contro {sf.nome}</button>}</div>}
    {ap !== null && s.squadra[ap] && <Modifica x={s.squadra[ap]} cambia={p => cambia(ap, p)} apri={() => vai({ sez: 'pokedex', pkmn: s.squadra[ap].id })} togli={() => { s.set({ squadra: s.squadra.filter((_, k) => k !== ap) }); setAp(null) }} />}
    {s.squadra.length > 0 && <div className="due"><div><h2>Cosa non copri</h2>{scop.length ? <><p>Nessuna tua mossa colpisce forte questi tipi.</p><div className="tipi">{scop.map(x => <Tipo key={x.t} t={x.t} />)}</div></> : <p>Hai un colpo superefficace per ogni tipo. Ottimo lavoro.</p>}</div>
      <div><h2>Cosa ti fa male</h2>{rischi.length ? <><p>Troppi compagni temono gli stessi attacchi.</p><div className="tipi">{rischi.map(x => <Tipo key={x.t} t={x.t} />)}</div></> : <p>Nessuna debolezza condivisa: la squadra è equilibrata.</p>}</div></div>}
    {sf && s.squadra.length > 0 && <><h2>Contro {sf.nome}, {sf.ruolo.charAt(0).toLowerCase() + sf.ruolo.slice(1)}</h2><Tabellone nemici={squadraDi(sf.id)} mia={s.squadra} /><DallaBorsa nemici={squadraDi(sf.id)} contro={sf.nome} /></>}
    {sf && idee.length > 0 && s.squadra.length < 6 && <><h2>Chi ti aiuterebbe contro {sf.nome}</h2><p>Solo Pokémon che puoi già avere, al livello di questa fermata.</p><ul className="idee">{idee.map(x => { const d = specie(x.id); return <li key={x.id}><button className="nome" onClick={() => vai({ sez: 'pokedex', pkmn: x.id })}><Ritratto id={x.id} /><b>{d.n}</b><span className="tipi">{d.t.map(t => <Tipo key={t} t={t} solo />)}</span></button><span>Ne batte {x.vinte} su {nem.length}</span><button onClick={() => agg(x.id)}>Aggiungi</button></li> })}</ul></>}
    <h2>Squadre già pensate per te</h2><p>Partono dal tuo iniziale e si completano solo con catture di Pokémon Bianco.</p>
    {CONSIGLI[s.starter].map(c => <div className="consiglio" key={c.nome}><h3>{c.nome}</h3><p>{c.idea}</p><ol>{c.membri.map(([id, q, dove, perche]) => { const v = q <= m, base = (() => { let b = specie(id); while (b.f && !visibile(b.id, m)) b = specie(b.f); return b })(); return <li key={id} className={v ? '' : 'chiuso'}><Ritratto id={v ? base.id : id} coperto={!v} /><div><b>{v ? base.n : 'Arriva più avanti'}</b>{v && <><span>{dove}</span><p>{perche}</p></>}</div></li> })}</ol></div>)}
  </section>
}
function Modifica({ x, cambia, togli, apri }: { x: Membro; cambia: (p: Partial<Membro>) => void; togli: () => void; apri: () => void }) {
  const L = IMPARA[x.id], liv = L.l.filter(q => q[0] <= x.liv), ids = [...new Set([...liv.map(q => q[1]), ...L.t])]
  const qui = useRef<HTMLDivElement>(null); useEffect(() => { qui.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [x.id])
  return <div className="modifica" ref={qui}><div className="livello"><label htmlFor="liv">Livello {x.liv}</label><input id="liv" type="range" min={1} max={100} value={x.liv} onChange={e => cambia({ liv: +e.target.value })} /></div>
    <div className="quattro">{[0, 1, 2, 3].map(i => <select key={i} id={'mossa' + i} aria-label={'Mossa ' + (i + 1)} value={x.mosse[i] ?? ''} onChange={e => { const n = [...x.mosse]; if (e.target.value) n[i] = +e.target.value; else n.splice(i, 1); cambia({ mosse: [...new Set(n.filter(Boolean))] }) }}><option value="">Nessuna mossa</option>{ids.map(q => <option key={q} value={q}>{MOSSE[q][0]} · {TIPI[MOSSE[q][1]]}{MOSSE[q][3] ? ' ' + MOSSE[q][3] : ''}{liv.some(z => z[1] === q) ? '' : ' (' + nomeMT(q) + ')'}</option>)}</select>)}</div>
    <div className="scelte strette"><button onClick={() => cambia({ mosse: mosseConsigliate(x.id, x.liv) })}>Mosse consigliate</button><button onClick={apri}>Apri la scheda</button><button className="testo" onClick={togli}>Togli dalla squadra</button></div></div>
}
function Scegli({ chiudi, scegli }: { chiudi: () => void; scegli: (id: number) => void }) {
  const m = useM(), presi = useStato(s => s.presi), sq = useStato(s => s.squadra), [q, setQ] = useState('')
  const l = DEX.filter(d => (daQuando(d.id) <= m || presi[d.id]) && !sq.some(x => x.id === d.id) && d.n.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (presi[b.id] ?? 0) - (presi[a.id] ?? 0) || (a.u ?? 999) - (b.u ?? 999))
  return <section className="sez larga"><button className="testo indietro" onClick={chiudi}>Torna alla squadra</button><Titolo>Chi viene con te?</Titolo><input id="cerca-sq" type="search" autoFocus placeholder="Cerca per nome" value={q} onChange={e => setQ(e.target.value)} /><p className="nota">Prima quelli che hai segnato come presi, poi tutti quelli già alla portata.</p>
    <ul className="griglia">{l.slice(0, 160).map(d => <li key={d.id}><button className={presi[d.id] ? 'preso' : ''} onClick={() => scegli(d.id)}><Ritratto id={d.id} /><b>{d.n}</b></button></li>)}</ul></section>
}
