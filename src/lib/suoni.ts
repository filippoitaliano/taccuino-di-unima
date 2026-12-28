// Musica e suoni generati dal browser: composizione originale, nessun file audio.
import type { Meteo, Momento } from './tempo'
let ctx: AudioContext | null = null, out: GainNode, eco: DelayNode, timer = 0, passo = 0, prossimo = 0, stagione = 0, momento: Momento = 'giorno', meteo: Meteo = 'sereno', attivo = false
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12)
// una progressione e una scala per stagione (note MIDI)
const ACCORDI = [
  [[60, 64, 67, 71], [57, 60, 64, 69], [65, 69, 72, 76], [55, 62, 67, 71]],
  [[62, 66, 69, 73], [59, 62, 66, 71], [67, 71, 74, 78], [57, 64, 69, 73]],
  [[57, 60, 64, 71], [53, 57, 60, 67], [60, 64, 67, 74], [55, 59, 62, 69]],
  [[59, 62, 66, 73], [55, 59, 62, 69], [62, 66, 69, 76], [57, 61, 64, 71]],
]
function prepara() {
  if (ctx) return
  ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination)
  eco = ctx.createDelay(1); eco.delayTime.value = 0.42; const g = ctx.createGain(); g.gain.value = 0.36; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1900
  eco.connect(f); f.connect(g); g.connect(eco); g.connect(out)
}
function nota(f: number, t: number, d: number, v: number, tipo: OscillatorType = 'triangle', att = 0.01, sece = false) {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g); g.connect(out); if (!sece) g.connect(eco); o.start(t); o.stop(t + d + 0.05)
}
let brusio: AudioBuffer | null = null
function fruscia() { if (!brusio) { brusio = ctx!.createBuffer(1, ctx!.sampleRate * 2, ctx!.sampleRate); const d = brusio.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 } return brusio }
/** Un soffio di rumore filtrato: foglie, lanci, colpi, tuoni. */
function soffio(t: number, d: number, v: number, f: number, att: number) {
  const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = fruscia(); s.loop = true; b.type = f < 300 ? 'lowpass' : 'bandpass'; b.frequency.value = f; b.Q.value = 0.8
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.05)
}
function batti() {
  if (!ctx || !attivo) return
  const lento = (momento === 'notte' ? 0.4 : momento === 'sera' ? 0.34 : 0.29) * ({ pioggia: 1.12, neve: 1.16, nebbia: 1.2, temporale: 1.05 } as Partial<Record<Meteo, number>>)[meteo]! || (momento === 'notte' ? 0.4 : momento === 'sera' ? 0.34 : 0.29)
  while (prossimo < ctx.currentTime + 0.3) {
    const a = ACCORDI[stagione][Math.floor(passo / 16) % 4], p = passo % 16, t = prossimo
    if (p === 0) { a.forEach(n => nota(hz(n - 12), t, lento * 17, 0.035, 'sine', 1.1)); nota(hz(a[0] - 24), t, lento * 9, 0.09, 'triangle', 0.04, true) }
    const fitta = momento === 'notte' ? 0.3 : momento === 'sera' ? 0.42 : 0.55
    if ((p % 4 === 0 || Math.random() < fitta) && Math.random() > 0.12) nota(hz(a[[0, 2, 1, 3, 2, 1, 3, 0][p % 8]] + (Math.random() < 0.28 ? 24 : 12)), t, 0.9, 0.032 + (p % 4 === 0 ? 0.018 : 0))
    if (momento !== 'notte' && p % 8 === 4) nota(hz(a[1] - 12), t, 0.25, 0.04, 'sine', 0.005, true)
    natura(t); prossimo += lento; passo++
  }
}
export function musica(on: boolean) {
  if (on === attivo) return
  attivo = on
  if (on) { prepara(); void ctx!.resume(); fondo(); prossimo = ctx!.currentTime + 0.1; out.gain.linearRampToValueAtTime(0.85, ctx!.currentTime + 1.2); timer = window.setInterval(batti, 90) }
  else if (ctx) { out.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5); clearInterval(timer) }
}
export function atmosfera(s: number, m: Momento, w: Meteo) { stagione = s; momento = m; meteo = w; if (attivo) fondo() }
// il fondo: pioggia o vento continui, uccellini all'alba, grilli nelle notti calde
let letto: { g: GainNode; f: BiquadFilterNode } | null = null
function fondo() {
  if (!ctx) return
  if (!letto) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = fruscia(); s.loop = true; f.type = 'bandpass'; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(); letto = { g, f } }
  const [v, f, q] = ({ sereno: [0, 500, 0.5], nuvole: [0.012, 380, 0.7], pioggia: [0.085, 2600, 0.35], temporale: [0.13, 1900, 0.3], neve: [0.022, 460, 1.4], nebbia: [0.014, 260, 1], sabbia: [0.075, 720, 0.8] } as const)[meteo], t = ctx.currentTime
  letto.g.gain.linearRampToValueAtTime(v, t + 1.5); letto.f.frequency.linearRampToValueAtTime(f, t + 1.5); letto.f.Q.value = q
}
function natura(t: number) {
  if (meteo !== 'sereno' && meteo !== 'nuvole') return
  if (momento === 'mattino' && stagione !== 3 && Math.random() < 0.05) { const b = 2300 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 3; i++) nota(b * (1 + (i % 2) * 0.18), t + i * 0.09, 0.08, 0.018, 'sine', 0.01) }
  if (momento === 'notte' && stagione === 1 && Math.random() < 0.09) for (let i = 0; i < 3; i++) nota(4300, t + i * 0.055, 0.04, 0.009, 'square', 0.005, true)
}
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : attivo ? ctx.resume() : null) })
export const suona = {
  tic: () => { if (attivo && ctx) nota(1250, ctx.currentTime, 0.05, 0.05, 'square', 0.002, true) },
  apri: () => { if (attivo && ctx) [72, 79].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.06, 0.25, 0.06)) },
  foglio: () => { if (attivo && ctx) [76, 81, 83, 88].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.09, 0.7, 0.07)) },
  fermata: () => { if (attivo && ctx) [60, 67, 72, 76, 79, 84].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.11, 1.4, 0.09)) },
  tuono: () => { if (attivo && ctx) soffio(ctx.currentTime, 2.6, 0.5, 90, 0.05) },
  fruscio: () => { if (attivo && ctx) for (let i = 0; i < 4; i++) soffio(ctx.currentTime + i * 0.09, 0.14, 0.07, 3600 + i * 500, 0.02) },
  balzo: () => { if (attivo && ctx) [67, 74, 79].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.05, 0.3, 0.08, 'square', 0.004)) },
  colpo: () => { if (attivo && ctx) { soffio(ctx.currentTime, 0.22, 0.3, 700, 0.004); nota(120, ctx.currentTime, 0.2, 0.16, 'square', 0.003, true) } },
  schianto: () => { if (attivo && ctx) { const t = ctx.currentTime; soffio(t, 0.5, 0.42, 420, 0.003); nota(70, t, 0.42, 0.24, 'square', 0.003, true); nota(140, t + 0.03, 0.16, 0.12, 'sawtooth', 0.003, true) } },
  taglio: () => { if (attivo && ctx) { const t = ctx.currentTime; soffio(t, 0.24, 0.2, 2600, 0.09); [57, 64, 69, 76].forEach((n, i) => nota(hz(n), t + 0.08 + i * 0.03, 0.42, 0.06, 'sawtooth', 0.004)) } },
  lancia: () => { if (attivo && ctx) soffio(ctx.currentTime, 0.5, 0.1, 1800, 0.12) },
  dentro: () => { if (attivo && ctx) [88, 84, 79, 72].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.05, 0.22, 0.07)) },
  scossa: () => { if (attivo && ctx) { nota(420, ctx.currentTime, 0.07, 0.1, 'square', 0.002, true); nota(300, ctx.currentTime + 0.12, 0.07, 0.08, 'square', 0.002, true) } },
  preso: () => { if (attivo && ctx) [72, 76, 79, 84, 83, 84, 88].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.1, 0.6, 0.09)) },
  fuori: () => { if (attivo && ctx) [60, 66, 72].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.05, 0.2, 0.08, 'sawtooth', 0.004, true)) },
  posa: (i = 0) => { if (attivo && ctx) nota(hz([64, 67, 71, 74, 78, 81][i % 6]), ctx.currentTime, 0.3, 0.07) },
  cura: () => { if (attivo && ctx) { const t = ctx.currentTime; [57, 64, 69, 73].forEach((n, i) => nota(hz(n), t + i * 0.04, 2.3, 0.035)); for (let i = 0; i < 10; i++) nota(hz([85, 88, 93][i % 3]), t + 0.15 + i * 0.22, 0.2, 0.028) } },
  guariti: () => { if (attivo && ctx) [69, 73, 76, 81, 85].forEach((n, i) => nota(hz(n), ctx!.currentTime + [0, 0.1, 0.2, 0.36, 0.5][i], 0.8, 0.075)) },
  porta: () => { if (attivo && ctx) { soffio(ctx.currentTime, 0.35, 0.05, 1200, 0.08); [76, 83].forEach((n, i) => nota(hz(n), ctx!.currentTime + 0.12 + i * 0.13, 0.5, 0.05)) } },
  treno: () => { if (attivo && ctx) { soffio(ctx.currentTime, 2.4, 0.2, 260, 0.9); for (let i = 0; i < 7; i++) nota(95, ctx.currentTime + i * (0.16 + i * 0.03), 0.06, 0.05, 'square', 0.002, true) } },
  ciao: () => { if (attivo && ctx) [79, 76, 84].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.085, 0.24, 0.05)) },
  no: () => { if (attivo && ctx) nota(170, ctx.currentTime, 0.18, 0.09, 'sawtooth', 0.004, true) },
}
export const alto = () => attivo
