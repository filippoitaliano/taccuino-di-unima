import { tr } from '../i18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { specie, TIPI, visibile } from '../lib/dati'
import { useM, useStato } from '../lib/stato'
import { TINTE } from './tinte'
import { Sigillo } from './sigillo'
import { salvaMia, urlSprite, urlTavola, useMia } from '../lib/immagini'

export { TINTE, Sigillo }
const SIGLE = [tr('No@@type'), tr('Fi'), tr('Fl'), tr('Po'), tr('Gd'), tr('Ro'), tr('Bu'), tr('Gh'), tr('St'), tr('Fr'), tr('Wa'), tr('Gs'), tr('El'), tr('Ps'), tr('Ic'), tr('Dr'), tr('Dk')]

/** Il tipo come bollo di linea della metropolitana. */
export const Tipo = ({ t, solo, x }: { t: number; solo?: boolean; x?: string }) => (
  <span className={'tipo' + (solo ? ' solo' : '')} title={TIPI[t]}><i style={{ background: TINTE[t] }} aria-hidden>{SIGLE[t]}</i>{!solo && <b>{TIPI[t]}</b>}{solo && <span className="sr">{TIPI[t]}</span>}{x && <em>{x}</em>}</span>
)

/** Ritratto di una specie: immagine propria, sprite in rete (se accesi) oppure sigillo. */
export function Ritratto({ id, modo = 'piccolo', coperto, cromatico }: { id: number; modo?: 'piccolo' | 'vivo' | 'tavola'; coperto?: boolean; cromatico?: boolean }) {
  const rete = useStato(s => s.immagini), calmo = useStato(s => s.calmo), mia = useMia('p' + id), [rotto, setRotto] = useState(false)
  useEffect(() => setRotto(false), [id, rete])
  if (coperto) return <Sigillo id={id} coperto />
  if (mia) return <img className="ritratto mia" src={mia} alt="" />
  if (rete && !rotto) return <img className={'ritratto ' + modo} loading="lazy" src={modo === 'tavola' ? urlTavola(id) : urlSprite(id, modo === 'vivo' && !calmo, cromatico)} alt="" onError={() => setRotto(true)} />
  return <Sigillo id={id} />
}
/** Pulsante per mettere una propria immagine al posto del sigillo. */
export function MiaImmagine({ k, testo = tr('Use one of your images') }: { k: string; testo?: string }) {
  const rif = useRef<HTMLInputElement>(null), mia = useMia(k), [err, setErr] = useState('')
  return <span className="mia-img"><input ref={rif} id={'img-' + k} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (f.size > 6e6) { setErr(tr('Image too large: 6 MB at most.')); return } setErr(''); salvaMia(k, f).catch(() => setErr(tr('I can’t save it on this device.'))) }} />
    <button className="testo" onClick={() => rif.current?.click()}>{mia ? tr('Change image') : testo}</button>{mia && <button className="testo" onClick={() => void salvaMia(k, null)}>{tr('Remove')}</button>}{err && <small role="alert">{err}</small>}</span>
}
/** Emblema di un personaggio: iniziale su bollo del tipo, sostituibile con una propria immagine. */
export function Emblema({ k, nome, tipo, grande }: { k: string; nome: string; tipo: number; grande?: boolean }) {
  const mia = useMia('s-' + k)
  if (mia) return <img className={'emblema' + (grande ? ' grande' : '')} src={mia} alt="" />
  return <span className={'emblema' + (grande ? ' grande' : '')} style={{ background: TINTE[tipo] }} aria-hidden><b>{nome.slice(0, nome.length < 3 ? 1 : 2)}</b></span>
}
export function Nome({ id }: { id: number }) { const m = useM(); return <>{visibile(id, m) ? specie(id).n : '???'}</> }

/** Contenuto coperto: si apre solo tenendo premuto, mai per sbaglio. */
export function Coperto({ children, testo = tr('Covered so as not to spoil the surprise') }: { children: ReactNode; testo?: string }) {
  const [ap, setAp] = useState(false), [giu, setGiu] = useState(false), t = useRef(0)
  const via = () => { clearTimeout(t.current); setGiu(false) }, su = () => { if (ap) return; setGiu(true); t.current = window.setTimeout(() => { setAp(true); setGiu(false) }, 1100) }
  useEffect(() => () => clearTimeout(t.current), [])
  if (ap) return <>{children}</>
  return <button className={'coperto' + (giu ? ' giu' : '')} onPointerDown={su} onPointerUp={via} onPointerLeave={via} onKeyDown={e => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) su() }} onKeyUp={via} onContextMenu={e => e.preventDefault()}><span>{testo}</span><small>{tr('Hold to reveal')}</small></button>
}
export const Timbro = ({ nome, tipo, preso = true }: { nome: string; tipo: number; preso?: boolean }) => (
  <span className={'timbro' + (preso ? '' : ' vuoto')} style={preso ? { color: TINTE[tipo] } : undefined}><svg viewBox="0 0 80 80" aria-hidden><circle cx="40" cy="40" r="37" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray={preso ? undefined : '4 5'} />{preso && <><circle cx="40" cy="40" r="31" fill="none" stroke="currentColor" strokeWidth="1.2" /><path d={poligono(3 + (tipo % 6), 21)} fill="currentColor" /><path d={poligono(3 + (tipo % 6), 10)} fill="var(--carta)" transform="rotate(180 40 40)" /></>}</svg><b>{preso ? nome : '—'}</b></span>
)
function poligono(n: number, r: number) { return 'M' + Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i / n) * 6.2832; return (40 + Math.cos(a) * r).toFixed(1) + ' ' + (40 + Math.sin(a) * r).toFixed(1) }).join('L') + 'Z' }
export const TIPO_MEDAGLIA: Record<string, number> = { [tr('Trio')]: 11, [tr('Basic')]: 0, [tr('Insect')]: 6, [tr('Bolt')]: 12, [tr('Quake')]: 4, [tr('Jet')]: 2, [tr('Freeze@@badge')]: 14, [tr('Legend')]: 15 }
export const Barra = ({ v, max, c }: { v: number; max: number; c?: string }) => <span className="barra"><i style={{ width: Math.min(100, (v / max) * 100) + '%', background: c }} /></span>
export const Titolo = ({ children, dx }: { children: ReactNode; dx?: ReactNode }) => <header className="titolo"><h1>{children}</h1>{dx}</header>
