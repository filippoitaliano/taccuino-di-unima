// L'inquadratura migliore di un posto: gira intorno al bersaglio e, per ogni direzione, trova quanto si può scendere senza che un monte, un palazzo o una nuvola coprano la vista.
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
/** Da dove guardare: dove si vede più da vicino e, a parità, arrivando dalla strada che si è fatta. */
export function migliorLato(p: Float32Array, da: number | null): number {
  let b = 0, voto = -Infinity; for (let k = 0; k < PASSI; k++) { const az = (k / PASSI) * GIRO, v = p[k] * 1.5 + (da === null ? 0 : 0.3 * Math.cos(az - da)) + 0.14 * Math.cos(az); if (v > voto) { voto = v; b = az } } return b
}
/** L'angolo più corto da `a` a `b`, col segno. */
export const versoCorto = (a: number, b: number) => { const d = (((b - a) % GIRO) + GIRO * 1.5) % GIRO - Math.PI; return d < -Math.PI + 1e-9 ? Math.PI : d }
