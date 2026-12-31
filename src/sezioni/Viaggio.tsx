import { midSentence, time, tr } from '../i18n'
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
  if (!festa) { useVista.getState().vai({ avviso: { testo: tr('New stop: {0}.', FERMATE[m].nome), azione: { nome: tr('Look'), fai: () => useVista.getState().vai({ cinema: { tipo: 'fermata', m } }) } } }); return }
  suona.fermata(); useVista.getState().vai({ cinema: { tipo: 'fermata', m }, luogo: null })
  ilMondo()?.vai(FERMATE[m].luogo, { dist: 40, dur: 3.6, pol: 1 }); if ([21, 24, 27, 29].includes(m)) setTimeout(() => ilMondo()?.tuono(FERMATE[m].luogo), 2600)
}
export function Viaggio() {
  const s = useStato(), { stagione, momento, meteo, ora } = useTempo(), vai = useVista(v => v.vai), dal3ds = useVista(v => v.dal3ds), [cambia, setCambia] = useState(false), fisso = s.momento !== null || s.stagione !== null || s.meteo !== null, m = s.m, f = FERMATE[m], p = FERMATE[m + 1], ultimo = useSalva(x => x.lista[0])
  const sf = sfidaAttiva(m, s.starter), stelle = VOCI.filter(v => v.m <= m && !s.voci.includes(v.id)).sort((x, y) => y.m - x.m), nuove = LEGGENDE.filter(l => l.m <= m && !l.nascosta && !s.letti.includes(l.id)), fogli = FOGLI.filter(x => luogo(x.l).m <= m && !s.trovati.includes(x.id)).length
  const oggi: string[] = []
  if (ora.getDay() === 5 && m >= 27) oggi.push(tr('It’s Friday: there’s a special Musharna in the Dreamyard basement.'))
  if (ora.getDay() === 5 && m >= 22) oggi.push(tr('On Friday evening the bikers gather on Tubeline Bridge.'))
  if ((ora.getDay() === 0 || ora.getDay() === 6) && m >= 12) oggi.push(tr('Weekend: people are trading items in Anville Town.'))
  if (stagione === 3 && m >= 18) oggi.push(tr('Winter: the snow opens new ways in Icirrus City, on Twist Mountain and at Dragonspiral Tower.'))
  if (IN_LOTTA[meteo]) oggi.push(IN_LOTTA[meteo]!)
  if (stagione === 1 && m >= 27) oggi.push(tr('Summer: the vacationers are in Undella Town, all of them up for a challenge.'))
  if (cambia) return <section className="sez"><Intervista fine={x => { setCambia(false); if (x === m) return; scatta('prima', tr('Before correcting the stop')); s.set({ m: x, vinte: SFIDE.filter(y => y.fine <= x).map(y => y.id) }); scatta('tappa'); ilMondo()?.vai(FERMATE[x].luogo) }} /><button className="testo" onClick={() => setCambia(false)}>{tr('Leave everything as it is')}</button></section>
  return (
    <section className="sez">
      <header className="testata"><h1>{f.nome}</h1><p className="voce">{f.eco}</p></header>
      <div className="orologio"><button className="apri-cielo" aria-label={tr('Change time, season and weather')} onClick={() => vai({ cielo: true })}><Finestra stagione={stagione} momento={momento} meteo={meteo} /></button><div><b>{STAGIONI[stagione]}</b><span>{NOMI_MOMENTO[momento]}, {NOMI_METEO[meteo].toLowerCase()}{fisso ? '' : ', ' + time(ora) + (dal3ds ? tr(' on the 3DS') : '')}</span>{oggi.map(o => <p key={o}>{o}</p>)}</div></div>
      <h2>{tr('Now')}</h2>
      <p className="grande-testo">{f.fare}</p>
      {sf.map(x => <button key={x.id} className="riga-azione" onClick={() => vai({ sez: 'sfide', sfida: x.id })}><b>{x.nome}</b><span>{x.ruolo}</span><em>{tr('Prepare for the challenge')}</em></button>)}
      <ComeCiArrivi />
      {p && <button className="primario grande largo" onClick={() => arriva(m + 1)}>{p.medaglia ? tr('I won the ') + midSentence(p.nome) : p.nome.startsWith(tr('The ')) || p.nome === tr('Champion') || p.nome === tr('Elite Four') || p.nome === tr('Credits') ? tr('Done, moving on') : tr('Stop reached: ') + p.nome}</button>}
      <h2>{tr('Your line')}</h2>
      <ol className="linea">
        {FERMATE.slice(0, m + 1).map((x, i) => ({ x, i })).slice(-4).map(({ x, i }) => <li key={i} className={i === m ? 'qui' : ''}><button onClick={() => ilMondo()?.vai(x.luogo)}><b>{x.nome}</b>{i === m && <span>{tr('You are here')}</span>}</button></li>)}
        {p && <li className="dopo"><div><b>{p.nome}</b><span>{tr('Next stop, team around level ')}{p.liv}</span></div></li>}
        {m + 2 <= ULTIMA && <li className="nebbia"><div><b>{ULTIMA - m - 1}{tr(' stops in the fog')}</b><span>{tr('They’re revealed when you get there')}</span></div></li>}
      </ol>
      <button className="testo" onClick={() => setCambia(true)}>{tr('I’m not here, correct the stop')}</button>
      <h2>{tr('Badges')}</h2>
      <div className="timbri">{FERMATE.filter(x => x.medaglia).map(x => <Timbro key={x.medaglia} nome={x.medaglia!} tipo={TIPO_MEDAGLIA[x.medaglia!]} preso={FERMATE.indexOf(x) <= m} />)}</div>
      {s.squadra.length > 0 && <><h2>{tr('With you')}</h2><div className="compagni">{s.squadra.map((x, i) => <button key={i} onClick={() => vai({ sez: 'pokedex', pkmn: x.id })} aria-label={tr('Open page@@pokemon')}><Ritratto id={x.id} modo="vivo" /><span>{tr('Lv. ')}{x.liv}</span></button>)}</div></>}
      {(nuove.length > 0 || fogli > 0 || stelle.length > 0) && <><h2>{tr('To discover')}</h2><ul className="puntini">{stelle.slice(0, 3).map(v => <li key={v.id}><button className="testo" onClick={() => vai({ sez: 'enciclopedia', voce: v.id })}>{v.t}</button> {v.s}</li>)}{nuove.slice(0, 3).map(l => <li key={l.id}><button className="testo" onClick={() => vai({ cinema: { tipo: 'leggenda', id: l.id } })}>{l.titolo}</button> {l.sotto}</li>)}{fogli > 0 && <li>{fogli === 1 ? tr('One glowing page is hidden') : fogli + tr(' glowing pages are hidden')}{tr(' on the map, in the areas already open. Get close and tap them.')}</li>}</ul></>}
      <div className="ultimo"><p>{ultimo ? <>{tr('Last save: ')}<b>{quando(ultimo.quando)}</b></> : tr('You haven’t saved yet.')}</p><div className="scelte strette"><button onClick={() => salvaOra()}>{tr('Save now')}</button><button className="testo" onClick={() => vai({ sez: 'salvataggi' })}>{tr('All saves')}</button></div></div>
      <p className="nota">{tr('Notebook of ')}{s.nome}. {LUOGHI.filter(l => l.m <= m).length}{tr(' places open out of ')}{LUOGHI.length}.</p>
    </section>
  )
}
