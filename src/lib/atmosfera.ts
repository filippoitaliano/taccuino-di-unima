// L'atmosfera: stagione, ora e meteo diventano una tavolozza che tinge tutta l'app.
// I colori nascono in OKLCH e la chiarezza dei testi viene corretta finché il contrasto basta.
import type { Meteo, Momento } from './tempo'
type LCH = [number, number, number]
const lin = ([L, C, H]: LCH) => { const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s] }
export function hex(c: LCH): string { let [L, C, H] = c, r = lin([L, C, H]); while (C > 0.002 && r.some(x => x < -0.0005 || x > 1.0005)) { C *= 0.94; r = lin([L, C, H]) } return '#' + r.map(x => { const v = Math.min(1, Math.max(0, x)), s = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; return Math.round(s * 255).toString(16).padStart(2, '0') }).join('') }
const lum = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0)
export const contrasto = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
/** Sposta la chiarezza finché il colore si legge su tutti gli sfondi dati. */
function leggibile(c: LCH, sfondi: string[], min: number, verso: 1 | -1): string { let [L] = c, h = hex(c); while (sfondi.some(s => contrasto(h, s) < min) && L > 0.02 && L < 0.99) { L += verso * 0.012; h = hex([L, c[1], c[2]]) } return h }
/** Somma di tinte: ognuna è un vettore nel piano dei colori. */
const somma = (...v: [number, number][]): [number, number] => { let a = 0, b = 0; for (const [C, H] of v) { a += C * Math.cos((H * Math.PI) / 180); b += C * Math.sin((H * Math.PI) / 180) } return [Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360] }

const ORA: Record<Momento, { L: number; t: [number, number]; scuro: boolean }> = { mattino: { L: 0.968, t: [0.024, 62], scuro: false }, giorno: { L: 0.988, t: [0.004, 220], scuro: false }, sera: { L: 0.27, t: [0.066, 338], scuro: true }, notte: { L: 0.21, t: [0.04, 266], scuro: true } }
const TINTA = [350, 138, 68, 236], AZIONE = [358, 252, 44, 224], ACCENTO = [2, 146, 48, 238]
const CIELO: Record<Momento, LCH> = { mattino: [0.9, 0.06, 60], giorno: [0.87, 0.075, 225], sera: [0.72, 0.13, 45], notte: [0.27, 0.07, 268] }
export interface Tavolozza { scuro: boolean; css: Record<string, string> }
const memo = new Map<string, Tavolozza>()
export function tavolozza(stagione: number, momento: Momento, meteo: Meteo, tema: 'auto' | 'chiaro' | 'scuro' = 'auto'): Tavolozza {
  const k = [stagione, momento, meteo, tema].join(), gia = memo.get(k); if (gia) return gia
  const o = ORA[momento], buio = tema === 'auto' ? o.scuro || meteo === 'temporale' : tema === 'scuro'
  let L = buio ? (o.scuro ? o.L : meteo === 'temporale' ? 0.31 : 0.24) : o.scuro || meteo === 'temporale' ? 0.955 : o.L
  let [C, H] = somma(o.scuro === buio ? o.t : [buio ? 0.03 : 0.018, o.t[1]], [buio ? 0.017 : 0.013, TINTA[stagione]])
  if (meteo === 'nuvole') { C *= 0.7; L -= buio ? 0 : 0.012 }
  if (meteo === 'pioggia') { [C, H] = somma([C * 0.6, H], [buio ? 0.022 : 0.017, 244]); L -= buio ? 0.012 : 0.036 }
  if (meteo === 'temporale') { [C, H] = somma([C * 0.5, H], [buio ? 0.034 : 0.018, 258]); L -= buio ? 0.008 : 0.02 }
  if (meteo === 'neve') { [C, H] = somma([C * 0.45, H], [buio ? 0.02 : 0.01, 236]); L += buio ? 0.025 : 0.006 }
  if (meteo === 'nebbia') { C *= 0.42; L += buio ? 0.04 : -0.028 }
  if (meteo === 'sabbia') { [C, H] = somma([C, H], [buio ? 0.036 : 0.042, 78]); L -= buio ? 0 : 0.022 }
  L = Math.min(0.995, L); const v = buio ? 1 : -1, carta = hex([L, C, H]), carta2 = hex([L + (buio ? 0.052 : -0.034), C * 1.25, H]), riga = hex([L + (buio ? 0.12 : -0.085), C * 1.35, H]), su = [carta, carta2]
  const azione = leggibile(buio ? [0.79, 0.125, AZIONE[stagione]] : [0.53, 0.19, AZIONE[stagione]], [...su, ...(buio ? [] : ['#ffffff'])], 4.6, v), scritta = buio ? hex([0.17, 0.03, H]) : '#ffffff'
  const bene = hex(buio ? [0.36, 0.075, 250] : [0.925, 0.04, 245]), male = hex(buio ? [0.34, 0.08, 26] : [0.915, 0.048, 28]), gr = meteo === 'temporale' ? 0.8 : { sereno: 0, nuvole: 0.4, pioggia: 0.62, neve: 0.4, nebbia: 0.5, sabbia: 0 }[meteo], c = CIELO[momento]
  const css: Record<string, string> = {
    '--carta': carta, '--carta2': carta2, '--riga': riga, '--nebbia': hex([L + (buio ? 0.17 : -0.115), C * 1.3, H]),
    '--inchiostro': leggibile(buio ? [0.955, 0.014, H] : [0.2, 0.03, H], su, 10, v), '--tenue': leggibile(buio ? [0.78, 0.03, H] : [0.47, 0.03, H], su, 4.7, v),
    '--azione': azione, '--su-azione': scritta, '--filo': leggibile(buio ? [0.7, 0.18, 28] : [0.58, 0.21, 28], [carta], 3.2, v),
    '--insegna': hex([buio ? 0.15 : 0.2, Math.min(0.045, C * 1.1 + 0.012), somma([C, H], [0.02, TINTA[stagione]])[1]]), '--stagione': leggibile([0.56, 0.165, ACCENTO[stagione]], ['#ffffff'], 4.6, -1),
    '--bene': bene, '--male': male, '--bene-t': leggibile(buio ? [0.92, 0.05, 245] : [0.42, 0.13, 255], [bene], 5, v), '--male-t': leggibile(buio ? [0.92, 0.05, 28] : [0.43, 0.15, 28], [male], 5, v),
    '--cielo': meteo === 'sabbia' ? hex([momento === 'notte' ? 0.32 : 0.82, 0.075, 78]) : hex([c[0] * (1 - gr * 0.2), c[1] * (1 - gr * 0.75), c[2]]),
  }
  const t = { scuro: buio, css }; memo.set(k, t); return t
}
