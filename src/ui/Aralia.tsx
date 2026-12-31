// La Professoressa Aralia: si affaccia da un angolo, racconta una cosa e se ne va. Il disegno è nostro.
import { tr } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import type { Umore } from '../data/aralia'
import { chiama, conNome, metaDi, parla, useAralia, zitta, type Battuta, type Meta } from '../lib/aralia'
import { useDiretta } from '../lib/diretta'
import { useCoda } from '../lib/eventi'
import { useM, useStato, useVista } from '../lib/stato'
import { suona } from '../lib/suoni'
import { libero, useRegia } from './regista'

const C = { pelle: '#fbd9bb', ombra: '#eebb97', capelli: '#c98f55', scuri: '#a56f3b', chiari: '#e0ad72', linea: '#6d4526', verde: '#3f8f62', camice: '#fdfefe', piega: '#d5dfe8' }
const BOCCHE: Record<Umore, string> = { felice: 'M88 137q12 11 24 0-3 14-12 14t-12-14z', sorpresa: 'M94 138q6-5 12 0 2 13-6 13t-6-13z', pensa: 'M92 142q8-4 15 1', seria: 'M91 142q9 4 18 0' }
const CIGLIA: Record<Umore, [string, string]> = { felice: ['M70 97q9-7 18-2', 'M112 95q9-5 18 2'], sorpresa: ['M69 91q9-8 18-3', 'M113 88q9-5 18 3'], pensa: ['M70 95q9-3 18 1', 'M112 91q9-7 18 0'], seria: ['M71 95q9-2 17 3', 'M112 98q8-5 17-3'] }
/** Busto con quattro espressioni. `parla` muove la bocca. */
export function Busto({ u, parla: voce }: { u: Umore; parla?: boolean }) {
  const occhio = (x: number, s: number) => <g className="occhio-ar" style={{ transformOrigin: `${x}px 115px` }}><ellipse cx={x} cy="115" rx="8.6" ry={u === 'sorpresa' ? 12 : 10.5} fill="#fff" /><ellipse cx={x + (u === 'pensa' ? 2.6 : 0)} cy={u === 'pensa' ? 112 : 116} rx="6" ry="8.4" fill={C.verde} /><ellipse cx={x + (u === 'pensa' ? 2.6 : 0)} cy={u === 'pensa' ? 112 : 117} rx="3" ry="4.8" fill="#143524" /><circle cx={x + 2.4} cy="111.5" r="2.4" fill="#fff" /><path d={`M${x - 10 * s} 112q${8 * s}-${u === 'sorpresa' ? 13 : 10} ${19 * s}-1`} fill="none" stroke={C.linea} strokeWidth="3.4" strokeLinecap="round" /></g>
  return <svg className="busto-ar" viewBox="0 0 200 230" aria-hidden>
    {/* chioma raccolta in alto, larga e morbida */}
    <path d="M52 104C30 84 34 40 64 26c10-20 52-28 72-8 32 6 40 44 26 66 4 10 0 20-8 24z" fill={C.scuri} />
    <path d="M58 88C40 66 48 34 76 30c12-16 44-18 56-2 26 6 30 36 16 54-24-14-62-14-90 6z" fill={C.capelli} /><path d="M66 60c6-18 22-26 42-22M120 34c16 4 24 16 22 32M84 70c4-14 16-20 30-18" fill="none" stroke={C.scuri} strokeWidth="3.4" strokeLinecap="round" /><path d="M72 48c6-9 14-12 22-12" fill="none" stroke={C.chiari} strokeWidth="5" strokeLinecap="round" />
    {/* camice, colletto, maglia */}
    <path d="M30 230c0-34 18-50 48-56h44c30 6 48 22 48 56z" fill={C.camice} /><path d="M78 176l22 40 22-40-8-10H86z" fill="#fff" /><path d="M84 176l16 30 16-30z" fill={C.verde} /><path d="M78 173l-14 10 18 34 18 13-22-57zM122 173l14 10-18 34-18 13 22-57z" fill={C.camice} stroke={C.piega} strokeWidth="2.4" strokeLinejoin="round" /><path d="M48 230c0-14 3-24 9-32M152 230c0-14-3-24-9-32" fill="none" stroke={C.piega} strokeWidth="3" strokeLinecap="round" /><path d="M126 212h22M128 212v18" stroke={C.piega} strokeWidth="2.6" fill="none" /><path d="M134 204v12M140 206v10" stroke="#f0a93a" strokeWidth="4" strokeLinecap="round" />
    <path d="M88 150h24v22q-12 14-24 0z" fill={C.ombra} />
    <g className="testa-ar">
      <ellipse cx="57" cy="119" rx="8" ry="11" fill={C.ombra} /><ellipse cx="143" cy="119" rx="8" ry="11" fill={C.ombra} /><circle cx="56" cy="133" r="4" fill="#d8443c" /><circle cx="144" cy="133" r="4" fill="#d8443c" />
      <path d="M58 104c0-34 84-34 84 0 2 32-14 58-42 58s-44-26-42-58z" fill={C.pelle} /><ellipse cx="71" cy="133" rx="8" ry="4.6" fill="#f49b85" opacity=".55" /><ellipse cx="129" cy="133" rx="8" ry="4.6" fill="#f49b85" opacity=".55" />
      {occhio(80, 1)}{occhio(120, -1)}<path d="M100 122l-2.6 7h4" fill="none" stroke={C.ombra} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {voce ? <path className="bocca-ar" d="M92 139q8 5 16 0-1 11-8 11t-8-11z" fill="#a8423c" /> : <path d={BOCCHE[u]} fill={u === 'felice' || u === 'sorpresa' ? '#a8423c' : 'none'} stroke={u === 'felice' || u === 'sorpresa' ? 'none' : '#a8423c'} strokeWidth="3" strokeLinecap="round" />}
      {/* ciuffo e ciocche ai lati, con i riccioli */}
      <path d="M54 112C48 82 66 62 100 62s52 20 46 50c-4-10-8-16-14-20-8 2-20-2-26-10-8 10-24 14-36 12-8 4-12 10-16 18z" fill={C.capelli} /><path d="M106 82c-6-6-8-12-6-20M70 94c2-10 8-18 16-24" fill="none" stroke={C.scuri} strokeWidth="3" strokeLinecap="round" /><path d="M54 104c-10 14-10 34-2 46 6 8 14 2 10-6-8-12-8-26-2-36zM146 104c10 14 10 34 2 46-6 8-14 2-10-6 8-12 8-26 2-36z" fill={C.capelli} /><path d="M114 72c8 1 14 5 18 10" fill="none" stroke={C.chiari} strokeWidth="4" strokeLinecap="round" />
      {CIGLIA[u].map(p => <path key={p} d={p} fill="none" stroke={C.linea} strokeWidth="3.6" strokeLinecap="round" />)}
    </g>
    {u === 'pensa' && <g><path d="M118 230c4-26 0-44-6-60-2-7 6-10 10-4l10 16c14 4 18 24 16 48z" fill={C.camice} stroke={C.piega} strokeWidth="2.4" /><path d="M110 172c-3-8-2-16 1-18 4-2 6 2 6 8l12 8c6 6 6 18 0 24l-14-2c-4-6-4-14-5-20z" fill={C.pelle} stroke={C.ombra} strokeWidth="2.4" strokeLinejoin="round" /></g>}
    {u === 'sorpresa' && <path d="M168 58l12-12M174 74l16-4M156 46l4-16" stroke="#ffd34d" strokeWidth="5.5" strokeLinecap="round" />}
  </svg>
}
export const NOMI_META: Record<Meta['t'], string> = { voce: tr('Tell me more'), luogo: tr('What’s here'), pokemon: tr('Open the Pokédex') }
export const vaiA = (x: Meta) => useVista.getState().vai(x.t === 'voce' ? { vivo: null, sez: 'enciclopedia', voce: x.id } : x.t === 'luogo' ? { vivo: null, sez: 'luoghi', luogo: x.id } : { vivo: null, sez: 'pokedex', pkmn: x.id as number })

