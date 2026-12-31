import { useEffect } from 'react'
import { useView } from '../lib/state'
/** A small plate at the bottom of the screen: confirms what has happened and, if useful, lets you go back. */
export function ShortNotice() {
  const a = useView(v => v.notice)
  useEffect(() => { if (!a) return; const t = setTimeout(() => { if (useView.getState().notice === a) useView.getState().goTo({ notice: null }) }, a.action ? 12000 : 4500); return () => clearTimeout(t) }, [a])
  return <div className="short" role="status" aria-live="polite">{a && <div className="plate" key={a.text}><span>{a.text}</span>{a.action && <button onClick={() => { useView.getState().goTo({ notice: null }); a.action!.act() }}>{a.action.name}</button>}</div>}</div>
}
