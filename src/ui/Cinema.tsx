import { useEffect, useState } from 'react'
import { VOCI } from '../data/enciclopedia'
import { FERMATE } from '../data/fermate'
import { FOGLI, LEGGENDE } from '../data/leggende'
import { LUOGHI } from '../data/luoghi'
import { useStato, useVista } from '../lib/stato'
import { DEX, daQuando } from '../lib/dati'
import { suona } from '../lib/suoni'
import { useSalva } from '../lib/salvataggi'
import { ilMondo } from './Scena'
import { Ritratto, Timbro, TIPO_MEDAGLIA } from './base'
import { useDiario } from '../lib/diario'
import { passiDiario } from '../sezioni/Compagni'

export function Cinema() {
  const c = useVista(v => v.cinema), vai = useVista(v => v.vai)
  useEffect(() => { if (!c) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') vai({ cinema: null }) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [c, vai])
  if (!c) return null
  return <div className="sipario" role="dialog" aria-modal="true">{c.tipo === 'leggenda' ? <Racconto key={c.id} id={c.id} /> : c.tipo === 'diario' ? <Rivivi /> : c.tipo === 'fermata' ? <Arrivo m={c.m} /> : <Trovato id={c.id} />}</div>
}
function Racconto({ id }: { id: string }) {
  const l = LEGGENDE.find(x => x.id === id)!, [i, setI] = useState(0), p = l.passi[i], vai = useVista(v => v.vai), ult = i === l.passi.length - 1
  useEffect(() => { ilMondo()?.vai(p.l, { dist: 27 + (i % 2) * 7, az: (i % 3) * 0.24 - 0.24, pol: 1.02, dur: 3.6 }) }, [i, p.l])
  const avanti = () => { suona.tic(); if (!ult) setI(i + 1); else { const s = useStato.getState(); if (!s.letti.includes(id)) s.set({ letti: [...s.letti, id] }); vai({ cinema: null }) } }
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') avanti(); if (e.key === 'ArrowLeft' && i) setI(i - 1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  return <div className="racconto"><h2>{l.titolo}</h2><p key={i} className="voce">{p.t}</p>
    <div className="passi"><button className="chiaro" onClick={() => vai({ cinema: null })}>Chiudi</button><span>{l.passi.map((_, k) => <i key={k} className={k <= i ? 'si' : ''} />)}</span><span className="destra">{i > 0 && <button className="chiaro" onClick={() => setI(i - 1)}>Indietro</button>}<button className="primario" autoFocus onClick={avanti}>{ult ? 'Fine' : 'Continua'}</button></span></div></div>
}
/** Il viaggio vero, rivisto dall'alto: va avanti da solo, una tappa dopo l'altra. */
function Rivivi() {
  const d = useDiario(s => s.d), [passi] = useState(() => (d ? passiDiario(d) : [])), [i, setI] = useState(0), [fermo, setFermo] = useState(false), p = passi[i], vai = useVista(v => v.vai), ult = i === passi.length - 1
  useEffect(() => { if (!p) return; const w = ilMondo(); w?.vai(p.l, { dist: 25 + (i % 3) * 6, az: (i % 3) * 0.24 - 0.24, pol: 0.98, dur: 3 }); if (i) suona.tic(); if (fermo || ult) return; const t = setTimeout(() => setI(i + 1), 3400 + p.t.length * 38); return () => clearTimeout(t) }, [i, p, fermo, ult])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' && !ult) setI(i + 1); if (e.key === 'ArrowLeft' && i) setI(i - 1); if (e.key === ' ') { e.preventDefault(); setFermo(!fermo) } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  if (!p) return null
  return <div className="racconto rivivi"><h2>Il tuo viaggio</h2><div className="riga-rivivi" key={i}>{p.chi && <Ritratto id={p.chi} modo="vivo" />}<p className="voce">{p.t}</p></div><div className="passi"><button className="chiaro" onClick={() => vai({ cinema: null })}>Chiudi</button><span>{passi.map((_, k) => <i key={k} className={k <= i ? 'si' : ''} />)}</span><span className="destra">{ult ? <button className="primario" autoFocus onClick={() => vai({ cinema: null })}>Fine</button> : <><button className="chiaro" onClick={() => setFermo(!fermo)}>{fermo ? 'Riprendi' : 'Ferma'}</button><button className="primario" autoFocus onClick={() => setI(i + 1)}>Avanti</button></>}</span></div></div>
}
function Arrivo({ m }: { m: number }) {
  const f = FERMATE[m], vai = useVista(v => v.vai), starter = useStato(s => s.m), salvo = useSalva(x => x.lista.some(s => s.genere === 'tappa' && s.dati.m === m && Date.now() - s.quando < 6e5))
  const luoghi = LUOGHI.filter(l => l.m === m).length, leg = LEGGENDE.filter(l => l.m === m).length, pk = DEX.filter(d => daQuando(d.id) === m).length, st = VOCI.filter(v => v.m === m).length
  const voci = [luoghi && `${luoghi} ${luoghi > 1 ? 'luoghi' : 'luogo'} sul plastico`, pk && `${pk} Pokémon nel Pokédex`, leg && `${leg} ${leg > 1 ? 'leggende' : 'leggenda'} da ascoltare`, st && `${st} ${st > 1 ? 'stelle' : 'stella'} nell’enciclopedia`].filter(Boolean)
  return <div className="arrivo">{f.medaglia && <div className="stampa"><Timbro nome={f.medaglia} tipo={TIPO_MEDAGLIA[f.medaglia]} /></div>}<h2>{f.medaglia ? 'Medaglia ' + f.medaglia : f.nome}</h2><p className="voce">{f.eco}</p>
    {voci.length > 0 && <p className="nuovi">Si aprono {voci.join(', ')}.</p>}<p className={'salvo' + (salvo ? '' : ' no')}>{salvo ? 'Salvato in automatico' : 'Il browser non mi lascia salvare: scarica un file dalla pagina Salvataggi'}</p><button className="primario grande" autoFocus onClick={() => { suona.tic(); const live = useVista.getState(); vai(live.dal3ds ? { cinema: null } : { cinema: null, sez: 'viaggio' }); ilMondo()?.visita(live.dove ?? FERMATE[starter].luogo) }}>Riprendi il viaggio</button></div>
}
function Trovato({ id }: { id: string }) {
  const f = FOGLI.find(x => x.id === id)!, vai = useVista(v => v.vai), n = useStato(s => s.trovati.length)
  return <div className="trovato"><div className="biglietto"><p>{f.t}</p><small>Foglio {n} di {FOGLI.length}</small></div><button className="primario" autoFocus onClick={() => vai({ cinema: null })}>Mettilo nel taccuino</button></div>
}
