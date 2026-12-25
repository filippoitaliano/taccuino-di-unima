import { useState } from 'react'
import { tipoMacchina, urlOggetto } from '../lib/oggetti'
import { useStato } from '../lib/stato'
import { TINTE } from './base'
import { Palla } from './palla'

/** Un oggetto: la sua immagine se gli sprite sono accesi, altrimenti un disegno del taccuino. */
export function Oggetto({ id }: { id: number }) {
  const rete = useStato(s => s.immagini), [no, setNo] = useState<number | null>(null), url = rete && no !== id ? urlOggetto(id) : null, tipo = tipoMacchina(id)
  if (url) return <img className="oggetto" src={url} loading="lazy" alt="" onError={() => setNo(id)} draggable={false} />
  if (id <= 16 || (id >= 492 && id <= 500) || id === 576) return <span className="oggetto"><Palla id={id} /></span>
  return <svg className="oggetto" viewBox="0 0 40 40" aria-hidden>{tipo !== null ? <><circle cx="20" cy="20" r="17" fill={TINTE[tipo]} stroke="#1a1e26" strokeWidth="2.2" /><circle cx="20" cy="20" r="11" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" /><circle cx="20" cy="20" r="5" fill="#fff" stroke="#1a1e26" strokeWidth="2.2" /></> : <><path d="M9 16h22l2.5 17a3 3 0 0 1-3 3.4h-21a3 3 0 0 1-3-3.4z" fill="#d8683a" stroke="#1a1e26" strokeWidth="2.2" strokeLinejoin="round" /><path d="M14 18v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#1a1e26" strokeWidth="2.2" strokeLinecap="round" /><path d="M20 22l1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#ffd34d" /></>}</svg>
}
