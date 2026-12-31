import { tr } from '../i18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { species, TYPE_NAMES, visible } from '../lib/gamedata'
import { useM, useJournal } from '../lib/state'
import { TINTS } from './tints'
import { Seal } from './seal'
import { saveMine, urlSprite, urlArtwork, useMine } from '../lib/images'

export { TINTS, Seal }
const CODES = [tr('No@@type'), tr('Fi'), tr('Fl'), tr('Po'), tr('Gd'), tr('Ro'), tr('Bu'), tr('Gh'), tr('St'), tr('Fr'), tr('Wa'), tr('Gs'), tr('El'), tr('Ps'), tr('Ic'), tr('Dr'), tr('Dk')]

/** The type as an underground line badge. */
export const Type = ({ t, only, x }: { t: number; only?: boolean; x?: string }) => (
  <span className={'type' + (only ? ' only' : '')} title={TYPE_NAMES[t]}><i style={{ background: TINTS[t] }} aria-hidden>{CODES[t]}</i>{!only && <b>{TYPE_NAMES[t]}</b>}{only && <span className="srOnly">{TYPE_NAMES[t]}</span>}{x && <em>{x}</em>}</span>
)

/** Portrait of a species: your own image, an online sprite (if on) or else a seal. */
export function Portrait({ id, mode = 'small', hiddenPart, shiny }: { id: number; mode?: 'small' | 'liveScene' | 'tavola'; hiddenPart?: boolean; shiny?: boolean }) {
  const network = useJournal(s => s.images), calm = useJournal(s => s.calm), mine = useMine('p' + id), [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [id, network])
  if (hiddenPart) return <Seal id={id} hiddenPart />
  if (mine) return <img className="portrait mine" src={mine} alt="" />
  if (network && !broken) return <img className={'portrait ' + mode} loading="lazy" src={mode === 'tavola' ? urlArtwork(id) : urlSprite(id, mode === 'liveScene' && !calm, shiny)} alt="" onError={() => setBroken(true)} />
  return <Seal id={id} />
}
/** Button to put your own image in place of the seal. */
export function MyImage({ k, text = tr('Use one of your images') }: { k: string; text?: string }) {
  const ref = useRef<HTMLInputElement>(null), mine = useMine(k), [err, setErr] = useState('')
  return <span className="mine-img"><input ref={ref} id={'img-' + k} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (f.size > 6e6) { setErr(tr('Image too large: 6 MB at most.')); return } setErr(''); saveMine(k, f).catch(() => setErr(tr('I can’t save it on this device.'))) }} />
    <button className="text" onClick={() => ref.current?.click()}>{mine ? tr('Change image') : text}</button>{mine && <button className="text" onClick={() => void saveMine(k, null)}>{tr('Remove')}</button>}{err && <small role="alert">{err}</small>}</span>
}
/** Emblem of a character: initial on a type badge, replaceable with your own image. */
export function Emblem({ k, name, type, big }: { k: string; name: string; type: number; big?: boolean }) {
  const mine = useMine('s-' + k)
  if (mine) return <img className={'emblem' + (big ? ' big' : '')} src={mine} alt="" />
  return <span className={'emblem' + (big ? ' big' : '')} style={{ background: TINTS[type] }} aria-hidden><b>{name.slice(0, name.length < 3 ? 1 : 2)}</b></span>
}
export function Name({ id }: { id: number }) { const m = useM(); return <>{visible(id, m) ? species(id).n : '???'}</> }

/** Covered content: it opens only by holding down, never by mistake. */
export function HiddenPart({ children, text = tr('Covered so as not to spoil the surprise') }: { children: ReactNode; text?: string }) {
  const [ap, setAp] = useState(false), [down, setDown] = useState(false), t = useRef(0)
  const gone = () => { clearTimeout(t.current); setDown(false) }, up = () => { if (ap) return; setDown(true); t.current = window.setTimeout(() => { setAp(true); setDown(false) }, 1100) }
  useEffect(() => () => clearTimeout(t.current), [])
  if (ap) return <>{children}</>
  return <button className={'hiddenPart' + (down ? ' down' : '')} onPointerDown={up} onPointerUp={gone} onPointerLeave={gone} onKeyDown={e => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) up() }} onKeyUp={gone} onContextMenu={e => e.preventDefault()}><span>{text}</span><small>{tr('Hold to reveal')}</small></button>
}
export const Stamp = ({ name, type, caughtIt = true }: { name: string; type: number; caughtIt?: boolean }) => (
  <span className={'stamp' + (caughtIt ? '' : ' emptyTimer')} style={caughtIt ? { color: TINTS[type] } : undefined}><svg viewBox="0 0 80 80" aria-hidden><circle cx="40" cy="40" r="37" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray={caughtIt ? undefined : '4 5'} />{caughtIt && <><circle cx="40" cy="40" r="31" fill="none" stroke="currentColor" strokeWidth="1.2" /><path d={polygon(3 + (type % 6), 21)} fill="currentColor" /><path d={polygon(3 + (type % 6), 10)} fill="var(--paper)" transform="rotate(180 40 40)" /></>}</svg><b>{caughtIt ? name : '—'}</b></span>
)
function polygon(n: number, r: number) { return 'M' + Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i / n) * 6.2832; return (40 + Math.cos(a) * r).toFixed(1) + ' ' + (40 + Math.sin(a) * r).toFixed(1) }).join('L') + 'Z' }
export const MEDAL_KIND: Record<string, number> = { [tr('Trio')]: 11, [tr('Basic')]: 0, [tr('Insect')]: 6, [tr('Bolt')]: 12, [tr('Quake')]: 4, [tr('Jet')]: 2, [tr('Freeze@@badge')]: 14, [tr('Legend')]: 15 }
export const Bar = ({ v, max, c }: { v: number; max: number; c?: string }) => <span className="bar"><i style={{ width: Math.min(100, (v / max) * 100) + '%', background: c }} /></span>
export const Title = ({ children, dx }: { children: ReactNode; dx?: ReactNode }) => <header className="title"><h1>{children}</h1>{dx}</header>
