// The graphics of battles: close-ups, bouncing words, a ball that closes on victory. All drawn here, with the type colours.
// The sprites are made of pixels: they never go beyond three times their size, or they turn grainy.
import { tr } from '../i18n'
import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react'
import { species } from '../lib/gamedata'
import { TINTS } from './tints'
import { Portrait } from './base'

export type Panel =
  /** the close-up of whoever is about to strike */ | { k: 'cut'; mine: boolean; id: number; name: string }
  /** the instant the hit lands; `x` and `y` as percentages */ | { k: 'impact'; x: number; y: number; type: number; word?: string; ko?: boolean }
  /** the victory screen */ | { k: 'triumph'; id: number; name: string; title: string }
type Placed = Panel & { n: number }
const DURATION = { cut: 950, impact: 700, triumph: 2700 }

/** Draws the frames above the scene. `show` resolves when the frame goes away. */
export function usePanels() {
  const [q, setQ] = useState<Placed[]>([]), n = useRef(0)
  const show = useCallback((x: Panel) => { const m = { ...x, n: ++n.current } as Placed, d = x.k === 'impact' && x.ko ? 1250 : DURATION[x.k]; setQ(v => [...v.filter(o => o.k !== x.k), m]); return new Promise<void>(ok => setTimeout(() => { setQ(v => v.filter(o => o.n !== m.n)); ok() }, d)) }, [])
  return { q, show, remove: useCallback(() => setQ([]), []) }
}
const chance = (s: number) => { let x = s * 9301 + 49297; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280 } }
/** Bubbly letters with a double outline: they come in one after the other, with a little hop. */
export const Word = ({ t, c }: { t: string; c?: string }) => { let i = 0; return <span className="word" style={{ '--c': c } as CSSProperties}><span className="srOnly">{t}</span>{t.split(' ').map((p, k) => <span key={k} aria-hidden>{[...p].map((l, j) => <b key={j} data-l={l} style={{ '--i': i++ } as CSSProperties}>{l}</b>)}</span>)}</span> }
/** The outline of a ball, as a watermark. */
export const Orb = () => <svg className="orb" viewBox="0 0 100 100" aria-hidden><path d="M3 45a47 47 0 0 1 94 0H66a16.5 16.5 0 0 0-32 0zM3 55a47 47 0 0 0 94 0H66a16.5 16.5 0 0 1-32 0z" /><circle cx="50" cy="50" r="10" /></svg>
/** Lines racing towards the point that was hit. */
function Rays({ x, y, n = 38, inside = 44 }: { x: number; y: number; n?: number; inside?: number }) {
  const p = useMemo(() => { const r = chance(n + Math.round(x)), out: string[] = []; for (let i = 0; i < n; i++) { const a = ((i + r() * 0.8) / n) * Math.PI * 2, w = 0.006 + r() * 0.02, q = inside * (0.8 + r() * 0.9), l = (d: number, b: number) => `${(x * 1.6 + Math.cos(b) * d).toFixed(1)} ${(y + Math.sin(b) * d).toFixed(1)}`; out.push(`M${l(q, a)}L${l(230, a - w)}L${l(230, a + w)}Z`) } return out.join('') }, [x, y, n, inside])
  return <svg className="vanish" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden><path d={p} /></svg>
}
/** Trails of light flowing behind a close-up. */
const TRAILS = (() => { const r = chance(7); return Array.from({ length: 16 }, () => [r() * 200, r() * 100, 14 + r() * 46, 0.5 + r() * 1.5]) })()
const Trails = () => <svg className="trails" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>{[0, 200].map(d => TRAILS.map(([x, y, w, h], i) => <rect key={d + '-' + i} x={x + d} y={y} width={w} height={h} rx={h / 2} />))}</svg>

export function Tiles({ q }: { q: Placed[] }) {
  return <div className="tiles" aria-hidden>{q.map(x => {
    if (x.k === 'cut') return <div key={x.n} className={'cut ' + (x.mine ? 'mine' : 'foe')} style={{ '--c': TINTS[species(x.id).t[0]], '--c2': TINTS[species(x.id).t[1] ?? species(x.id).t[0]] } as CSSProperties}><div className="band"><Trails /><Orb /></div><span className="giant"><Portrait id={x.id} mode="liveScene" /></span><Word t={x.name} c={TINTS[species(x.id).t[0]]} /></div>
    if (x.k === 'impact') return <div key={x.n} className={'impact' + (x.ko ? ' ko' : '')} style={{ '--c': TINTS[x.type], '--x': x.x + '%', '--y': x.y + '%' } as CSSProperties}>{x.word && x.word !== tr('Hit!') && <Rays x={x.x} y={x.y} />}{x.word && <Word t={x.word} c={TINTS[x.type]} />}</div>
    return <div key={x.n} className="triumph" style={{ '--c': TINTS[species(x.id).t[0]] } as CSSProperties}><div className="skullcap up"><Rays x={50} y={100} n={26} inside={0} /><Word t={x.title} c={TINTS[species(x.id).t[0]]} /></div><div className="skullcap down"><p>{x.name}</p></div><div className="hinge" /><span className="giant"><Portrait id={x.id} mode="liveScene" /></span></div>
  })}</div>
}
