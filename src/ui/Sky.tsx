// The sky of the app: the window for choosing time, season and weather, and what falls behind the pages.
import { tr } from '../i18n'
import { useEffect, useId, useRef } from 'react'
import { palette } from '../lib/atmosphere'
import { useJournal, useSky, useView } from '../lib/state'
import { WEATHER_NAMES, DAYTIME_NAMES, SEASONS, seasonOf, type Weather, type Daytime } from '../lib/time'
import { play } from '../lib/sounds'

const VAULT: Record<Daytime, [string, string]> = { morning: ['#7fbbe4', '#ffd9b4'], day: ['#3e9fe0', '#c8ecfa'], evening: ['#4a4596', '#ff9d66'], night: ['#0a1233', '#33539c'] }
const HILLS = [['#f0a5c0', '#8fc862', '#6daf58'], ['#7cc46c', '#57a95a', '#3b8a4c'], ['#eda74e', '#d5792f', '#a9532b'], ['#f4f9fd', '#cfe0ec', '#a9c3d6']]
const LEADEN: Record<Weather, [string, number]> = { clear: ['#000', 0], clouds: ['#a7b6c4', 0.42], rain: ['#5f7189', 0.66], storm: ['#333d55', 0.82], snow: ['#c9d7e5', 0.55], fog: ['#d3dbe0', 0.6], sand: ['#d2a05a', 0.62] }
/** A small paper window on Unova, with that time, that season and that weather. */
export function Window({ season, daytime, weather }: { season: number; daytime: Daytime; weather: Weather }) {
  const u = useId(), [a, b] = VAULT[daytime], [pc, pk] = LEADEN[weather], night = daytime === 'night', sun = { morning: [22, 30], day: [58, 15], evening: [76, 33], night: [66, 17] }[daytime], dark = night ? 0.62 : daytime === 'evening' ? 0.24 : 0
  return <svg viewBox="0 0 96 60" preserveAspectRatio="xMidYMid slice" className="skyWindow" aria-hidden><defs><linearGradient id={u} x2="0" y2="1"><stop stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs><rect width="96" height="60" fill={`url(#${u})`} />
    {night && [[12, 9], [27, 17], [40, 7], [52, 21], [83, 9], [89, 24], [8, 27]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.7 + (i % 2) * 0.5} fill="#fff" />)}
    {night ? <path d="M66 9a8.5 8.5 0 1 0 8.6 10.6A7 7 0 0 1 66 9z" fill="#f4f1dc" /> : <circle cx={sun[0]} cy={sun[1]} r="8" fill={daytime === 'evening' ? '#ffd39a' : '#fff6d2'} />}
    <rect width="96" height="60" fill={pc} opacity={pk} />
    <path d="M0 41Q17 25 37 37T74 33T96 38V60H0z" fill={HILLS[season][0]} /><path d="M0 48Q25 35 49 45T96 42V60H0z" fill={HILLS[season][1]} /><path d="M0 55Q29 45 61 53T96 50V60H0z" fill={HILLS[season][2]} /><path d="M18 46l5-13 5 13zM76 43l4-11 4 11z" fill={HILLS[season][2]} />
    <rect y="25" width="96" height="35" fill="#0a1233" opacity={dark + (weather === 'storm' ? 0.25 : 0)} />
    {['clouds', 'rain', 'storm', 'snow'].includes(weather) && <g fill={weather === 'storm' ? '#5b6680' : night ? '#7c8fbb' : '#fff'}><path d="M10 22a6 6 0 0 1 9-7 8 8 0 0 1 15 0 6 6 0 0 1 7 7z" /><path d="M52 16a5 5 0 0 1 8-5 7 7 0 0 1 13 1 5 5 0 0 1 6 4z" opacity=".9" /></g>}
    {(weather === 'rain' || weather === 'storm') && <path d="M16 27l-3 9M26 27l-3 9M36 27l-3 9M59 21l-3 9M69 21l-3 9M21 40l-2 7M45 32l-3 9M80 27l-3 9" stroke="#e3f0ff" strokeWidth="1.5" strokeLinecap="round" />}
    {weather === 'storm' && <path d="M46 14l-7 14h6l-4 13 13-17h-7l6-10z" fill="#ffe36a" />}
    {weather === 'snow' && [[14, 29], [25, 36], [34, 28], [47, 34], [58, 24], [70, 33], [82, 26], [40, 47], [66, 47], [20, 49]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.7" fill="#fff" />)}
    {weather === 'fog' && <path d="M4 30h52M30 37h62M8 44h48M42 51h50" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".62" />}
    {weather === 'sand' && <path d="M4 22q14-7 28 0t28 0 28 0M12 32q14-7 28 0t28 0 24 0M2 42q14-7 28 0t28 0 30 0" stroke="#fbe2ad" strokeWidth="2.4" strokeLinecap="round" fill="none" />}
  </svg>
}
/** The sky panel: every window really shows what the app will become. */
export function ChooseSky() {
  const s = useJournal(), { season, daytime, weather, now } = useSky(), from3ds = useView(v => v.from3ds), close = () => useView.getState().goTo({ sky: false }), followsClock = s.season === null && s.daytime === null && s.weather === null, box = useRef<HTMLDivElement>(null)
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }, g = (e: PointerEvent) => { const x = e.target as Element; if (!box.current?.contains(x) && !x.closest?.('.open-sky')) close() }; addEventListener('keydown', f); addEventListener('pointerdown', g); return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', g) } }, [])
  const Row = <T,>({ name, entries, v, f, d }: { name: string; entries: [T, string][]; v: T; f: (x: T) => void; d: (x: T) => { season: number; daytime: Daytime; weather: Weather } }) => <fieldset key={name}><legend>{name}</legend><div className="windows">{entries.map(([x, n]) => <button key={n} aria-pressed={x === v} className={x === v ? 'yes' : ''} onClick={() => { play.open(); f(x) }}><Window {...d(x)} /><span>{n}</span></button>)}</div></fieldset>
  const here = { season, daytime, weather }
  return <div className="choose-sky" ref={box} role="dialog" aria-label={tr('The app’s sky')}>
    {Row({ name: tr('Time'), entries: Object.entries(DAYTIME_NAMES) as [Daytime, string][], v: daytime, f: x => s.set({ daytime: x }), d: x => ({ ...here, daytime: x }) })}
    {Row({ name: tr('Season'), entries: SEASONS.map((n, i) => [i, n] as [number, string]), v: season, f: x => s.set({ season: x }), d: x => ({ ...here, season: x }) })}
    {Row({ name: tr('Weather'), entries: (Object.entries(WEATHER_NAMES) as [Weather, string][]).map(([k, n]) => [k, k === 'sand' ? tr('Sand') : n]), v: weather, f: x => s.set({ weather: x }), d: x => ({ ...here, weather: x }) })}
    <div className="choices snug"><button className={followsClock ? 'yes' : 'primary'} aria-pressed={followsClock} onClick={() => { play.stop(); s.set({ season: null, daytime: null, weather: null }) }}>{followsClock ? (from3ds ? tr('Follows the 3DS') : tr('Follows the clock')) : from3ds ? tr('Back to the 3DS') : tr('Back to the clock')}</button><button onClick={close}>{tr('Close')}</button></div>
    <p className="note">{from3ds ? tr('Time and season are those of your 3DS') : tr('With the clock, the season changes every month, as in the game')}{tr(': right now it’s ')}{SEASONS[seasonOf(now)].toLowerCase()}{tr('. The weather, though, is made up by the notebook, based on the place; only the desert sand is real.')}</p></div>
}

