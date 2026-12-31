import { tr } from '../i18n'
import { FOGLI, LEGGENDE } from '../data/leggende'
import { luogo } from '../data/luoghi'
import { useM, useStato, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { Titolo } from '../ui/base'

export function Leggende() {
  const m = useM(), letti = useStato(s => s.letti), trovati = useStato(s => s.trovati), vai = useVista(v => v.vai)
  const ap = LEGGENDE.filter(l => l.m <= m), note = ap.filter(l => !l.nascosta), nasc = ap.filter(l => l.nascosta), rest = LEGGENDE.length - ap.length
  // le leggende nascoste si guadagnano trovando fogli sul plastico
  const soglia = (i: number) => (i + 1) * 2
  return <section className="sez leggende"><Titolo>{tr('Legends')}</Titolo><p className="voce">{tr('Stories, myths and silences of Unova. Each one takes you on a flight over the map.')}</p>
    <ul>{note.map(l => <li key={l.id}><button className={letti.includes(l.id) ? 'letta' : ''} onClick={() => { suona.apri(); vai({ cinema: { tipo: 'leggenda', id: l.id } }) }}><b>{l.titolo}</b><span>{l.sotto}</span></button></li>)}</ul>
    {rest > 0 && <p className="nota">{rest}{tr(' stories are waiting for you to move ahead.')}</p>}
    {nasc.length > 0 && <><h2>{tr('Hidden legends')}</h2><p>{tr('They open as you collect the glowing pages scattered over the map.')}</p><ul>{nasc.map(l => { const i = LEGGENDE.filter(x => x.nascosta).indexOf(l), ok = trovati.length >= soglia(i); return <li key={l.id}><button disabled={!ok} className={letti.includes(l.id) ? 'letta' : ''} onClick={() => { suona.apri(); vai({ cinema: { tipo: 'leggenda', id: l.id } }) }}><b>{ok ? l.titolo : tr('Sealed page')}</b><span>{ok ? l.sotto : tr('It takes {0} pages, you have {1}', soglia(i), trovati.length)}</span></button></li> })}</ul></>}
    <h2>{tr('Pages found')}</h2>{trovati.length ? <ul className="ritrovati">{FOGLI.filter(f => trovati.includes(f.id)).map(f => <li key={f.id}><p>{f.t}</p><small>{luogo(f.l).n}</small></li>)}</ul> : <p>{tr('None, for now. The first is near the first house of the journey: look for a small light on the map and tap it.')}</p>}</section>
}
