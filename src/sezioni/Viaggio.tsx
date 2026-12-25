import { useState } from 'react'
import { FERMATE, ULTIMA } from '../data/fermate'
import { FOGLI, LEGGENDE } from '../data/leggende'
import { VOCI } from '../data/enciclopedia'
import { SFIDE } from '../data/sfide'
import { avanza, scatta, useSalva } from '../lib/salvataggi'
import { quando, salvaOra } from './Salvataggi'
import { LUOGHI, luogo } from '../data/luoghi'
import { useStato, useTempo, useVista } from '../lib/stato'
import { IN_LOTTA, NOMI_METEO, NOMI_MOMENTO, STAGIONI } from '../lib/tempo'
import { Finestra } from '../ui/Cielo'
import { suona } from '../lib/suoni'
import { ilMondo } from '../ui/Scena'
import { Intervista } from '../ui/Inizio'
import { ComeCiArrivi } from './Borsa'
import { Ritratto, Timbro, TIPO_MEDAGLIA } from '../ui/base'

export const sfidaAttiva = (m: number, starter: string) => SFIDE.filter(s => s.m <= m && s.fine > m && (!s.starter || s.starter === starter))
/** `festa`: si apre la scena della fermata. Senza, basta un avviso. */
export function arriva(m: number, festa = true) {
  if (m <= useStato.getState().m || m > ULTIMA) return
  avanza(m) // con salvataggio automatico
  if (!festa) { useVista.getState().vai({ avviso: { testo: `Nuova fermata: ${FERMATE[m].nome}.`, azione: { nome: 'Guarda', fai: () => useVista.getState().vai({ cinema: { tipo: 'fermata', m } }) } } }); return }
  suona.fermata(); useVista.getState().vai({ cinema: { tipo: 'fermata', m }, luogo: null })
  ilMondo()?.vai(FERMATE[m].luogo, { dist: 40, dur: 3.6, pol: 1 }); if ([21, 24, 27, 29].includes(m)) setTimeout(() => ilMondo()?.tuono(FERMATE[m].luogo), 2600)
}
export function Viaggio() {
  const s = useStato(), { stagione, momento, meteo, ora } = useTempo(), vai = useVista(v => v.vai), dal3ds = useVista(v => v.dal3ds), [cambia, setCambia] = useState(false), fisso = s.momento !== null || s.stagione !== null || s.meteo !== null, m = s.m, f = FERMATE[m], p = FERMATE[m + 1], ultimo = useSalva(x => x.lista[0])
  const sf = sfidaAttiva(m, s.starter), stelle = VOCI.filter(v => v.m <= m && !s.voci.includes(v.id)).sort((x, y) => y.m - x.m), nuove = LEGGENDE.filter(l => l.m <= m && !l.nascosta && !s.letti.includes(l.id)), fogli = FOGLI.filter(x => luogo(x.l).m <= m && !s.trovati.includes(x.id)).length
  const oggi: string[] = []
  if (ora.getDay() === 5 && m >= 27) oggi.push('È venerdì: nei sotterranei del Cantiere dei Sogni c’è una Musharna speciale.')
  if (ora.getDay() === 5 && m >= 22) oggi.push('Venerdì sera i motociclisti si ritrovano sul Ponte Propulsione.')
  if ((ora.getDay() === 0 || ora.getDay() === 6) && m >= 12) oggi.push('Fine settimana: a Roteolia si scambiano strumenti.')
  if (stagione === 3 && m >= 18) oggi.push('Inverno: la neve apre strade nuove a Mistralopoli, sul Monte Vite e alla Torre Dragospira.')
  if (IN_LOTTA[meteo]) oggi.push(IN_LOTTA[meteo]!)
  if (stagione === 1 && m >= 27) oggi.push('Estate: a Spiraria ci sono i villeggianti, tutti da sfidare.')
  if (cambia) return <section className="sez"><Intervista fine={x => { setCambia(false); if (x === m) return; scatta('prima', 'Prima di correggere la fermata'); s.set({ m: x, vinte: SFIDE.filter(y => y.fine <= x).map(y => y.id) }); scatta('tappa'); ilMondo()?.vai(FERMATE[x].luogo) }} /><button className="testo" onClick={() => setCambia(false)}>Lascia tutto com’è</button></section>
  return (
    <section className="sez">
      <header className="testata"><h1>{f.nome}</h1><p className="voce">{f.eco}</p></header>
      <div className="orologio"><button className="apri-cielo" aria-label="Cambia ora, stagione e tempo" onClick={() => vai({ cielo: true })}><Finestra stagione={stagione} momento={momento} meteo={meteo} /></button><div><b>{STAGIONI[stagione]}</b><span>{NOMI_MOMENTO[momento]}, {NOMI_METEO[meteo].toLowerCase()}{fisso ? '' : ', ' + ora.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + (dal3ds ? ' sul 3DS' : '')}</span>{oggi.map(o => <p key={o}>{o}</p>)}</div></div>
      <h2>Adesso</h2>
      <p className="grande-testo">{f.fare}</p>
      {sf.map(x => <button key={x.id} className="riga-azione" onClick={() => vai({ sez: 'sfide', sfida: x.id })}><b>{x.nome}</b><span>{x.ruolo}</span><em>Prepara la sfida</em></button>)}
      <ComeCiArrivi />
      {p && <button className="primario grande largo" onClick={() => arriva(m + 1)}>{p.medaglia ? 'Ho vinto la ' + p.nome.toLowerCase() : p.nome.startsWith('La ') || p.nome === 'Campione' || p.nome === 'Superquattro' || p.nome === 'Titoli di coda' ? 'Fatto, vado avanti' : 'Fermata raggiunta: ' + p.nome}</button>}
      <h2>La tua linea</h2>
      <ol className="linea">
        {FERMATE.slice(0, m + 1).map((x, i) => ({ x, i })).slice(-4).map(({ x, i }) => <li key={i} className={i === m ? 'qui' : ''}><button onClick={() => ilMondo()?.vai(x.luogo)}><b>{x.nome}</b>{i === m && <span>Sei qui</span>}</button></li>)}
        {p && <li className="dopo"><div><b>{p.nome}</b><span>Prossima fermata, squadra intorno al livello {p.liv}</span></div></li>}
        {m + 2 <= ULTIMA && <li className="nebbia"><div><b>{ULTIMA - m - 1} fermate nella nebbia</b><span>Si scoprono quando ci arrivi</span></div></li>}
      </ol>
      <button className="testo" onClick={() => setCambia(true)}>Non sono qui, correggi la fermata</button>
      <h2>Medaglie</h2>
      <div className="timbri">{FERMATE.filter(x => x.medaglia).map(x => <Timbro key={x.medaglia} nome={x.medaglia!} tipo={TIPO_MEDAGLIA[x.medaglia!]} preso={FERMATE.indexOf(x) <= m} />)}</div>
      {s.squadra.length > 0 && <><h2>Con te</h2><div className="compagni">{s.squadra.map((x, i) => <button key={i} onClick={() => vai({ sez: 'pokedex', pkmn: x.id })} aria-label="Apri scheda"><Ritratto id={x.id} modo="vivo" /><span>Lv. {x.liv}</span></button>)}</div></>}
      {(nuove.length > 0 || fogli > 0 || stelle.length > 0) && <><h2>Da scoprire</h2><ul className="puntini">{stelle.slice(0, 3).map(v => <li key={v.id}><button className="testo" onClick={() => vai({ sez: 'enciclopedia', voce: v.id })}>{v.t}</button> {v.s}</li>)}{nuove.slice(0, 3).map(l => <li key={l.id}><button className="testo" onClick={() => vai({ cinema: { tipo: 'leggenda', id: l.id } })}>{l.titolo}</button> {l.sotto}</li>)}{fogli > 0 && <li>{fogli === 1 ? 'Un foglio luminoso è nascosto' : fogli + ' fogli luminosi sono nascosti'} sul plastico, nelle zone già aperte. Avvicinati e toccali.</li>}</ul></>}
      <div className="ultimo"><p>{ultimo ? <>Ultimo salvataggio: <b>{quando(ultimo.quando)}</b></> : 'Non hai ancora salvato.'}</p><div className="scelte strette"><button onClick={() => salvaOra()}>Salva adesso</button><button className="testo" onClick={() => vai({ sez: 'salvataggi' })}>Tutti i salvataggi</button></div></div>
      <p className="nota">Taccuino di {s.nome}. {LUOGHI.filter(l => l.m <= m).length} luoghi aperti su {LUOGHI.length}.</p>
    </section>
  )
}
