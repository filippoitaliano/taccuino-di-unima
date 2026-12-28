// L'inquadratura migliore di un posto: per ogni direzione intorno al bersaglio, trova quanto si può scendere senza che un monte, un palazzo o una nuvola coprano la vista.
export const PASSI = 36 // una direzione ogni dieci gradi
const GIRO = Math.PI * 2, BASSO = 1.1, ALTO = 0.5
export interface Punto { x: number; y: number; z: number }
/** `cima`: quanto è alto quello che c'è in un punto del plastico. `raggio`: quanto è largo il posto, che non deve coprirsi da solo.
 *  Restituisce, per ogni direzione, l'inclinazione della camera (più grande = più vicina al suolo), già ammorbidita per girarci intorno senza scossoni. */
export function panorama(a: Punto, dist: number, raggio: number, cima: (x: number, z: number) => number): Float32Array {
  const libero = (az: number, pol: number) => { const sx = Math.sin(az) * Math.sin(pol), sy = Math.cos(pol), sz = Math.cos(az) * Math.sin(pol); for (let d = Math.max(1.5, raggio); d <= dist + 1.5; d += 0.8) if (a.y + sy * d < cima(a.x + sx * d, a.z + sz * d) + 0.35 + (d / dist) * 1.1) return false; return true }
  const crudo = new Float32Array(PASSI); for (let k = 0; k < PASSI; k++) { let p = BASSO; while (p > ALTO && !libero((k / PASSI) * GIRO, p)) p -= 0.04; crudo[k] = Math.max(ALTO, p) }
  const giro = (v: Float32Array, k: number) => v[(k + PASSI) % PASSI], intorno = [-2, -1, 0, 1, 2]
  const minimi = crudo.map((_, k) => Math.min(...intorno.map(i => giro(crudo, k + i)))); return minimi.map((_, k) => intorno.reduce((t, i) => t + giro(minimi, k + i), 0) / 5)
}
/** L'inclinazione in una direzione qualunque. */
export function inclina(p: Float32Array, az: number) { const q = ((((az / GIRO) % 1) + 1) % 1) * PASSI, i = Math.floor(q), u = q - i; return p[i % PASSI] * (1 - u) + p[(i + 1) % PASSI] * u }
/** Da quanto lontano guardare, e quanto si può scendere al massimo. In città si sta vicini, a vedere gente e case; sui percorsi più in alto, per vedere la strada e dove si sta andando. */
export function distanza(tipo: string, r: number, alto: number, stretto: boolean): { dist: number; piu: number } {
  const vicino = Math.min(stretto ? 36 : 31, Math.max(17, (9 + Math.min(9, r) * 1.05 + alto * 0.95) * (stretto ? 1.16 : 1))), largo = ['percorso', 'acqua', 'ponte'].includes(tipo) ? 31 : tipo === 'bosco' ? 25 : 0
  return { dist: Math.max(vicino, largo * (stretto ? 1.16 : 1)), piu: largo > 30 ? 0.86 : largo ? 0.98 : BASSO }
}
/** Da dove guardare: il lato da cui si vede meglio, ma senza allontanarsi dal nord più di una ventina di gradi. Chi ha girato la mappa da sé ritrova il suo verso. */
export const LARGO = 0.42
export function migliorLato(p: Float32Array, ora: number): number {
  const mio = versoCorto(0, ora), centro = Math.abs(mio) <= LARGO + 0.15 ? 0 : mio, resta = Math.max(centro - LARGO, Math.min(centro + LARGO, mio)); let b = resta, voto = -Infinity
  for (let k = -6; k <= 6; k++) { const az = centro + (k / 6) * LARGO, v = inclina(p, az) * 1.5 - 0.22 * Math.abs(az - resta) - 0.08 * Math.abs(az - centro); if (v > voto + 1e-6) { voto = v; b = az } } return b
}
/** L'angolo più corto da `a` a `b`, col segno. */
export const versoCorto = (a: number, b: number) => { const d = (((b - a) % GIRO) + GIRO * 1.5) % GIRO - Math.PI; return d < -Math.PI + 1e-9 ? Math.PI : d }
