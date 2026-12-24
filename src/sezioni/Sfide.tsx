import { SFIDE, squadraDi } from '../data/sfide'
import { useM, useStato, useVista } from '../lib/stato'
import { MOSSE, specie } from '../lib/dati'
import { efficacia } from '../lib/lotta'
import { TIPI } from '../lib/dati'
import { luogo } from '../data/luoghi'
import { Emblema, MiaImmagine, Ritratto, Tipo, Titolo } from '../ui/base'
import { Tabellone } from './Squadra'
import { DallaBorsa } from './Borsa'
import { ChiPortare } from './Compagni'
import { suona } from '../lib/suoni'
import { arriva, sfidaAttiva } from './Viaggio'

export function Sfide() {
  const id = useVista(v => v.sfida), m = useM(), vai = useVista(v => v.vai), starter = useStato(s => s.starter)
  const mie = SFIDE.filter(x => x.m <= m && (!x.starter || x.starter === starter)), s = mie.find(x => x.id === id)
  if (s) return <Scheda id={s.id} />
  const ora = sfidaAttiva(m, starter), fatte = mie.filter(x => !ora.includes(x)).reverse(), rest = SFIDE.filter(x => x.m > m && (!x.starter || x.starter === starter)).length
  const Riga = ({ x }: { x: (typeof SFIDE)[number] }) => <li><button className="sfida" onClick={() => vai({ sfida: x.id })}><Emblema k={x.id.startsWith('n-') ? 'n' : x.id} nome={x.nome} tipo={x.tipo} /><span><b>{x.nome}</b><small>{x.ruolo}</small></span><span className="fila">{squadraDi(x.id).map(([p], i) => <Ritratto key={i} id={p} />)}</span></button></li>
  return <section className="sez"><Titolo>Sfide</Titolo>{ora.length > 0 ? <><h2>La prossima</h2><ul className="sfide">{ora.map(x => <Riga key={x.id} x={x} />)}</ul></> : <p>Nessuna grande sfida qui vicino. Vai avanti nel viaggio e la prossima si scoprirà.</p>}
    {fatte.length > 0 && <><h2>Già superate</h2><ul className="sfide">{fatte.map(x => <Riga key={x.id} x={x} />)}</ul></>}{rest > 0 && <p className="nota">{rest} sfide sono ancora coperte.</p>}</section>
}
function Scheda({ id }: { id: string }) {
  const s = SFIDE.find(x => x.id === id)!, st = useStato(), vai = useVista(v => v.vai), sq = squadraDi(s.id), mossa = st.starter === 'erba' ? s.seerba : st.starter === 'fuoco' ? s.sefuoco : s.seacqua
  const forti = TIPI.map((_, t) => ({ t, v: sq.reduce((a, [p]) => a + (efficacia(t, specie(p).t) > 1 ? 1 : 0) - (efficacia(t, specie(p).t) < 1 ? 0.5 : 0), 0) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 4), k = s.id.startsWith('n-') ? 'n' : s.id
  return <section className="sez larga"><button className="testo indietro" onClick={() => vai({ sfida: null })}>Tutte le sfide</button>
    <header className="avversario"><Emblema k={k} nome={s.nome} tipo={s.tipo} grande /><div><h1>{s.nome}</h1><p>{s.ruolo}</p><MiaImmagine k={'s-' + k} testo="Metti il suo ritratto" /></div></header>
    {st.squadra.length > 0 && <div className="scelte"><button className="primario" onClick={() => { suona.apri(); vai({ vivo: { modo: 'lotta', sfida: s.id } }) }}>Prova la lotta</button></div>}
    <h2>Come si vince</h2><ul className="piano">{s.piano.map(p => <li key={p}>{p}</li>)}{mossa && <li>{mossa}</li>}</ul>
    <div className="due"><div><h2>Tipi da portare</h2><div className="tipi">{forti.map(x => <Tipo key={x.t} t={x.t} />)}</div></div>{s.premio && <div><h2>Premio</h2><p>{s.premio}</p></div>}</div>
    {s.sala && <><h2>La palestra</h2><p>{s.sala}</p></>}
    <h2>La sua squadra</h2><ul className="rosa">{sq.map(([p, l, mv], i) => { const d = specie(p); return <li key={i}><button onClick={() => vai({ sez: 'pokedex', pkmn: p })}><Ritratto id={p} modo="vivo" /><b>{d.n}</b><small>Lv. {l}</small><span className="tipi">{d.t.map(t => <Tipo key={t} t={t} solo />)}</span></button><ul>{mv.length ? mv.map(x => <li key={x}><Tipo t={MOSSE[x][1]} solo />{MOSSE[x][0]}</li>) : <li className="nota">Mosse non annotate</li>}</ul></li> })}</ul>
    <ChiPortare nemici={sq} contro={s.nome} /><DallaBorsa nemici={sq} contro={s.nome} />
    <h2>La tua squadra contro la sua</h2>{st.squadra.length ? <Tabellone nemici={sq} mia={st.squadra} /> : <p>Costruisci la tua squadra e qui vedrai, incontro per incontro, chi mandare in campo. <button className="testo" onClick={() => vai({ sez: 'squadra' })}>Vai alla squadra</button></p>}
    <div className="scelte"><button onClick={() => vai({ sez: 'luoghi', luogo: s.luogo })}>{luogo(s.luogo).n}</button>{s.fine > st.m && s.fine === st.m + 1 && <button className="primario" onClick={() => { vai({ sfida: null }); arriva(s.fine) }}>Ho vinto</button>}</div></section>
}
