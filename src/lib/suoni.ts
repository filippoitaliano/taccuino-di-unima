// Musica e suoni generati dal browser: composizione originale, nessun file audio.
import type { Momento } from './tempo'
let ctx: AudioContext | null = null, out: GainNode, eco: DelayNode, timer = 0, passo = 0, prossimo = 0, stagione = 0, momento: Momento = 'giorno', attivo = false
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
function batti() {
  if (!ctx || !attivo) return
  const lento = momento === 'notte' ? 0.4 : momento === 'sera' ? 0.34 : 0.29
  while (prossimo < ctx.currentTime + 0.3) {
    const a = ACCORDI[stagione][Math.floor(passo / 16) % 4], p = passo % 16, t = prossimo
    if (p === 0) { a.forEach(n => nota(hz(n - 12), t, lento * 17, 0.035, 'sine', 1.1)); nota(hz(a[0] - 24), t, lento * 9, 0.09, 'triangle', 0.04, true) }
    const fitta = momento === 'notte' ? 0.3 : momento === 'sera' ? 0.42 : 0.55
    if ((p % 4 === 0 || Math.random() < fitta) && Math.random() > 0.12) nota(hz(a[[0, 2, 1, 3, 2, 1, 3, 0][p % 8]] + (Math.random() < 0.28 ? 24 : 12)), t, 0.9, 0.032 + (p % 4 === 0 ? 0.018 : 0))
    if (momento !== 'notte' && p % 8 === 4) nota(hz(a[1] - 12), t, 0.25, 0.04, 'sine', 0.005, true)
    prossimo += lento; passo++
  }
}
export function musica(on: boolean) {
  if (on === attivo) return
  attivo = on
  if (on) { prepara(); void ctx!.resume(); prossimo = ctx!.currentTime + 0.1; out.gain.linearRampToValueAtTime(0.85, ctx!.currentTime + 1.2); timer = window.setInterval(batti, 90) }
  else if (ctx) { out.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5); clearInterval(timer) }
}
export function atmosfera(s: number, m: Momento) { stagione = s; momento = m }
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : attivo ? ctx.resume() : null) })
export const suona = {
  tic: () => { if (attivo && ctx) nota(1250, ctx.currentTime, 0.05, 0.05, 'square', 0.002, true) },
  apri: () => { if (attivo && ctx) [72, 79].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.06, 0.25, 0.06)) },
  foglio: () => { if (attivo && ctx) [76, 81, 83, 88].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.09, 0.7, 0.07)) },
  fermata: () => { if (attivo && ctx) [60, 67, 72, 76, 79, 84].forEach((n, i) => nota(hz(n), ctx!.currentTime + i * 0.11, 1.4, 0.09)) },
  no: () => { if (attivo && ctx) nota(170, ctx.currentTime, 0.18, 0.09, 'sawtooth', 0.004, true) },
}
export const alto = () => attivo
