import { useState } from 'react'
import { machineType, urlItem } from '../lib/items'
import { useJournal } from '../lib/state'
import { TINTS } from './base'
import { Sphere } from './ball'

/** An item: its picture if sprites are on, otherwise a drawing of the notebook's. */
export function Item({ id }: { id: number }) {
  const network = useJournal(s => s.images), [no, setNo] = useState<number | null>(null), url = network && no !== id ? urlItem(id) : null, type = machineType(id)
  if (url) return <img className="item" src={url} loading="lazy" alt="" onError={() => setNo(id)} draggable={false} />
  if (id <= 16 || (id >= 492 && id <= 500) || id === 576) return <span className="item"><Sphere id={id} /></span>
  return <svg className="item" viewBox="0 0 40 40" aria-hidden>{type !== null ? <><circle cx="20" cy="20" r="17" fill={TINTS[type]} stroke="#1a1e26" strokeWidth="2.2" /><circle cx="20" cy="20" r="11" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" /><circle cx="20" cy="20" r="5" fill="#fff" stroke="#1a1e26" strokeWidth="2.2" /></> : <><path d="M9 16h22l2.5 17a3 3 0 0 1-3 3.4h-21a3 3 0 0 1-3-3.4z" fill="#d8683a" stroke="#1a1e26" strokeWidth="2.2" strokeLinejoin="round" /><path d="M14 18v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#1a1e26" strokeWidth="2.2" strokeLinecap="round" /><path d="M20 22l1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#ffd34d" /></>}</svg>
}
