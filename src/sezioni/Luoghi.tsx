import { useState } from 'react'
import { LUOGHI, luogo, type Nota } from '../data/luoghi'
import { VOCI } from '../data/enciclopedia'
import { useM, useStato, useTempo, useVista } from '../lib/stato'
import { METODI, UNICI, ZONE_INCONTRO, specie, visibile } from '../lib/dati'
import { STAGIONI } from '../lib/tempo'
import { suona } from '../lib/suoni'
import { Barra, Ritratto, Titolo } from '../ui/base'

const NOTE: Record<Nota, string> = { oggetto: 'Oggetto', persona: 'Persona', evento: 'Evento', segreto: 'Segreto', consiglio: 'Consiglio', leggenda: 'Leggendario' }
export function Luoghi() {
  const m = useM(), id = useVista(v => v.luogo), vai = useVista(v => v.vai), [q, setQ] = useState('')
  if (id) return <Scheda id={id} />
  const aperti = LUOGHI.filter(l => l.m <= m && l.n.toLowerCase().includes(q.toLowerCase()))
  const gruppi = [['Città', ['citta']], ['Percorsi', ['percorso']], ['Grotte, boschi e rovine', ['grotta', 'bosco', 'rovina']], ['Edifici, ponti e acque', ['edificio', 'ponte', 'acqua']]] as const
  return <section className="sez"><Titolo>Luoghi</Titolo><p>Tocca una targa sul plastico oppure scegli qui.</p><input id="cerca-luogo" type="search" placeholder="Cerca un luogo" value={q} onChange={e => setQ(e.target.value)} />
    {gruppi.map(([t, k]) => { const l = aperti.filter(x => (k as readonly string[]).includes(x.k)); return l.length > 0 && <div key={t}><h2>{t}</h2><ul className="elenco">{l.map(x => <li key={x.id}><button onClick={() => vai({ luogo: x.id })}><b>{x.n}</b><span>{x.d}</span></button></li>)}</ul></div> })}
    {!aperti.length && <p className="nota">Nessun luogo aperto con questo nome. Se esiste, è ancora sotto le nuvole.</p>}
    {m < 28 && <p className="nota">{LUOGHI.filter(l => l.m > m).length} luoghi sono ancora sotto le nuvole.</p>}</section>
}
function Scheda({ id }: { id: string }) {
  const l = luogo(id), m = useM(), vai = useVista(v => v.vai), { stagione } = useTempo(), fatti = useStato(s => s.fatti), scambia = useStato(s => s.scambia), presi = useStato(s => s.presi), squadra = useStato(s => s.squadra.length), [st, setSt] = useState(stagione)
  if (l.m > m) return <section className="sez"><Titolo>Sotto le nuvole</Titolo><p>Questo posto si scopre più avanti, arrivandoci.</p><button onClick={() => vai({ luogo: null })}>Tutti i luoghi</button></section>
  const zone = ZONE_INCONTRO.filter(z => z.loc === id && z.m <= m), dopo = ZONE_INCONTRO.filter(z => z.loc === id && z.m > m).length, cambia = zone.some(z => z.righe.some(r => new Set(r.r).size > 1)), note = l.p.filter(p => p[0] <= m), coperte = l.p.length - note.length
  const unici = UNICI.filter(u => u[1] === id && u[2] <= m)
  return <section className="sez"><button className="testo indietro" onClick={() => vai({ luogo: null })}>Tutti i luoghi</button><Titolo>{l.n}</Titolo><p className="voce">{l.d}</p>
    <div className="scelte">{zone.length > 0 && <button className="primario" onClick={() => { suona.apri(); vai({ vivo: { modo: 'incontro', loc: id } }) }}>{l.k === 'acqua' || l.k === 'ponte' ? 'Scendi in acqua' : l.k === 'grotta' ? 'Entra nella grotta' : 'Scendi nell’erba alta'}</button>}{squadra > 0 && <button onClick={() => { suona.apri(); vai({ vivo: { modo: 'gruppo', loc: id } }) }}>Foto di gruppo qui</button>}</div>
    {note.length > 0 && <ul className="note">{note.map(([, k, t]) => { const c = id + ':' + l.p.findIndex(p => p[2] === t), spunta = k === 'oggetto' || k === 'leggenda'; return <li key={c} className={k + (fatti[c] ? ' fatto' : '')}><b>{NOTE[k]}</b><span>{t}</span>{spunta && <label className="spunta"><input id={'n-' + c} type="checkbox" checked={!!fatti[c]} onChange={() => scambia('fatti', c)} /><span className="sr">Fatto</span></label>}</li> })}</ul>}
    {coperte > 0 && <p className="nota">{coperte === 1 ? 'Un’altra cosa ti aspetta' : `Altre ${coperte} cose ti aspettano`} qui, più avanti nella storia.</p>}
    {VOCI.some(v => v.l === l.id && v.m <= m) && <><h2>Nell’enciclopedia</h2><div className="vicine">{VOCI.filter(v => v.l === l.id && v.m <= m).map(v => <button key={v.id} onClick={() => { suona.tic(); vai({ sez: 'enciclopedia', voce: v.id }) }}><b>{v.t}</b><span>{v.s}</span></button>)}</div></>}
    {unici.length > 0 && <><h2>Doni e incontri unici</h2><ul className="incontri">{unici.map(u => <li key={u[0] + u[4]}><button onClick={() => vai({ sez: 'pokedex', pkmn: u[0] })}><Ritratto id={u[0]} /><b>{specie(u[0]).n}</b><span>Lv. {u[3]}. {u[4]}</span></button></li>)}</ul></>}
    {zone.length > 0 && <><Titolo dx={cambia ? <div className="segmenti">{STAGIONI.map((s, i) => <button key={s} className={st === i ? 'si' : ''} aria-pressed={st === i} onClick={() => setSt(i)}>{s}</button>)}</div> : undefined}><span className="come-h2">Pokémon selvatici</span></Titolo>
      {zone.map((z, i) => { const r = z.righe.filter(x => x.r[st] > 0).sort((a, b) => b.r[st] - a.r[st]); return r.length > 0 && <div key={i} className="zona"><h3>{METODI[z.met]}{z.zona && <span>, {z.zona.toLowerCase()}</span>}</h3><ul className="incontri">{r.map(x => <li key={x.p} className={presi[x.p] ? 'preso' : ''}><button onClick={() => vai({ sez: 'pokedex', pkmn: x.p })}><Ritratto id={x.p} coperto={!visibile(x.p, m)} /><b>{specie(x.p).n}</b><span>Lv. {x.a === x.b ? x.a : `${x.a}–${x.b}`}</span><Barra v={x.r[st]} max={100} /><em>{x.r[st]}%</em></button></li>)}</ul></div> })}</>}
    {dopo > 0 && <p className="nota">Qui ci sono altri incontri, che si aprono più avanti.</p>}</section>
}
