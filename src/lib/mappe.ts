// Dai numeri di mappa del gioco ai luoghi del taccuino, e dallo stato della partita alla fermata raggiunta.
import { FERMATE, medaglieA } from '../data/fermate'
import type { Partita5 } from './gen5'

/** Prima mappa di ogni gruppo: quelle che seguono (case, piani, uscite) appartengono allo stesso luogo. `null` = nessun luogo del taccuino. */
const INIZI: [number, string | null][] = [
  [1, null], [6, 'striaton-city'], [16, 'nacrene-city'], [28, 'castelia-city'], [62, 'nimbasa-city'], [96, 'driftveil-city'], [107, 'mistralton-city'], [113, 'icirrus-city'], [120, 'opelucid-city'], [136, 'pokemon-league'], [147, null],
  [152, 'dreamyard'], [154, 'pinwheel-forest'], [157, 'desert-resort'], [160, 'relic-castle'], [191, 'cold-storage'], [194, 'chargestone-cave'], [198, 'twist-mountain'], [205, 'dragonspiral-tower'], [214, 'victory-road'], [230, 'giant-chasm'], [235, 'liberty-garden'],
  [238, 'p2-laboratory'], [240, 'undella-bay'], [241, 'abyssal-ruins'], [249, 'skyarrow-bridge'], [253, 'driftveil-drawbridge'], [254, 'tubeline-bridge'], [255, 'village-bridge'], [263, 'marvelous-bridge'], [264, 'ns-castle'], [279, 'entralink'],
  [289, 'nimbasa-city'], [290, 'driftveil-city'], [291, 'mistralton-city'], [292, 'icirrus-city'], [293, 'opelucid-city'], [294, null], [295, 'white-forest'], [296, 'cold-storage'], [297, 'chargestone-cave'], [298, 'twist-mountain'], [299, 'dragonspiral-tower'], [300, 'giant-chasm'],
  [301, 'driftveil-drawbridge'], [302, 'tubeline-bridge'], [303, 'marvelous-bridge'], [304, 'route-5'], [305, 'route-6'], [306, 'route-7'], [307, 'route-8'], [308, 'route-9'], [309, 'route-11'], [310, 'route-12'], [311, 'route-13'], [312, 'route-14'], [313, 'route-15'], [314, 'route-16'],
  [315, 'lacunosa-town'], [316, 'undella-town'], [317, 'route-1'], [319, 'route-2'], [321, 'route-3'], [324, 'wellspring-cave'], [326, 'route-4'], [329, 'route-5'], [331, 'route-6'], [333, 'mistralton-cave'], [337, 'route-7'], [338, 'celestial-tower'], [345, 'route-8'], [346, 'moor-of-icirrus'],
  [348, 'route-9'], [352, 'challengers-cave'], [355, 'route-10'], [365, 'route-11'], [368, 'route-12'], [370, 'route-13'], [374, 'route-14'], [376, 'abundant-shrine'], [378, 'route-15'], [383, 'route-16'], [385, 'lostlorn-forest'], [387, 'route-18'], [389, 'nuvema-town'], [397, 'accumula-town'],
  [406, 'lacunosa-town'], [412, 'undella-town'], [418, 'anville-town'], [423, 'route-17'], [424, 'white-forest'],
]
const MASSIMA = 428
export function luogoDiMappa(mappa: number): string | null { if (!(mappa > 0 && mappa < MASSIMA)) return null; let r: string | null = null; for (const [n, l] of INIZI) { if (n > mappa) break; r = l } return r }

/** Essere arrivati qui vuol dire aver raggiunto almeno quella fermata. */
const ARRIVI: Record<string, number> = { 'accumula-town': 1, 'striaton-city': 2, 'nacrene-city': 6, 'skyarrow-bridge': 8, 'castelia-city': 9, 'nimbasa-city': 11, 'driftveil-city': 14, 'mistralton-city': 16, 'icirrus-city': 19, 'opelucid-city': 23, 'pokemon-league': 25, 'ns-castle': 26, 'undella-town': 28, 'lacunosa-town': 28 }
const MEDAGLIE = FERMATE.map((f, i) => (f.medaglia ? i : -1)).filter(i => i > 0), FINE = 27
export const quanteMedaglie = (bit: number) => { let n = 0; for (let b = bit & 255; b; b &= b - 1) n++; return n }
/** La fermata più avanti che la partita dimostra con certezza. Le fermate che non lasciano traccia (una commissione, una campana) restano da segnare a mano o si superano con la successiva. */
export function fermataDi(p: Pick<Partita5, 'medaglie' | 'mappa' | 'finito'>): number {
  const n = quanteMedaglie(p.medaglie), l = luogoDiMappa(p.mappa), a = l ? ARRIVI[l] ?? 0 : 0; let m = n ? MEDAGLIE[n - 1] : 0
  if (p.finito) m = Math.max(m, FINE)
  if (a > m && medaglieA(a) <= n && (a <= FINE || p.finito)) m = a // l'arrivo conta solo se torna con le medaglie
  return m
}
