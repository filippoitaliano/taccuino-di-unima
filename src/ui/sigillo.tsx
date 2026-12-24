import { specie, type Specie } from '../lib/dati'
import { TINTE } from './tinte'

// Segni dei diciassette tipi, disegnati per il taccuino su una griglia 24×24.
export const SEGNI = [
  'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Zm0 4.6a4.4 4.4 0 1 1 0 8.8a4.4 4.4 0 0 1 0-8.8Z',
  'M12 1.5l2.6 6.2 6.7-2-3 6.3 3 6.3-6.7-2L12 22.500l-2.600-6.200-6.700 2 3-6.300-3-6.300 6.700 2Z',
  'M2 7c7-4 14-4 20-1c-3 .2-5 1-6 2.200c2 0 3.200.4 4.200 1.200c-3 0-5 .8-6 2c1.600 0 2.600.4 3.400 1.200c-3 0-4.400 1-5.600 3.400C10.500 12.500 7 9 2 7Z',
  'M8.500 3c3 4.200 4.800 6.800 4.800 9.200a4.800 4.800 0 1 1-9.600 0C3.700 9.800 5.500 7.200 8.500 3ZM17 11.500c1.900 2.700 3.200 4.500 3.200 6.100a3.200 3.200 0 1 1-6.400 0c0-1.600 1.300-3.400 3.200-6.100Z',
  'M2 20l6.500-13 3.600 6.600L14.600 9 22 20Zm3-16h6v2H5Zm9 0h5v2h-5Z',
  'M8 3h8l5 7-4 11H7L3 10Zm1.200 2.400L6 10h5Zm5.600 0L13 10h5Z',
  'M11 8.500V21C7 20 5 17.500 5 14s2-5.300 6-5.500Zm2 0c4 .2 6 2 6 5.500s-2 6-6 7ZM8.500 7a3.600 3.600 0 0 1 7 0ZM6 1.800l3.500 3.700-1.200 1L4.800 3Zm12 0L14.500 5.500l1.200 1L19.200 3Z',
  'M12 2c5 0 8 3.600 8 8.500V22l-3-2.600L14.500 22 12 19.400 9.500 22 7 19.400 4 22V10.500C4 5.600 7 2 12 2ZM8.800 9a1.800 2.400 0 1 0 .01 0Zm6.400 0a1.800 2.400 0 1 0 .01 0Z',
  'M12 2l8.700 5v10L12 22l-8.700-5V7Zm0 6a4 4 0 1 0 0 8a4 4 0 0 0 0-8Z',
  'M13 1.500c.6 4.500 6.500 7 6.500 13A7.500 7.500 0 0 1 12 22a7.500 7.500 0 0 1-7.500-7.500c0-3 1.500-5 3-6.500c.2 1.800.8 2.800 1.800 3.500C9 7.500 10 4 13 1.500ZM12 14c-1.600 1.500-2.300 2.600-2.300 3.800a2.300 2.300 0 0 0 4.600 0c0-1.200-.7-2.300-2.300-3.800Z',
  'M12 1.800c4.500 6 7 9.400 7 13a7 7 0 1 1-14 0c0-3.600 2.500-7 7-13Zm-4 13a4 4 0 0 0 4 4v-1.900a2.100 2.100 0 0 1-2.100-2.100Z',
  'M21 3c1 10-3 16-11 16c-1.700 0-3-.3-4.200-1L3.500 21 2 19.700l2.500-2.900C1.500 9.500 9 3.500 21 3ZM7 15.200C9.500 11.500 12.500 9 16.500 7.500C12 8 8.500 10.500 6 14Z',
  'M14.500 1L4 13.500h6L8 23 20 9.500h-6.500Z',
  'M12 5C6.500 5 3 9 1.500 12C3 15 6.500 19 12 19s9-4 10.500-7C21 9 17.500 5 12 5Zm0 2.800a4.200 4.200 0 1 1 0 8.400a4.200 4.200 0 0 1 0-8.400Zm0 2.400a1.800 1.800 0 1 0 0 3.600a1.800 1.800 0 0 0 0-3.600Z',
  'M11 1.500h2v4l2.200-1.700 1.200 1.600L13 8v2.300l2-1.200.5-4.200 2 .2-.3 2.800 3.500-2 1 1.700-3.500 2 2.600 1.100-.8 1.900L16 10.900 14 12l2 1.100 4-1.700.8 1.900-2.600 1.100 3.500 2-1 1.700-3.500-2 .3 2.800-2 .2-.5-4.200-2-1.200V16l3.400 2.600-1.200 1.600L13 18.500v4h-2v-4l-2.200 1.700-1.200-1.600L11 16v-2.300l-2 1.200-.5 4.200-2-.2.3-2.800-3.500 2-1-1.700 3.500-2-2.600-1.100.8-1.900L8 13.100 10 12l-2-1.100-4 1.700-.8-1.900 2.600-1.100-3.500-2 1-1.700 3.500 2-.3-2.800 2-.2.5 4.200 2 1.200V8L7.600 5.400l1.200-1.600L11 5.500Z',
  'M3 2c4 1 6.500 4 7 9C7.500 9 5.500 8.500 3 9ZM10 1c4 2.500 6 6.500 5 12c-1.500-3-3-4.500-5.500-5.500ZM17 3c4 5 5 13-5 20c2-5 1.500-7-1-9.500c5 .5 7-4 6-10.500Z',
  'M15.500 2A10.200 10.200 0 1 0 21.500 15.500A8.600 8.600 0 0 1 15.500 2Z',
]
// quanti petali e quanto appuntiti: ogni tipo taglia la carta a modo suo
const TAGLIO: [number, number, number][] = [[8, .05, 1], [5, .16, .6], [9, .1, 1.6], [7, .11, 1], [6, .08, .5], [7, .1, .35], [6, .12, 1.4], [11, .1, 1], [12, .07, .3], [10, .17, .55], [8, .09, 1.5], [6, .15, 1.5], [9, .2, .4], [12, .08, 1.5], [6, .2, .5], [8, .18, .45], [13, .12, .5]]

