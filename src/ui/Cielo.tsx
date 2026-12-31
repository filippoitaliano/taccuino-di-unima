// Il cielo dell'app: la finestra da cui si scelgono ora, stagione e meteo, e ciò che cade dietro le pagine.
import { tr } from '../i18n'
import { useEffect, useId, useRef } from 'react'
import { tavolozza } from '../lib/atmosfera'
import { useStato, useTempo, useVista } from '../lib/stato'
import { NOMI_METEO, NOMI_MOMENTO, STAGIONI, stagioneDi, type Meteo, type Momento } from '../lib/tempo'
import { suona } from '../lib/suoni'

const VOLTA: Record<Momento, [string, string]> = { mattino: ['#7fbbe4', '#ffd9b4'], giorno: ['#3e9fe0', '#c8ecfa'], sera: ['#4a4596', '#ff9d66'], notte: ['#0a1233', '#33539c'] }
const COLLI = [['#f0a5c0', '#8fc862', '#6daf58'], ['#7cc46c', '#57a95a', '#3b8a4c'], ['#eda74e', '#d5792f', '#a9532b'], ['#f4f9fd', '#cfe0ec', '#a9c3d6']]
const PLUMBEO: Record<Meteo, [string, number]> = { sereno: ['#000', 0], nuvole: ['#a7b6c4', 0.42], pioggia: ['#5f7189', 0.66], temporale: ['#333d55', 0.82], neve: ['#c9d7e5', 0.55], nebbia: ['#d3dbe0', 0.6], sabbia: ['#d2a05a', 0.62] }
/** Una piccola finestra di carta su Unima, con quell'ora, quella stagione e quel tempo. */
export function Finestra({ stagione, momento, meteo }: { stagione: number; momento: Momento; meteo: Meteo }) {
  const u = useId(), [a, b] = VOLTA[momento], [pc, pk] = PLUMBEO[meteo], notte = momento === 'notte', sole = { mattino: [22, 30], giorno: [58, 15], sera: [76, 33], notte: [66, 17] }[momento], buio = notte ? 0.62 : momento === 'sera' ? 0.24 : 0
  return <svg viewBox="0 0 96 60" preserveAspectRatio="xMidYMid slice" className="finestrella" aria-hidden><defs><linearGradient id={u} x2="0" y2="1"><stop stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs><rect width="96" height="60" fill={`url(#${u})`} />
    {notte && [[12, 9], [27, 17], [40, 7], [52, 21], [83, 9], [89, 24], [8, 27]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.7 + (i % 2) * 0.5} fill="#fff" />)}
    {notte ? <path d="M66 9a8.5 8.5 0 1 0 8.6 10.6A7 7 0 0 1 66 9z" fill="#f4f1dc" /> : <circle cx={sole[0]} cy={sole[1]} r="8" fill={momento === 'sera' ? '#ffd39a' : '#fff6d2'} />}
    <rect width="96" height="60" fill={pc} opacity={pk} />
    <path d="M0 41Q17 25 37 37T74 33T96 38V60H0z" fill={COLLI[stagione][0]} /><path d="M0 48Q25 35 49 45T96 42V60H0z" fill={COLLI[stagione][1]} /><path d="M0 55Q29 45 61 53T96 50V60H0z" fill={COLLI[stagione][2]} /><path d="M18 46l5-13 5 13zM76 43l4-11 4 11z" fill={COLLI[stagione][2]} />
    <rect y="25" width="96" height="35" fill="#0a1233" opacity={buio + (meteo === 'temporale' ? 0.25 : 0)} />
    {['nuvole', 'pioggia', 'temporale', 'neve'].includes(meteo) && <g fill={meteo === 'temporale' ? '#5b6680' : notte ? '#7c8fbb' : '#fff'}><path d="M10 22a6 6 0 0 1 9-7 8 8 0 0 1 15 0 6 6 0 0 1 7 7z" /><path d="M52 16a5 5 0 0 1 8-5 7 7 0 0 1 13 1 5 5 0 0 1 6 4z" opacity=".9" /></g>}
    {(meteo === 'pioggia' || meteo === 'temporale') && <path d="M16 27l-3 9M26 27l-3 9M36 27l-3 9M59 21l-3 9M69 21l-3 9M21 40l-2 7M45 32l-3 9M80 27l-3 9" stroke="#e3f0ff" strokeWidth="1.5" strokeLinecap="round" />}
    {meteo === 'temporale' && <path d="M46 14l-7 14h6l-4 13 13-17h-7l6-10z" fill="#ffe36a" />}
    {meteo === 'neve' && [[14, 29], [25, 36], [34, 28], [47, 34], [58, 24], [70, 33], [82, 26], [40, 47], [66, 47], [20, 49]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.7" fill="#fff" />)}
    {meteo === 'nebbia' && <path d="M4 30h52M30 37h62M8 44h48M42 51h50" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".62" />}
    {meteo === 'sabbia' && <path d="M4 22q14-7 28 0t28 0 28 0M12 32q14-7 28 0t28 0 24 0M2 42q14-7 28 0t28 0 30 0" stroke="#fbe2ad" strokeWidth="2.4" strokeLinecap="round" fill="none" />}
  </svg>
}
/** Pannello del cielo: ogni finestra mostra davvero come diventerà l'app. */
export function ScegliCielo() {
  const s = useStato(), { stagione, momento, meteo, ora } = useTempo(), dal3ds = useVista(v => v.dal3ds), chiudi = () => useVista.getState().vai({ cielo: false }), libero = s.stagione === null && s.momento === null && s.meteo === null, box = useRef<HTMLDivElement>(null)
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === tr('Escape')) chiudi() }, g = (e: PointerEvent) => { const x = e.target as Element; if (!box.current?.contains(x) && !x.closest?.('.apri-cielo')) chiudi() }; addEventListener('keydown', f); addEventListener('pointerdown', g); return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', g) } }, [])
  const Fila = <T,>({ nome, voci, v, f, d }: { nome: string; voci: [T, string][]; v: T; f: (x: T) => void; d: (x: T) => { stagione: number; momento: Momento; meteo: Meteo } }) => <fieldset key={nome}><legend>{nome}</legend><div className="finestre">{voci.map(([x, n]) => <button key={n} aria-pressed={x === v} className={x === v ? 'si' : ''} onClick={() => { suona.apri(); f(x) }}><Finestra {...d(x)} /><span>{n}</span></button>)}</div></fieldset>
  const qui = { stagione, momento, meteo }
  return <div className="scegli-cielo" ref={box} role="dialog" aria-label={tr('The app’s sky')}>
    {Fila({ nome: tr('Time'), voci: Object.entries(NOMI_MOMENTO) as [Momento, string][], v: momento, f: x => s.set({ momento: x }), d: x => ({ ...qui, momento: x }) })}
    {Fila({ nome: tr('Season'), voci: STAGIONI.map((n, i) => [i, n] as [number, string]), v: stagione, f: x => s.set({ stagione: x }), d: x => ({ ...qui, stagione: x }) })}
    {Fila({ nome: tr('Weather'), voci: (Object.entries(NOMI_METEO) as [Meteo, string][]).map(([k, n]) => [k, k === 'sabbia' ? tr('Sand') : n]), v: meteo, f: x => s.set({ meteo: x }), d: x => ({ ...qui, meteo: x }) })}
    <div className="scelte strette"><button className={libero ? 'si' : 'primario'} aria-pressed={libero} onClick={() => { suona.fermata(); s.set({ stagione: null, momento: null, meteo: null }) }}>{libero ? (dal3ds ? tr('Follows the 3DS') : tr('Follows the clock')) : dal3ds ? tr('Back to the 3DS') : tr('Back to the clock')}</button><button onClick={chiudi}>{tr('Close')}</button></div>
    <p className="nota">{dal3ds ? tr('Time and season are those of your 3DS') : tr('With the clock, the season changes every month, as in the game')}{tr(': right now it’s ')}{STAGIONI[stagioneDi(ora)].toLowerCase()}{tr('. The weather, though, is made up by the notebook, based on the place; only the desert sand is real.')}</p></div>
}