function Fumetto({ b }: { b: Battuta }) {
  const nome = useStato(s => s.nome), calmo = useStato(s => s.calmo), m = useM(), testo = conNome(b.d.t, nome), [n, setN] = useState(calmo ? testo.length : 0), [ferma, setFerma] = useState(false), [via, setVia] = useState(false), finito = n >= testo.length, resta = useRef(10000 + testo.length * 90), meta = metaDi(b, m)
  const esci = (congedata: boolean, f?: () => void) => { if (via) return; setVia(true); setTimeout(() => { zitta(congedata); f?.() }, calmo ? 0 : 260) }
  useEffect(() => suona.ciao(), [])
  useEffect(() => { if (finito) return; const t0 = Date.now() + 350, t = setInterval(() => setN(x => Math.max(x, Math.round((Date.now() - t0) / 17))), 34); // a tempo, non a passi: anche se la mappa pesa, il testo non resta indietro
     return () => clearInterval(t) }, [finito])
  // il tempo per leggere parte quando ha finito di parlare, e si ferma finché ci si sta sopra
  useEffect(() => { if (!finito || ferma || via) return; const t0 = Date.now(), t = setTimeout(() => esci(false), resta.current); return () => { clearTimeout(t); resta.current = Math.max(1800, resta.current - (Date.now() - t0)) } }, [finito, ferma, via]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = (k: KeyboardEvent) => { if (k.key === tr('Escape')) { k.stopImmediatePropagation(); esci(true) } }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true) }) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={'aralia' + (via ? ' via' : '')} onPointerEnter={e => { if (e.pointerType === 'mouse') setFerma(true) }} onPointerLeave={() => setFerma(false)} onFocus={() => setFerma(true)} onBlur={() => setFerma(false)}>
    <div className="fumetto"><b className="chi-parla">{tr('Prof. Juniper')}</b><button className="basta-ar" aria-label={tr('Thanks, that’s enough')} onClick={() => { suona.tic(); esci(true) }}>✕</button>
      <p aria-hidden onClick={() => setN(testo.length)}>{testo.slice(0, n)}<span>{testo.slice(n)}</span></p>
      {meta && <button className="meta-ar" onClick={() => { suona.apri(); esci(false, () => vaiA(meta)) }}>{NOMI_META[meta.t]}</button>}
      {/* la linguetta nasce dal bordo: stesso tratto, nessuna giuntura */}<svg className="coda-ar" viewBox="0 0 36 46" aria-hidden><path d="M-3 1H1.5C1.5 13 13 20 32 21C20 26 6 32 1.5 45H-3Z" fill="#fff" /><path d="M1.5 0C1.5 13 13 20 32 21C20 26 6 32 1.5 46" fill="none" stroke="var(--insegna)" strokeWidth="3" strokeLinejoin="round" /></svg></div>
    <Busto u={b.d.u ?? 'felice'} parla={!finito && !calmo} /></div>
}

