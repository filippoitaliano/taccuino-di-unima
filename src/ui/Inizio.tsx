import { ScegliEroe } from './Eroe'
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
  if (med === null) return <div className="domanda"><h2>Quante medaglie hai?</h2><p>Mi basta il numero. Le domande dopo parlano solo di quello che hai appena passato.</p>
    <div className="numeri">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => <button key={n} onClick={() => { suona.tic(); setMed(n); setQ(n ? DOPO[n - 1] : 0) }}>{n}</button>)}</div></div>
  const pross = q + 1, limite = med < 8 ? DOPO[med] : ULTIMA + 1
  if (pross >= limite || pross > ULTIMA) return <Fatto m={q} fine={fine} />
  return <div className="domanda" key={q}><h2>{FERMATE[pross].chiedi}</h2><p>Se il nome non ti dice nulla, rispondi «non ancora».</p>
    <div className="scelte"><button className="primario" onClick={() => { suona.apri(); setQ(pross) }}>Sì</button><button onClick={() => { suona.tic(); fine(q) }}>Non ancora</button></div>
    <button className="testo" onClick={() => setMed(null)}>Ho sbagliato, ricomincia</button></div>
}
function Fatto({ m, fine }: { m: number; fine: (m: number) => void }) { useEffect(() => { fine(m) }, []); return null }

export function Inizio() {
  const [passo, setPasso] = useState(0), [nome, setNome] = useState(''), s = useStato(), [rete, setRete] = useState<'no' | 'prova' | 'si' | 'ko'>('no'), [m, setM] = useState(0), salvati = useSalva(x => x.lista.length), d = useDiretta(), dal3ds = d.stato === 'gioco' ? d.partita : null, [vero, setVero] = useState(false)
  const pronto = () => {
    if (vero && dal3ds) { comincia(dal3ds, d.mappa); return }
    const id = STARTER.find(x => x[0] === s.starter)![1]
    s.set({ partita: nuovoId(), iniziato: true, m, vinte: SFIDE.filter(x => x.fine <= m).map(x => x.id), nome: nome.trim() || 'Viandante', presi: { ...s.presi, [id]: 1 }, visti: { ...s.visti, [id]: 1 } }); scatta('tappa')
    suona.fermata(); useVista.getState().vai({ sez: 'viaggio' })
    setTimeout(() => ilMondo()?.vai(FERMATE[m].luogo, { dist: 46, dur: 3.4 }), 60)
  }
  return (
    <div className={'inizio passo' + passo}>
      {passo === 0 && <div className="copertina"><h1>Taccuino<br />di Unima</h1><p>Il compagno di viaggio per chi gioca a Pokémon Bianco. Cresce con te, e non ti dice mai niente prima del tempo.</p>
        {dal3ds && <button className="primario grande dal-vero" onClick={() => { suona.apri(); setVero(true); setPasso(4) }}>Riprendi la partita di {dal3ds.nome} dal 3DS</button>}
        <div className="scelte"><button className={dal3ds ? 'grande' : 'primario grande'} onClick={() => { musica(true); s.set({ audio: true }); ilMondo()?.tuono('nuvema-town'); setPasso(1) }}>Comincia con la musica</button><button className="grande" onClick={() => { ilMondo()?.tuono('nuvema-town'); setPasso(1) }}>Comincia in silenzio</button></div><button className="testo riprendi" onClick={() => { suona.tic(); setPasso(9) }}>{salvati ? 'Riprendi un salvataggio' : 'Ho già un salvataggio'}</button></div>}
      {passo > 0 && <div className="foglio">
        {passo === 1 && <form className="domanda" onSubmit={e => { e.preventDefault(); suona.apri(); setPasso(2) }}><h2>Chi parte per il viaggio?</h2><ScegliEroe v={s.eroe} f={e => { suona.tic(); s.set({ eroe: e }) }} /><p>Sarà il tuo personaggio sulla mappa. Il nome va in copertina e resta su questo dispositivo.</p><input id="nome" value={nome} maxLength={14} autoFocus autoComplete="off" aria-label="Il tuo nome" placeholder="Il tuo nome" onChange={e => setNome(e.target.value)} /><div className="scelte"><button className="primario">Avanti</button></div></form>}
        {passo === 2 && <div className="domanda"><h2>Chi è il tuo primo compagno, {nome.trim() || 'viandante'}?</h2><div className="starter">{STARTER.map(([k, id]) => <button key={k} className={s.starter === k ? 'si' : ''} aria-pressed={s.starter === k} onClick={() => { suona.tic(); s.set({ starter: k }) }}><Ritratto id={id} modo="tavola" /><b>{specie(id).n}</b><Tipo t={specie(id).t[0]} /></button>)}</div><div className="scelte"><button className="primario" onClick={() => { suona.apri(); setPasso(3) }}>Andiamo</button></div></div>}
        {passo === 9 && <Riprendi indietro={() => setPasso(0)} />}
        {passo === 3 && <Intervista fine={x => { setM(x); setPasso(4) }} />}
        {passo === 4 && <div className="domanda"><h2>Vuoi vedere gli sprite?</h2><p>Di suo il taccuino usa sigilli disegnati apposta, uno diverso per ogni specie. Se vuoi, il tuo browser può caricare gli sprite del gioco in diretta dall’archivio pubblico PokeAPI. Nell’app non c’è nessuna copia.</p>
          {rete === 'ko' && <p role="alert">Da qui l’archivio non si raggiunge. Per ora uso i sigilli, puoi riprovare dalle opzioni.</p>}
          <div className="scelte"><button className="primario" disabled={rete === 'prova'} onClick={async () => { if (rete === 'ko') { pronto(); return } setRete('prova'); if (await provaRete()) { s.set({ immagini: true }); setRete('si'); pronto() } else setRete('ko') }}>{rete === 'prova' ? 'Provo a caricarli…' : rete === 'ko' ? 'Va bene, si parte' : 'Sì, caricali'}</button>{rete !== 'ko' && <button onClick={() => { s.set({ immagini: false }); pronto() }}>No, bastano i sigilli</button>}</div></div>}
      </div>}
    </div>
  )
}