/** Un giro di carta: le sei statistiche danno la mole, il tipo dà il taglio del bordo. */
function giro(s: Specie, t: number, r: number, fase: number) {
  const mx = Math.max(...s.s, 1), [n, amp, punta] = TAGLIO[t], N = 120, out: string[] = []
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, f = (i / N) * 6, j = Math.floor(f), u = (1 - Math.cos((f - j) * Math.PI)) / 2
    const v = (s.s[j % 6] * (1 - u) + s.s[(j + 1) % 6] * u) / mx, c = Math.cos(n * a + fase), o = Math.sign(c) * Math.pow(Math.abs(c), punta) , onda = punta < 1 ? 1 - Math.abs(Math.sin((n * a + fase) / 2)) * 2 : o
    const q = r * (0.76 + 0.24 * v) * (1 - amp + amp * onda)
    out.push((50 + Math.sin(a) * q).toFixed(1) + ' ' + (50 - Math.cos(a) * q).toFixed(1))
  }
  return 'M' + out.join('L') + 'Z'
}
const memo = new Map<number, [string, string, string]>()
export function tagli(id: number): [string, string, string] {
  let m = memo.get(id); if (m) return m
  const s = specie(id), t2 = s.t[1] ?? s.t[0], f = (id * 2.399) % 6.28
  m = [giro(s, s.t[0], 49, f), giro(s, t2, 39, f * 1.7 + 1), giro(s, s.t[0], 28, f * 2.3 + 2)]; memo.set(id, m); return m
}

/** Sigillo di carta ritagliata: unico per ogni specie, ricavato da statistiche, tipi e numero. */
export function Sigillo({ id, coperto }: { id: number; coperto?: boolean }) {
  const s = specie(id)
  // coperto: una sagoma uguale per tutti, così nemmeno la forma anticipa qualcosa
  if (coperto) return <svg viewBox="0 0 100 100" className="sigillo" aria-hidden><circle cx="50" cy="50" r="40" fill="var(--nebbia)" /><text x="50" y="61" textAnchor="middle" fontSize="32" fontWeight="800" fill="var(--tenue)">?</text></svg>
  const [a, b, c] = tagli(id), x = TINTE[s.t[0]], y = TINTE[s.t[1] ?? s.t[0]]
  return (
    <svg viewBox="0 0 100 100" className="sigillo" aria-hidden>
      <path d={a} fill="#0b1424" opacity=".22" transform="translate(1.2 2.4)" /><path d={a} fill={x} />
      <path d={b} fill="#0b1424" opacity=".25" transform="translate(1 2)" /><path d={b} style={{ fill: `color-mix(in oklab, ${y}, #fff 34%)` }} />
      <path d={c} fill="#0b1424" opacity=".25" transform="translate(.8 1.6)" /><path d={c} style={{ fill: `color-mix(in oklab, ${x}, #0b1424 26%)` }} />
      <path d={SEGNI[s.t[0]]} fill="#fff" fillRule="evenodd" transform="translate(36.500 36.500) scale(1.125)" />
    </svg>
  )
}
