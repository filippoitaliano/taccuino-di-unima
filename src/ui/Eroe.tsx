// I due ritratti dell'allenatore, disegnati come il modellino che cammina sulla mappa.
import { tr } from '../i18n'
import type { Eroe } from '../world/allenatore'
export const NOMI_EROE: Record<Eroe, string> = { m: tr('Boy'), f: tr('Girl') }
export function Figurina({ e }: { e: Eroe }) {
  const M = e === 'm', capelli = M ? '#6a4428' : '#7b4a2b', nero = '#2a2a32', pelle = '#f7cda8', cima = M ? '#d8322f' : '#fff', tesa = M ? '#b92825' : '#ee6d92'
  return <svg className="figurina" viewBox="0 0 80 100" aria-hidden>
    {!M && <path d="M52 30c18-2 20 14 14 22 6 6 2 16-6 16-7-6-4-13-8-20z" fill={capelli} />}
    <path d={M ? 'M31 74h8l-1 20H28zM49 74h-8l1 20h10z' : 'M32 74h7l-1 12h-7zM48 74h-7l1 12h7z'} fill={M ? '#3b4150' : pelle} /><path d={M ? 'M26 90h13v7H24zM54 90H41v7h15z' : 'M29 84h10v13H26zM51 84H41v13h13z'} fill={M ? '#c93a34' : nero} />
    <path d="M29 54l-9 17 6 3 8-12zM51 54l9 17-6 3-8-12z" fill={M ? '#2f6fc4' : pelle} /><path d="M30 52h20l3 26H27z" fill={M ? '#2f6fc4' : nero} /><path d={M ? 'M38 52h4v25h-4z' : 'M35 52h10l1 19H34z'} fill="#fff" />{!M && <path d="M28 71h24l1 8H27z" fill="#6ea4d2" />}
    <circle cx="40" cy="33" r="22" fill={capelli} /><ellipse cx="40" cy="38" rx="17.5" ry="16" fill={pelle} /><ellipse cx="33" cy="40" rx="2.4" ry="4" fill={nero} /><ellipse cx="47" cy="40" rx="2.4" ry="4" fill={nero} /><path d="M37 48q3 2 6 0" fill="none" stroke="#b0694a" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M17 29a23 22 0 0146 0z" fill={cima} />{M ? <path d="M30 9a23 22 0 0120 0v20H30z" fill="#fff" /> : <circle cx="40" cy="18" r="5.5" fill="#ee6d92" />}<path d="M16 28q24-7 48 0 1 5-4 5-20-5-40 0-5 0-4-5z" fill={tesa} />
  </svg>
}
export const ScegliEroe = ({ v, f }: { v: Eroe | null; f: (e: Eroe) => void }) => <div className="scegli-eroe" role="group" aria-label={tr('Who walks on the map')}>{(['f', 'm'] as const).map(e => <button type="button" key={e} className={v === e ? 'si' : ''} aria-pressed={v === e} onClick={() => f(e)}><Figurina e={e} /><b>{NOMI_EROE[e]}</b></button>)}</div>
