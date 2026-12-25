// Che paesaggio c'è in un luogo, visto ad altezza d'occhi.
import type { Luogo } from '../data/luoghi'

export type Bioma = 'prato' | 'bosco' | 'grotta' | 'cristalli' | 'deserto' | 'mare' | 'citta' | 'torre' | 'rovina' | 'palestra' | 'palazzo'
const PER_LUOGO: Record<string, Bioma> = { 'desert-resort': 'deserto', 'route-4': 'deserto', 'relic-castle': 'rovina', 'chargestone-cave': 'cristalli', 'celestial-tower': 'torre', 'dragonspiral-tower': 'torre', 'cold-storage': 'citta', 'dreamyard': 'citta', 'ns-castle': 'palazzo', 'pokemon-league': 'palazzo', 'abyssal-ruins': 'mare', 'entralink': 'bosco', 'rumination-field': 'bosco' }
export const biomaDi = (l: Luogo): Bioma => PER_LUOGO[l.id] ?? ({ citta: 'citta', percorso: 'prato', grotta: 'grotta', bosco: 'bosco', edificio: 'citta', ponte: 'mare', acqua: 'mare', rovina: 'prato' } as const)[l.k]
