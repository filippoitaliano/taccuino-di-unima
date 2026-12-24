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
  return <section className="sez leggende"><Titolo>Leggende</Titolo><p className="voce">Storie, miti e silenzi di Unima. Ognuna ti porta in volo sul plastico.</p>
    <ul>{note.map(l => <li key={l.id}><button className={letti.includes(l.id) ? 'letta' : ''} onClick={() => { suona.apri(); vai({ cinema: { tipo: 'leggenda', id: l.id } }) }}><b>{l.titolo}</b><span>{l.sotto}</span></button></li>)}</ul>
    {rest > 0 && <p className="nota">{rest} storie aspettano che tu vada avanti.</p>}
    {nasc.length > 0 && <><h2>Leggende nascoste</h2><p>Si aprono raccogliendo i fogli luminosi sparsi sul plastico.</p><ul>{nasc.map(l => { const i = LEGGENDE.filter(x => x.nascosta).indexOf(l), ok = trovati.length >= soglia(i); return <li key={l.id}><button disabled={!ok} className={letti.includes(l.id) ? 'letta' : ''} onClick={() => { suona.apri(); vai({ cinema: { tipo: 'leggenda', id: l.id } }) }}><b>{ok ? l.titolo : 'Pagina sigillata'}</b><span>{ok ? l.sotto : `Servono ${soglia(i)} fogli, ne hai ${trovati.length}`}</span></button></li> })}</ul></>}
    <h2>Fogli ritrovati</h2>{trovati.length ? <ul className="ritrovati">{FOGLI.filter(f => trovati.includes(f.id)).map(f => <li key={f.id}><p>{f.t}</p><small>{luogo(f.l).n}</small></li>)}</ul> : <p>Nessuno, per ora. Il primo è vicino alla prima casa del viaggio: cerca una piccola luce sul plastico e toccala.</p>}</section>
}
