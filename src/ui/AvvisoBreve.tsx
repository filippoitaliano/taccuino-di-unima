import { useEffect } from 'react'
import { useVista } from '../lib/stato'
/** Targhetta in fondo allo schermo: conferma ciò che è successo e, se serve, permette di tornare indietro. */
export function AvvisoBreve() {
  const a = useVista(v => v.avviso)
  useEffect(() => { if (!a) return; const t = setTimeout(() => { if (useVista.getState().avviso === a) useVista.getState().vai({ avviso: null }) }, a.azione ? 12000 : 4500); return () => clearTimeout(t) }, [a])
  return <div className="breve" role="status" aria-live="polite">{a && <div className="targa" key={a.testo}><span>{a.testo}</span>{a.azione && <button onClick={() => { useVista.getState().vai({ avviso: null }); a.azione!.fai() }}>{a.azione.nome}</button>}</div>}</div>
}
