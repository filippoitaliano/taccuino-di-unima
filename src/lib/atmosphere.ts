// The atmosphere: season, time and weather become a palette that tints the whole app.
// Colours are born in OKLCH and the lightness of texts is corrected until the contrast is enough.
import type { Weather, Daytime } from './time'
type LCH = [number, number, number]
const lin = ([L, C, H]: LCH) => { const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s] }
export function hex(c: LCH): string { let [L, C, H] = c, r = lin([L, C, H]); while (C > 0.002 && r.some(x => x < -0.0005 || x > 1.0005)) { C *= 0.94; r = lin([L, C, H]) } return '#' + r.map(x => { const v = Math.min(1, Math.max(0, x)), s = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; return Math.round(s * 255).toString(16).padStart(2, '0') }).join('') }
const glowLight = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0)
export const contrast = (a: string, b: string) => { const x = glowLight(a), y = glowLight(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
/** Shifts the lightness until the colour is readable on all the given backgrounds. */
function readable(c: LCH, backdrops: string[], min: number, heading: 1 | -1): string { let [L] = c, h = hex(c); while (backdrops.some(s => contrast(h, s) < min) && L > 0.02 && L < 0.99) { L += heading * 0.012; h = hex([L, c[1], c[2]]) } return h }
/** Sum of tints: each one is a vector in the colour plane. */
const sum = (...v: [number, number][]): [number, number] => { let a = 0, b = 0; for (const [C, H] of v) { a += C * Math.cos((H * Math.PI) / 180); b += C * Math.sin((H * Math.PI) / 180) } return [Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360] }

const HOUR: Record<Daytime, { L: number; t: [number, number]; dark: boolean }> = { morning: { L: 0.968, t: [0.024, 62], dark: false }, day: { L: 0.988, t: [0.004, 220], dark: false }, evening: { L: 0.27, t: [0.066, 338], dark: true }, night: { L: 0.21, t: [0.04, 266], dark: true } }
const TINT = [350, 138, 68, 236], ACTION = [358, 252, 44, 224], ACCENT = [2, 146, 48, 238]
const SKY: Record<Daytime, LCH> = { morning: [0.9, 0.06, 60], day: [0.87, 0.075, 225], evening: [0.72, 0.13, 45], night: [0.27, 0.07, 268] }
export interface Palette { dark: boolean; css: Record<string, string> }
const memo = new Map<string, Palette>()
export function palette(season: number, daytime: Daytime, weather: Weather, theme: 'auto' | 'light' | 'dark' = 'auto'): Palette {
  const k = [season, daytime, weather, theme].join(), already = memo.get(k); if (already) return already
  const o = HOUR[daytime], dark = theme === 'auto' ? o.dark || weather === 'storm' : theme === 'dark'
  let L = dark ? (o.dark ? o.L : weather === 'storm' ? 0.31 : 0.24) : o.dark || weather === 'storm' ? 0.955 : o.L
  let [C, H] = sum(o.dark === dark ? o.t : [dark ? 0.03 : 0.018, o.t[1]], [dark ? 0.017 : 0.013, TINT[season]])
  if (weather === 'clouds') { C *= 0.7; L -= dark ? 0 : 0.012 }
  if (weather === 'rain') { [C, H] = sum([C * 0.6, H], [dark ? 0.022 : 0.017, 244]); L -= dark ? 0.012 : 0.036 }
  if (weather === 'storm') { [C, H] = sum([C * 0.5, H], [dark ? 0.034 : 0.018, 258]); L -= dark ? 0.008 : 0.02 }
  if (weather === 'snow') { [C, H] = sum([C * 0.45, H], [dark ? 0.02 : 0.01, 236]); L += dark ? 0.025 : 0.006 }
  if (weather === 'fog') { C *= 0.42; L += dark ? 0.04 : -0.028 }
  if (weather === 'sand') { [C, H] = sum([C, H], [dark ? 0.036 : 0.042, 78]); L -= dark ? 0 : 0.022 }
  L = Math.min(0.995, L); const v = dark ? 1 : -1, card = hex([L, C, H]), card2 = hex([L + (dark ? 0.052 : -0.034), C * 1.25, H]), rowOf = hex([L + (dark ? 0.12 : -0.085), C * 1.35, H]), up = [card, card2]
  const action = readable(dark ? [0.79, 0.125, ACTION[season]] : [0.53, 0.19, ACTION[season]], [...up, ...(dark ? [] : ['#ffffff'])], 4.6, v), inscription = dark ? hex([0.17, 0.03, H]) : '#ffffff'
  const well = hex(dark ? [0.36, 0.075, 250] : [0.925, 0.04, 245]), bad = hex(dark ? [0.34, 0.08, 26] : [0.915, 0.048, 28]), gr = weather === 'storm' ? 0.8 : { clear: 0, clouds: 0.4, rain: 0.62, snow: 0.4, fog: 0.5, sand: 0 }[weather], c = SKY[daytime]
  const css: Record<string, string> = {
    '--paper': card, '--paper2': card2, '--rule': rowOf, '--fog': hex([L + (dark ? 0.17 : -0.115), C * 1.3, H]),
    '--ink': readable(dark ? [0.955, 0.014, H] : [0.2, 0.03, H], up, 10, v), '--faint': readable(dark ? [0.78, 0.03, H] : [0.47, 0.03, H], up, 4.7, v),
    '--action': action, '--on-action': inscription, '--thread': readable(dark ? [0.7, 0.18, 28] : [0.58, 0.21, 28], [card], 3.2, v),
    '--signboard': hex([dark ? 0.15 : 0.2, Math.min(0.045, C * 1.1 + 0.012), sum([C, H], [0.02, TINT[season]])[1]]), '--season': readable([0.56, 0.165, ACCENT[season]], ['#ffffff'], 4.6, -1),
    '--well': well, '--bad': bad, '--well-t': readable(dark ? [0.92, 0.05, 245] : [0.42, 0.13, 255], [well], 5, v), '--bad-t': readable(dark ? [0.92, 0.05, 28] : [0.43, 0.15, 28], [bad], 5, v),
    '--sky': weather === 'sand' ? hex([daytime === 'night' ? 0.32 : 0.82, 0.075, 78]) : hex([c[0] * (1 - gr * 0.2), c[1] * (1 - gr * 0.75), c[2]]),
  }
  const t = { dark: dark, css }; memo.set(k, t); return t
}
