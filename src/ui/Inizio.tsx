import { tr } from '../i18n'
import { ScegliEroe } from './Eroe'
import { ScegliLingua } from './Lingua'
import { useEffect, useState } from 'react'
import { FERMATE, ULTIMA } from '../data/fermate'
import { SFIDE } from '../data/sfide'
import { useStato, useVista } from '../lib/stato'
import { musica, suona } from '../lib/suoni'
import { provaRete } from '../lib/immagini'
import { nuovoId, scatta, useSalva } from '../lib/salvataggi'
import { Riprendi } from '../sezioni/Salvataggi'
import { comincia } from '../sezioni/Dal3ds'
import { useDiretta } from '../lib/diretta'
import { Ritratto, Tipo } from './base'
import { specie } from '../lib/dati'
import { ilMondo } from './Scena'

const STARTER = [['erba', 495], ['fuoco', 498], ['acqua', 501]] as const
const DOPO = FERMATE.reduce<number[]>((a, f, i) => (f.medaglia ? [...a, i] : a), [])

/** Intervista: una domanda alla volta, solo su ciò che viene subito dopo quello che hai già fatto. */
export function Intervista({ fine, da }: { fine: (m: number) => void; da?: number }) {
  const [med, setMed] = useState<number | null>(da === undefined ? null : FERMATE.slice(0, da + 1).filter(f => f.medaglia).length), [q, setQ] = useState(da ?? 0)
  if (med === null) return <div className="domanda"><h2>{tr('How many Badges do you have?')}</h2><p>{tr('The number is enough. The questions after this are only about what you’ve just been through.')}</p>
    <div className="numeri">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => <button key={n} onClick={() => { suona.tic(); setMed(n); setQ(n ? DOPO[n - 1] : 0) }}>{n}</button>)}</div></div>
  const pross = q + 1, limite = med < 8 ? DOPO[med] : ULTIMA + 1
  if (pross >= limite || pross > ULTIMA) return <Fatto m={q} fine={fine} />
  return <div className="domanda" key={q}><h2>{FERMATE[pross].chiedi}</h2><p>{tr('If the name means nothing to you, answer “not yet”.')}</p>
    <div className="scelte"><button className="primario" onClick={() => { suona.apri(); setQ(pross) }}>{tr('Yes')}</button><button onClick={() => { suona.tic(); fine(q) }}>{tr('Not yet')}</button></div>
    <button className="testo" onClick={() => setMed(null)}>{tr('I made a mistake, start again')}</button></div>
}
function Fatto({ m, fine }: { m: number; fine: (m: number) => void }) { useEffect(() => { fine(m) }, []); return null }

export function Inizio() {
  const [passo, setPasso] = useState(0), [nome, setNome] = useState(''), s = useStato(), [rete, setRete] = useState<'no' | 'prova' | 'si' | 'ko'>('no'), [m, setM] = useState(0), salvati = useSalva(x => x.lista.length), d = useDiretta(), dal3ds = d.stato === 'gioco' ? d.partita : null, [vero, setVero] = useState(false)
  const pronto = () => {
    if (vero && dal3ds) { comincia(dal3ds, d.mappa); return }
    const id = STARTER.find(x => x[0] === s.starter)![1]
    s.set({ partita: nuovoId(), iniziato: true, m, vinte: SFIDE.filter(x => x.fine <= m).map(x => x.id), nome: nome.trim() || tr('Wayfarer'), presi: { ...s.presi, [id]: 1 }, visti: { ...s.visti, [id]: 1 } }); scatta('tappa')
    suona.fermata(); useVista.getState().vai({ sez: 'viaggio' })
    setTimeout(() => ilMondo()?.vai(FERMATE[m].luogo, { dist: 46, dur: 3.4 }), 60)
  }
  return (
    <div className={'inizio passo' + passo}>
      {passo === 0 && <div className="copertina"><h1>{tr('Unova@@cover')}<br />{tr('Notebook@@cover')}</h1><p>{tr('The travel companion for anyone playing Pokémon White. It grows with you, and never tells you anything before its time.')}</p>
        {dal3ds && <button className="primario grande dal-vero" onClick={() => { suona.apri(); setVero(true); setPasso(4) }}>{tr('Resume the game of ')}{dal3ds.nome}{tr(' from the 3DS')}</button>}
        <div className="scelte"><button className={dal3ds ? 'grande' : 'primario grande'} onClick={() => { musica(true); s.set({ audio: true }); ilMondo()?.tuono('nuvema-town'); setPasso(1) }}>{tr('Begin with music')}</button><button className="grande" onClick={() => { ilMondo()?.tuono('nuvema-town'); setPasso(1) }}>{tr('Begin in silence')}</button></div><button className="testo riprendi" onClick={() => { suona.tic(); setPasso(9) }}>{salvati ? tr('Resume a save') : tr('I already have a save')}</button><ScegliLingua /></div>}
      {passo > 0 && <div className="foglio">
        {passo === 1 && <form className="domanda" onSubmit={e => { e.preventDefault(); suona.apri(); setPasso(2) }}><h2>{tr('Who’s setting out?')}</h2><ScegliEroe v={s.eroe} f={e => { suona.tic(); s.set({ eroe: e }) }} /><p>{tr('This will be your character on the map. The name goes on the cover and stays on this device.')}</p><input id="nome" value={nome} maxLength={14} autoFocus autoComplete="off" aria-label={tr('Your name')} placeholder={tr('Your name')} onChange={e => setNome(e.target.value)} /><div className="scelte"><button className="primario">{tr('Next@@step')}</button></div></form>}
        {passo === 2 && <div className="domanda"><h2>{tr('Who is your first partner, ')}{nome.trim() || tr('wayfarer')}?</h2><div className="starter">{STARTER.map(([k, id]) => <button key={k} className={s.starter === k ? 'si' : ''} aria-pressed={s.starter === k} onClick={() => { suona.tic(); s.set({ starter: k }) }}><Ritratto id={id} modo="tavola" /><b>{specie(id).n}</b><Tipo t={specie(id).t[0]} /></button>)}</div><div className="scelte"><button className="primario" onClick={() => { suona.apri(); setPasso(3) }}>{tr('Let’s go')}</button></div></div>}
        {passo === 9 && <Riprendi indietro={() => setPasso(0)} />}
        {passo === 3 && <Intervista fine={x => { setM(x); setPasso(4) }} />}
        {passo === 4 && <div className="domanda"><h2>{tr('Do you want to see the sprites?')}</h2><p>{tr('On its own the notebook uses specially drawn seals, a different one for every species. If you like, your browser can load the game’s sprites live from the public PokeAPI archive. The app holds no copies.')}</p>
          {rete === 'ko' && <p role="alert">{tr('The archive can’t be reached from here. For now I’ll use the seals, you can try again from the options.')}</p>}
          <div className="scelte"><button className="primario" disabled={rete === 'prova'} onClick={async () => { if (rete === 'ko') { pronto(); return } setRete('prova'); if (await provaRete()) { s.set({ immagini: true }); setRete('si'); pronto() } else setRete('ko') }}>{rete === 'prova' ? tr('Trying to load them…') : rete === 'ko' ? tr('All right, let’s go') : tr('Yes, load them')}</button>{rete !== 'ko' && <button onClick={() => { s.set({ immagini: false }); pronto() }}>{tr('No, the seals are fine')}</button>}</div></div>}
      </div>}
    </div>
  )
}