/** Aspetta che lo schermo sia tranquillo, poi la lascia parlare. Da ferma resta il suo ritratto, per chiamarla. */
export function Aralia({ dove, telefono }: { dove: string; telefono: boolean }) {
  const ora = useAralia(a => a.ora), nome = useStato(s => s.nome), v = useVista(), lotta = useDiretta(d => !!d.lotta), occupata = useRegia(r => r.occupata || !!r.zona), notizie = useCoda(c => c.grandi.length > 0), coperta = !!(v.cinema || v.vivo || v.carta || v.planetario) || (telefono && v.aperta)
  const pronta = !coperta && !lotta && !occupata && !notizie && !v.avviso && !v.cielo
  useEffect(() => { if (!pronta) return; const t = setInterval(() => { if (libero() && !document.hidden) parla() }, 700); return () => clearInterval(t) }, [pronta])
  // una lotta o una scena la interrompono: ricomincerà con un'altra cosa, più tardi
  useEffect(() => { if (ora && (coperta || lotta)) zitta(false) }, [ora, coperta, lotta])
  return <><div className="sr" role="status">{ora && !coperta ? tr('Professor Juniper: ') + conNome(ora.d.t, nome) : ''}</div>
    {!coperta && !lotta && (ora ? <Fumetto b={ora} key={ora.k + ora.quando} /> : !occupata && <button className="chiama-ar" aria-label={tr('Ask Professor Juniper something')} title={tr('Ask Professor Juniper')} onClick={() => chiama(dove)}><Busto u="felice" /></button>)}</>
}