/** Ciò che cade o vola dietro le pagine del pannello. */
export function Aria() {
  const tela = useRef<HTMLCanvasElement>(null), { stagione, momento, meteo } = useTempo(), calmo = useStato(s => s.calmo), tema = useStato(s => s.tema), fermo = useVista(v => !!v.vivo || !!v.cinema)
  const { scuro } = tavolozza(stagione, momento, meteo, tema)
  useEffect(() => {
    const c = tela.current; if (!c || calmo || fermo) return
    const x = c.getContext('2d')!; let w = 0, h = 0, raf = 0, t0 = 0; const d = Math.min(2, devicePixelRatio || 1)
    const mis = () => { const b = c.parentElement!.getBoundingClientRect(); w = b.width; h = b.height; c.width = w * d; c.height = h * d }; mis(); const ro = new ResizeObserver(mis); ro.observe(c.parentElement!)
    const notte = momento === 'notte' || momento === 'sera', tipo = meteo === 'pioggia' || meteo === 'temporale' ? 'pioggia' : meteo === 'neve' ? 'neve' : meteo === 'sabbia' ? 'sabbia' : meteo === 'nebbia' ? 'nulla' : stagione === 1 && notte ? 'lucciole' : ['petali', 'pollini', 'foglie', 'fiocchi'][stagione], n = Math.round(({ pioggia: 90, neve: 70, sabbia: 60, lucciole: 26, petali: 22, pollini: 34, foglie: 16, fiocchi: 26, nulla: 0 } as Record<string, number>)[tipo] * Math.min(1.5, (w * h) / 420000 + 0.3))
    const q = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random() * 0.8, f: Math.random() * 6.28, g: Math.random() })), stelle = momento === 'notte' && ['sereno', 'nuvole'].includes(meteo) ? Array.from({ length: 60 }, () => [Math.random(), Math.random() ** 1.6, Math.random()]) : []
    const col = { pioggia: scuro ? '#a9c8ee' : '#4f7faf', neve: scuro ? '#ffffff' : '#9dbdd8', fiocchi: scuro ? '#ffffff' : '#9dbdd8', sabbia: scuro ? '#e6bd78' : '#c08a35', lucciole: '#ffe66b', petali: scuro ? '#f29abb' : '#ee86ad', pollini: scuro ? '#d9e89a' : '#b6c24a', foglie: scuro ? '#ef8f45' : '#dd6f27', nulla: '' }[tipo]!
    const giro = (ora: number) => {
      raf = requestAnimationFrame(giro); if (document.hidden || ora - t0 < 30) return; const dt = Math.min(0.06, (ora - t0) / 1000), t = ora / 1000; t0 = ora
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineCap = 'round'
      for (const [a, b, s] of stelle) { x.globalAlpha = (0.3 + 0.4 * Math.sin(t * (0.6 + s) + s * 40)) * (1 - b); x.fillStyle = '#fff'; x.beginPath(); x.arc(a * w, b * h, 0.7 + s, 0, 7); x.fill() }
      x.fillStyle = x.strokeStyle = col
      for (const p of q) {
        const X = p.x * w, Y = p.y * h
        if (tipo === 'pioggia') { p.y += dt * p.v * 1.5; p.x -= dt * 0.09; x.globalAlpha = 0.14 + p.g * 0.16; x.lineWidth = 1.3; x.beginPath(); x.moveTo(X, Y); x.lineTo(X - 3.4, Y + 17 + p.g * 14); x.stroke() }
        else if (tipo === 'sabbia') { p.x += dt * p.v * 0.8; x.globalAlpha = 0.16 + p.g * 0.14; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 16 + p.g * 24, Y + Math.sin(t + p.f) * 2); x.stroke() }
        else if (tipo === 'neve' || tipo === 'fiocchi' || tipo === 'pollini') { p.y += dt * p.v * (tipo === 'pollini' ? -0.03 : 0.085); p.x += Math.sin(t * 0.8 + p.f) * dt * 0.02; x.globalAlpha = 0.34 + p.g * 0.36; x.beginPath(); x.arc(X, Y, (tipo === 'pollini' ? 1 : 1.5) + p.g * 1.7, 0, 7); x.fill() }
        else if (tipo === 'lucciole') { p.x += Math.sin(t * 0.7 + p.f) * dt * 0.03; p.y += Math.cos(t * 0.5 + p.f * 2) * dt * 0.025; const a = Math.max(0, Math.sin(t * 1.4 + p.f)); x.globalAlpha = a * 0.2; x.beginPath(); x.arc(X, Y, 8, 0, 7); x.fill(); x.globalAlpha = a * 0.75; x.beginPath(); x.arc(X, Y, 1.7, 0, 7); x.fill() }
        else { p.y += dt * p.v * 0.062; p.x += (Math.sin(t * 0.9 + p.f) * 0.03 + 0.012) * dt; x.save(); x.translate(X, Y); x.rotate(p.f + t * (0.4 + p.g)); x.globalAlpha = 0.3 + p.g * 0.25; x.beginPath(); const r = tipo === 'foglie' ? 7 + p.g * 4 : 4.5 + p.g * 3; x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * 0.75 * Math.cos(t * 1.3 + p.f), r, 0); x.quadraticCurveTo(0, r * 0.6, -r, 0); x.fill(); x.restore() }
        if (p.y > 1.04) { p.y = -0.05; p.x = Math.random() } if (p.y < -0.06) p.y = 1.03; if (p.x > 1.05) p.x = -0.05; if (p.x < -0.06) p.x = 1.04
      }
    }
    raf = requestAnimationFrame(giro); return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [stagione, momento, meteo, calmo, scuro, fermo])
  return <canvas className="aria" ref={tela} aria-hidden />
}
