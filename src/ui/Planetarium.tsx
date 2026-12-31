// The planetarium: the vault of Unova in full screen. Drag the sky, tap a star, read.
import { tr } from '../i18n'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Sky, type Label } from '../world/sky'
import { CATEGORIES, ENTRIES, voice, type Category } from '../data/encyclopedia'
import { SKY, complete, light } from '../lib/lore'
import { urlBack } from '../lib/images'
import { useM, useJournal, useSky, useView } from '../lib/state'
import { play } from '../lib/sounds'
import { Page } from '../sections/Encyclopedia'

const SEASON_TINTS = ['#d9527f', '#2f9be0', '#d07a2c', '#8fb4dc']
export default function Planetarium() {
  const canvas = useRef<HTMLCanvasElement>(null), sheet = useRef<HTMLElement>(null), et = useRef<HTMLDivElement>(null), [c, setC] = useState<Sky | null>(null), [without, setWithout] = useState(false), [id, setId] = useState<string | null>(null), [said, setSaid] = useState(''), [here, setHere] = useState<Category>('rules')
  const m = useM(), readOnes = useJournal(s => s.entries), calm = useJournal(s => s.calm), network = useJournal(s => s.images), friendly = useJournal(s => s.team[0]?.id), goTo = useView(v => v.goTo), { season } = useSky(), state = useMemo(() => new Map(ENTRIES.map(v => [v.id, light(v, m, readOnes)])), [m, readOnes])
  const close = useCallback(() => { play.tick(); goTo({ planetarium: false }) }, [goTo])
  useEffect(() => { let w: Sky; try { w = new Sky(canvas.current!, calm, SEASON_TINTS[season]) } catch { setWithout(true); return } const ro = new ResizeObserver(() => w.measure()); ro.observe(canvas.current!.parentElement!); setC(w); if (import.meta.env.DEV) Object.assign(window, { __sky: w }); return () => { ro.disconnect(); w.close() } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { c?.refresh(state, new Set(SKY.map(x => x.c).filter(x => complete(x, readOnes)))) }, [c, state, readOnes])
  // at first the gaze rises from the valley to the figure with the most stars still to light
  useEffect(() => { if (!c) return; const from = SKY.map(q => ({ c: q.c, n: q.stars.filter(s => state.get(s.v.id) === 'isOpen').length })).sort((a, b) => b.n - a.n)[0].c; setHere(from); const t = setTimeout(() => c.watch({ c: from }), calm ? 0 : 650); return () => clearTimeout(t) }, [c]) // eslint-disable-line react-hooks/exhaustive-deps
  const open = useCallback((x: string) => { play.tick(); setSaid(''); setId(x); setHere(voice(x)!.c) }, [])
  useEffect(() => {
    if (!c) return; c.choiceId = id; const f = sheet.current, wide = innerWidth >= 900; c.hiddenPart = !id || !f ? [0, wide ? 110 : 150] : wide ? [f.offsetWidth + 18, 0] : [0, f.offsetHeight]; if (id) { c.watch({ id }); f?.scrollTo(0, 0) }
  }, [c, id])
  useEffect(() => { if (!c) return; c.onTap = (x, l) => { if (!x) { setId(null); setSaid(''); return } if (l === 'covered') { play.no(); setSaid(tr('This star lights up further along the journey.')); return } open(x) } }, [c, open])
  useEffect(() => {
    if (!c) return; const box = et.current!, names = new Map<string, HTMLElement>(); box.querySelectorAll<HTMLElement>('[data-id]').forEach(e => names.set(e.dataset.id!, e)); const wideOnes = new Map<string, number>()
    const put = (e: HTMLElement, q: Label, up: boolean) => { e.classList.toggle('up', up); if (up) e.style.transform = `translate(-50%,0) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)` }
    c.onLabels = (fig, st) => {
      const caught: number[][] = [], fits = (q: Label, w: number, h: number, dy: number) => { const r = [q.x - w / 2, q.y + dy, q.x + w / 2, q.y + dy + h]; if (caught.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) return false; caught.push(r); return true }, L = (k: string, e: HTMLElement) => { let w = wideOnes.get(k); if (!w) { w = e.offsetWidth; wideOnes.set(k, w) } return w + 10 }
      const seen = new Set<string>(), now = c.inFront(); setHere(now); for (const q of fig) { const e = names.get('f-' + q.id)!; put(e, q, q.up && q.id !== now && fits(q, L(q.id, e), 48, 0)) }
      for (const q of st.slice(0, 26)) { const e = names.get('s-' + q.id)!; if (seen.size < 14 && fits(q, L(q.id, e), 22, 13)) { seen.add(q.id); put(e, q, true) } }
      for (const v of ENTRIES) if (!seen.has(v.id)) names.get('s-' + v.id)!.classList.remove('up')
    }
    return () => { c.onLabels = null }
  }, [c])
  const pass = (p: number) => { const l = SKY.map(x => x.c), n = l[(l.indexOf(c?.inFront() ?? here) + p + l.length) % l.length]; play.tick(); setId(null); setHere(n); c?.watch({ c: n }) }
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (id) setId(null); else close() } else if (id) return; else if (e.key === 'ArrowRight') pass(1); else if (e.key === 'ArrowLeft') pass(-1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  const v = id ? voice(id) : null, myOnes = ENTRIES.filter(x => x.c === here && x.m <= m)
  return <div className={'liveStage planetarium' + (v ? ' reads' : '')} role="dialog" aria-modal="true" aria-label={tr('The planetarium')}>
    <div className="stageBox"><canvas ref={canvas} aria-label={tr('Unova’s sky. Drag to look around, tap a star to read.')} /></div>
    {network && friendly && <img className="spectator" src={urlBack(friendly)} alt="" onError={e => e.currentTarget.remove()} />}
    <div className="names-sky" ref={et} aria-hidden>{SKY.map(q => <div key={q.c} data-id={'f-' + q.c} className={'name-figure' + (complete(q.c, readOnes) ? ' fullOne' : '')}><b>{CATEGORIES[q.c].n}</b><span>{q.stars.filter(s => readOnes.includes(s.v.id)).length}{tr(' of ')}{q.stars.length}</span></div>)}{ENTRIES.map(x => <span key={x.id} data-id={'s-' + x.id} className={readOnes.includes(x.id) ? 'readOne' : ''}>{x.m <= m ? x.t : ''}</span>)}</div>
    <header><div className="plate signboard"><b>{tr('Unova’s sky')}</b><span>{readOnes.length}{tr(' stars lit')}</span></div><div className="controlBar"><button aria-label={tr('Zoom in')} onClick={() => c?.widen(1.3)}>+</button><button aria-label={tr('Zoom out')} onClick={() => c?.widen(1 / 1.3)}>−</button><button aria-label={tr('Close the planetarium')} onClick={close}>×</button></div></header>
    {without && <div className="director"><p>{tr('This device can’t show the planetarium. The same stars are in the Encyclopedia, drawn.')}</p><div className="choices"><button className="primary" onClick={close}>{tr('Back to the Encyclopedia')}</button></div></div>}
    {!without && !v && <div className="director lowOne"><button aria-label={tr('Previous constellation')} onClick={() => pass(-1)}>←</button><div><b>{CATEGORIES[here].n}</b><span aria-live="polite">{said || CATEGORIES[here].d}</span><ul className="srOnly">{myOnes.map(x => <li key={x.id}><button onClick={() => open(x.id)}>{x.t}</button></li>)}</ul></div><button aria-label={tr('Next constellation')} onClick={() => pass(1)}>→</button></div>}
    {v && <aside className="sheet-sky" ref={sheet}><button className="text back" onClick={() => { play.tick(); setId(null) }}>{tr('Back to the sky')}</button><Page v={v} open={open} tall={false} /></aside>}
  </div>
}