/** What falls or flies behind the pages of the panel. */
export function Air() {
  const canvas = useRef<HTMLCanvasElement>(null), { season, daytime, weather } = useSky(), calm = useJournal(s => s.calm), theme = useJournal(s => s.theme), still = useView(v => !!v.liveScene || !!v.cinema)
  const { dark } = palette(season, daytime, weather, theme)
  useEffect(() => {
    const c = canvas.current; if (!c || calm || still) return
    const x = c.getContext('2d')!; let w = 0, h = 0, raf = 0, t0 = 0; const d = Math.min(2, devicePixelRatio || 1)
    const mis = () => { const b = c.parentElement!.getBoundingClientRect(); w = b.width; h = b.height; c.width = w * d; c.height = h * d }; mis(); const ro = new ResizeObserver(mis); ro.observe(c.parentElement!)
    const night = daytime === 'night' || daytime === 'evening', type = weather === 'rain' || weather === 'storm' ? 'rain' : weather === 'snow' ? 'snow' : weather === 'sand' ? 'sand' : weather === 'fog' ? 'nothing' : season === 1 && night ? 'fireflies' : ['petals', 'pollen', 'leaves', 'flakes'][season], n = Math.round(({ rain: 90, snow: 70, sand: 60, fireflies: 26, petals: 22, pollen: 34, leaves: 16, flakes: 26, nothing: 0 } as Record<string, number>)[type] * Math.min(1.5, (w * h) / 420000 + 0.3))
    const q = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random() * 0.8, f: Math.random() * 6.28, g: Math.random() })), stars = daytime === 'night' && ['clear', 'clouds'].includes(weather) ? Array.from({ length: 60 }, () => [Math.random(), Math.random() ** 1.6, Math.random()]) : []
    const col = { rain: dark ? '#a9c8ee' : '#4f7faf', snow: dark ? '#ffffff' : '#9dbdd8', flakes: dark ? '#ffffff' : '#9dbdd8', sand: dark ? '#e6bd78' : '#c08a35', fireflies: '#ffe66b', petals: dark ? '#f29abb' : '#ee86ad', pollen: dark ? '#d9e89a' : '#b6c24a', leaves: dark ? '#ef8f45' : '#dd6f27', nothing: '' }[type]!
    const turn = (now: number) => {
      raf = requestAnimationFrame(turn); if (document.hidden || now - t0 < 30) return; const dt = Math.min(0.06, (now - t0) / 1000), t = now / 1000; t0 = now
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineCap = 'round'
      for (const [a, b, s] of stars) { x.globalAlpha = (0.3 + 0.4 * Math.sin(t * (0.6 + s) + s * 40)) * (1 - b); x.fillStyle = '#fff'; x.beginPath(); x.arc(a * w, b * h, 0.7 + s, 0, 7); x.fill() }
      x.fillStyle = x.strokeStyle = col
      for (const p of q) {
        const X = p.x * w, Y = p.y * h
        if (type === 'rain') { p.y += dt * p.v * 1.5; p.x -= dt * 0.09; x.globalAlpha = 0.14 + p.g * 0.16; x.lineWidth = 1.3; x.beginPath(); x.moveTo(X, Y); x.lineTo(X - 3.4, Y + 17 + p.g * 14); x.stroke() }
        else if (type === 'sand') { p.x += dt * p.v * 0.8; x.globalAlpha = 0.16 + p.g * 0.14; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 16 + p.g * 24, Y + Math.sin(t + p.f) * 2); x.stroke() }
        else if (type === 'snow' || type === 'flakes' || type === 'pollen') { p.y += dt * p.v * (type === 'pollen' ? -0.03 : 0.085); p.x += Math.sin(t * 0.8 + p.f) * dt * 0.02; x.globalAlpha = 0.34 + p.g * 0.36; x.beginPath(); x.arc(X, Y, (type === 'pollen' ? 1 : 1.5) + p.g * 1.7, 0, 7); x.fill() }
        else if (type === 'fireflies') { p.x += Math.sin(t * 0.7 + p.f) * dt * 0.03; p.y += Math.cos(t * 0.5 + p.f * 2) * dt * 0.025; const a = Math.max(0, Math.sin(t * 1.4 + p.f)); x.globalAlpha = a * 0.2; x.beginPath(); x.arc(X, Y, 8, 0, 7); x.fill(); x.globalAlpha = a * 0.75; x.beginPath(); x.arc(X, Y, 1.7, 0, 7); x.fill() }
        else { p.y += dt * p.v * 0.062; p.x += (Math.sin(t * 0.9 + p.f) * 0.03 + 0.012) * dt; x.save(); x.translate(X, Y); x.rotate(p.f + t * (0.4 + p.g)); x.globalAlpha = 0.3 + p.g * 0.25; x.beginPath(); const r = type === 'leaves' ? 7 + p.g * 4 : 4.5 + p.g * 3; x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * 0.75 * Math.cos(t * 1.3 + p.f), r, 0); x.quadraticCurveTo(0, r * 0.6, -r, 0); x.fill(); x.restore() }
        if (p.y > 1.04) { p.y = -0.05; p.x = Math.random() } if (p.y < -0.06) p.y = 1.03; if (p.x > 1.05) p.x = -0.05; if (p.x < -0.06) p.x = 1.04
      }
    }
    raf = requestAnimationFrame(turn); return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [season, daytime, weather, calm, dark, still])
  return <canvas className="air" ref={canvas} aria-hidden />
}
