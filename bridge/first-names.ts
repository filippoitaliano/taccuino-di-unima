// The service used to speak Italian. A page opened before the change still asks for /diretta and expects the old names: this translates for it.
import type { Wave } from '../src/lib/pieces.ts'

const STATES: Record<string, string> = { searching: 'cerco', title: 'titolo', game: 'gioco', lost: 'perso', taken: 'occupato' }
const PIECES: Record<string, string> = { bag: 'borsa', team: 'squadra', person: 'persona', position: 'posizione', events: 'eventi', badges: 'medaglie', pokedex: 'pokedex', boxes: 'scatole', adventure: 'avventura', dayCare: 'pensione' }
const FIELDS: Record<string, string> = { state: 'stato', game: 'gioco', pieces: 'pezzi', liveData: 'viva', clock: 'orologio', addresses: 'indirizzi' }
const EVENTS: Record<string, string> = { change: 'poco', slow: 'lente' }
const rename = (o: object, names: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [names[k] ?? k, v as unknown]))

/** One message for the page: event name ('' for the whole wave) and contents. */
export type Speak = (event: string, x: object) => string
export const speak: Speak = (event, x) => `${event && `event: ${event}\n`}data: ${JSON.stringify(x)}\n\n`
export const speakOld: Speak = (event, x) => {
  if (event === 'slow') return speak(EVENTS.slow, rename(x, PIECES))
  const w = { ...x } as Partial<Wave>
  return speak(EVENTS[event] ?? '', rename({ ...w, ...(w.state && { state: STATES[w.state] }), ...(w.pieces && { pieces: rename(w.pieces, PIECES) }), ...(w.clock && { clock: rename(w.clock, { offset: 'scarto', certain: 'certo' }) }) }, FIELDS))
}
export const nearbyOld = (x: { state: string }) => rename({ ...x, state: STATES[x.state] }, { key: 'chiave', state: 'stato', game: 'gioco', name: 'nome', hours: 'ore', minutes: 'minuti' })
