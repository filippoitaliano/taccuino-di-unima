// La grafica delle lotte: primi piani, parole che saltellano, una sfera che si chiude sulla vittoria. Tutto disegnato qui, coi colori dei tipi.
// Gli sprite sono fatti di pixel: non superano mai tre volte la loro misura, altrimenti si sgranano.
import { tr } from '../i18n'
import { useCallback, useMemo, useRef, useState, type CSSProperties } from 'react'
import { specie } from '../lib/dati'
import { TINTE } from './tinte'
import { Ritratto } from './base'

export type Quadro =
  /** il primo piano di chi sta per colpire */ | { k: 'taglio'; mio: boolean; id: number; nome: string }
  /** l'istante in cui il colpo arriva; `x` e `y` in percentuale */ | { k: 'impatto'; x: number; y: number; tipo: number; parola?: string; ko?: boolean }
  /** la schermata della vittoria */ | { k: 'trionfo'; id: number; nome: string; titolo: string }
type Messo = Quadro & { n: number }
const DURA = { taglio: 950, impatto: 700, trionfo: 2700 }

/** Chi disegna i quadri sopra la scena. `mostra` si risolve quando il quadro se ne va. */
export function useQuadri() {
  const [q, setQ] = useState<Messo[]>([]), n = useRef(0)
  const mostra = useCallback((x: Quadro) => { const m = { ...x, n: ++n.current } as Messo, d = x.k === 'impatto' && x.ko ? 1250 : DURA[x.k]; setQ(v => [...v.filter(o => o.k !== x.k), m]); return new Promise<void>(ok => setTimeout(() => { setQ(v => v.filter(o => o.n !== m.n)); ok() }, d)) }, [])
  return { q, mostra, togli: useCallback(() => setQ([]), []) }
}
const caso = (s: number) => { let x = s * 9301 + 49297; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280 } }
/** Lettere bombate col doppio bordo: entrano una dietro l'altra, con un saltello. */
export const Parola = ({ t, c }: { t: string; c?: string }) => { let i = 0; return <span className="parola" style={{ '--c': c } as CSSProperties}><span className="sr">{t}</span>{t.split(' ').map((p, k) => <span key={k} aria-hidden>{[...p].map((l, j) => <b key={j} data-l={l} style={{ '--i': i++ } as CSSProperties}>{l}</b>)}</span>)}</span> }
/** La sagoma di una sfera, in filigrana. */
export const Sfera = () => <svg className="sfera" viewBox="0 0 100 100" aria-hidden><path d="M3 45a47 47 0 0 1 94 0H66a16.5 16.5 0 0 0-32 0zM3 55a47 47 0 0 0 94 0H66a16.5 16.5 0 0 1-32 0z" /><circle cx="50" cy="50" r="10" /></svg>
/** Linee che corrono verso il punto colpito. */
function Raggi({ x, y, n = 38, dentro = 44 }: { x: number; y: number; n?: number; dentro?: number }) {
  const p = useMemo(() => { const r = caso(n + Math.round(x)), out: string[] = []; for (let i = 0; i < n; i++) { const a = ((i + r() * 0.8) / n) * Math.PI * 2, w = 0.006 + r() * 0.02, q = dentro * (0.8 + r() * 0.9), l = (d: number, b: number) => `${(x * 1.6 + Math.cos(b) * d).toFixed(1)} ${(y + Math.sin(b) * d).toFixed(1)}`; out.push(`M${l(q, a)}L${l(230, a - w)}L${l(230, a + w)}Z`) } return out.join('') }, [x, y, n, dentro])
  return <svg className="spari" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden><path d={p} /></svg>
}
/** Scie di luce che scorrono dietro un primo piano. */
const SCIE = (() => { const r = caso(7); return Array.from({ length: 16 }, () => [r() * 200, r() * 100, 14 + r() * 46, 0.5 + r() * 1.5]) })()
const Scie = () => <svg className="scie" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>{[0, 200].map(d => SCIE.map(([x, y, w, h], i) => <rect key={d + '-' + i} x={x + d} y={y} width={w} height={h} rx={h / 2} />))}</svg>

export function Quadri({ q }: { q: Messo[] }) {
  return <div className="quadri" aria-hidden>{q.map(x => {
    if (x.k === 'taglio') return <div key={x.n} className={'taglio ' + (x.mio ? 'mio' : 'suo')} style={{ '--c': TINTE[specie(x.id).t[0]], '--c2': TINTE[specie(x.id).t[1] ?? specie(x.id).t[0]] } as CSSProperties}><div className="fascia"><Scie /><Sfera /></div><span className="gigante"><Ritratto id={x.id} modo="vivo" /></span><Parola t={x.nome} c={TINTE[specie(x.id).t[0]]} /></div>
    if (x.k === 'impatto') return <div key={x.n} className={'impatto' + (x.ko ? ' ko' : '')} style={{ '--c': TINTE[x.tipo], '--x': x.x + '%', '--y': x.y + '%' } as CSSProperties}>{x.parola && x.parola !== tr('Hit!') && <Raggi x={x.x} y={x.y} />}{x.parola && <Parola t={x.parola} c={TINTE[x.tipo]} />}</div>
    return <div key={x.n} className="trionfo" style={{ '--c': TINTE[specie(x.id).t[0]] } as CSSProperties}><div className="calotta su"><Raggi x={50} y={100} n={26} dentro={0} /><Parola t={x.titolo} c={TINTE[specie(x.id).t[0]]} /></div><div className="calotta giu"><p>{x.nome}</p></div><div className="cerniera" /><span className="gigante"><Ritratto id={x.id} modo="vivo" /></span></div>
  })}</div>
}
