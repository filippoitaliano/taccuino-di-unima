// Il planetario: la volta di Unima a tutto schermo. Si trascina il cielo, si tocca una stella, si legge.
import { tr } from '../i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Cielo, type Etichetta } from '../world/cielo'
import { CATEGORIE, VOCI, voce, type Categoria } from '../data/enciclopedia'
import { CIELO, completa, luce } from '../lib/sapere'
import { urlDietro } from '../lib/immagini'
import { useM, useStato, useTempo, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { Pagina } from '../sezioni/Enciclopedia'

const TINTE_STAGIONE = ['#d9527f', '#2f9be0', '#d07a2c', '#8fb4dc']
export default function Planetario() {
  const tela = useRef<HTMLCanvasElement>(null), foglio = useRef<HTMLElement>(null), et = useRef<HTMLDivElement>(null), [c, setC] = useState<Cielo | null>(null), [senza, setSenza] = useState(false), [id, setId] = useState<string | null>(null), [detto, setDetto] = useState(''), [qui, setQui] = useState<Categoria>('regole')
  const m = useM(), lette = useStato(s => s.voci), calmo = useStato(s => s.calmo), rete = useStato(s => s.immagini), amico = useStato(s => s.squadra[0]?.id), vai = useVista(v => v.vai), { stagione } = useTempo(), stato = useMemo(() => new Map(VOCI.map(v => [v.id, luce(v, m, lette)])), [m, lette])
  const chiudi = useCallback(() => { suona.tic(); vai({ planetario: false }) }, [vai])
  useEffect(() => { let w: Cielo; try { w = new Cielo(tela.current!, calmo, TINTE_STAGIONE[stagione]) } catch { setSenza(true); return } const ro = new ResizeObserver(() => w.misura()); ro.observe(tela.current!.parentElement!); setC(w); if (import.meta.env.DEV) Object.assign(window, { __cielo: w }); return () => { ro.disconnect(); w.chiudi() } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { c?.aggiorna(stato, new Set(CIELO.map(x => x.c).filter(x => completa(x, lette)))) }, [c, stato, lette])
  // all'inizio lo sguardo sale dalla valle alla figura con più stelle da accendere
  useEffect(() => { if (!c) return; const da = CIELO.map(q => ({ c: q.c, n: q.stelle.filter(s => stato.get(s.v.id) === 'aperta').length })).sort((a, b) => b.n - a.n)[0].c; setQui(da); const t = setTimeout(() => c.guarda({ c: da }), calmo ? 0 : 650); return () => clearTimeout(t) }, [c]) // eslint-disable-line react-hooks/exhaustive-deps
  const apri = useCallback((x: string) => { suona.tic(); setDetto(''); setId(x); setQui(voce(x)!.c) }, [])
  useEffect(() => {
    if (!c) return; c.sceltaId = id; const f = foglio.current, largo = innerWidth >= 900; c.coperto = !id || !f ? [0, largo ? 110 : 150] : largo ? [f.offsetWidth + 18, 0] : [0, f.offsetHeight]; if (id) { c.guarda({ id }); f?.scrollTo(0, 0) }
  }, [c, id])
  useEffect(() => { if (!c) return; c.suTocco = (x, l) => { if (!x) { setId(null); setDetto(''); return } if (l === 'coperta') { suona.no(); setDetto(tr('This star lights up further along the journey.')); return } apri(x) } }, [c, apri])
  useEffect(() => {
    if (!c) return; const box = et.current!, nomi = new Map<string, HTMLElement>(); box.querySelectorAll<HTMLElement>('[data-id]').forEach(e => nomi.set(e.dataset.id!, e)); const larghe = new Map<string, number>()
    const metti = (e: HTMLElement, q: Etichetta, su: boolean) => { e.classList.toggle('su', su); if (su) e.style.transform = `translate(-50%,0) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)` }
    c.suEtichette = (fig, st) => {
      const presi: number[][] = [], libero = (q: Etichetta, w: number, h: number, dy: number) => { const r = [q.x - w / 2, q.y + dy, q.x + w / 2, q.y + dy + h]; if (presi.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) return false; presi.push(r); return true }, L = (k: string, e: HTMLElement) => { let w = larghe.get(k); if (!w) { w = e.offsetWidth; larghe.set(k, w) } return w + 10 }
      const visti = new Set<string>(), ora = c.davanti(); setQui(ora); for (const q of fig) { const e = nomi.get('f-' + q.id)!; metti(e, q, q.su && q.id !== ora && libero(q, L(q.id, e), 48, 0)) }
      for (const q of st.slice(0, 26)) { const e = nomi.get('s-' + q.id)!; if (visti.size < 14 && libero(q, L(q.id, e), 22, 13)) { visti.add(q.id); metti(e, q, true) } }
      for (const v of VOCI) if (!visti.has(v.id)) nomi.get('s-' + v.id)!.classList.remove('su')
    }
    return () => { c.suEtichette = null }
  }, [c])
  const passa = (p: number) => { const l = CIELO.map(x => x.c), n = l[(l.indexOf(c?.davanti() ?? qui) + p + l.length) % l.length]; suona.tic(); setId(null); setQui(n); c?.guarda({ c: n }) }
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === tr('Escape')) { if (id) setId(null); else chiudi() } else if (id) return; else if (e.key === 'ArrowRight') passa(1); else if (e.key === 'ArrowLeft') passa(-1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  const v = id ? voce(id) : null, mie = VOCI.filter(x => x.c === qui && x.m <= m)
  return <div className={'dalvivo planetario' + (v ? ' legge' : '')} role="dialog" aria-modal="true" aria-label={tr('The planetarium')}>
    <div className="palco"><canvas ref={tela} aria-label={tr('Unova’s sky. Drag to look around, tap a star to read.')} /></div>
    {rete && amico && <img className="spettatore" src={urlDietro(amico)} alt="" onError={e => e.currentTarget.remove()} />}
    <div className="nomi-cielo" ref={et} aria-hidden>{CIELO.map(q => <div key={q.c} data-id={'f-' + q.c} className={'nome-figura' + (completa(q.c, lette) ? ' piena' : '')}><b>{CATEGORIE[q.c].n}</b><span>{q.stelle.filter(s => lette.includes(s.v.id)).length}{tr(' of ')}{q.stelle.length}</span></div>)}{VOCI.map(x => <span key={x.id} data-id={'s-' + x.id} className={lette.includes(x.id) ? 'letta' : ''}>{x.m <= m ? x.t : ''}</span>)}</div>
    <header><div className="targa insegna"><b>{tr('Unova’s sky')}</b><span>{lette.length}{tr(' stars lit')}</span></div><div className="comandi"><button aria-label={tr('Zoom in')} onClick={() => c?.allarga(1.3)}>+</button><button aria-label={tr('Zoom out')} onClick={() => c?.allarga(1 / 1.3)}>−</button><button aria-label={tr('Close the planetarium')} onClick={chiudi}>×</button></div></header>
    {senza && <div className="regia"><p>{tr('This device can’t show the planetarium. The same stars are in the Encyclopedia, drawn.')}</p><div className="scelte"><button className="primario" onClick={chiudi}>{tr('Back to the Encyclopedia')}</button></div></div>}
    {!senza && !v && <div className="regia bassa"><button aria-label={tr('Previous constellation')} onClick={() => passa(-1)}>←</button><div><b>{CATEGORIE[qui].n}</b><span aria-live="polite">{detto || CATEGORIE[qui].d}</span><ul className="sr">{mie.map(x => <li key={x.id}><button onClick={() => apri(x.id)}>{x.t}</button></li>)}</ul></div><button aria-label={tr('Next constellation')} onClick={() => passa(1)}>→</button></div>}
    {v && <aside className="foglio-cielo" ref={foglio}><button className="testo indietro" onClick={() => { suona.tic(); setId(null) }}>{tr('Back to the sky')}</button><Pagina v={v} apri={apri} alto={false} /></aside>}
  </div>
}
