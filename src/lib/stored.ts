// What the browser keeps, and what goes into save files, still uses the notebook's first field names, which were Italian.
// They never change: a save made on day one must open for good. The code speaks English, and this is the only place where the two meet.
import { createJSONStorage, type PersistStorage } from 'zustand/middleware'

/** Field in the code → field in the save. Anything not listed has the same name on both sides. */
const FIELDS: Record<string, string> = {
  // the notebook
  journey: 'partita', started: 'iniziato', name: 'nome', hero: 'eroe', spoilersOk: 'libero', seen: 'visti', caught: 'presi', team: 'squadra', bag: 'borsa', done: 'fatti', found: 'trovati', readLegends: 'letti', entries: 'voci', wins: 'vinte',
  images: 'immagini', calm: 'calmo', theme: 'tema', season: 'stagione', daytime: 'momento', weather: 'meteo', effects: 'effetti', level: 'liv', moves: 'mosse', holds: 'tiene',
  // saves and save files
  kind: 'genere', when: 'quando', imported: 'importato', sky: 'cielo', data: 'dati', format: 'formato', list: 'lista', created: 'creato', saves: 'salvataggi',
  // the cartridge
  dateOf: 'data', hp: 'ps', hpMax: 'psMax', egg: 'uovo', shiny: 'cromatico', shape: 'forma', gender: 'sesso', state: 'stato', friendship: 'amicizia', nature: 'natura', ability: 'abilita', encounter: 'incontro', trainer: 'allenatore',
  hours: 'ore', minutes: 'minuti', money: 'soldi', badges: 'medaglie', events: 'eventi', dayCare: 'pensione', beginning: 'inizio', spot: 'posto', names: 'nomi', backdrops: 'sfondi', opened: 'aperti', current: 'attuale', inside: 'dentro', guests: 'ospiti',
  // diary, gyms, buildings, Juniper, live feed, switches
  from: 'da', sessions: 'sessioni', count: 'conta', since: 'dal', money0: 'soldi0', money1: 'soldi1', battles: 'lotte', levels: 'livelli', places: 'luoghi', byGym: 'di', winsCount: 'vinti', leader: 'capo', beaten: 'battuto', learned: 'imparati', said: 'dette',
  bond: 'legame', follow: 'segui', key: 'chiave', on: 'acceso', scenes: 'scene', announcements: 'annunci', map: 'mappa', juniper: 'aralia',
}
/** Fields whose value is one of a few known words. */
const WORDS: Record<string, Record<string, string>> = {
  starter: { grass: 'erba', fire: 'fuoco', water: 'acqua' }, theme: { light: 'chiaro', dark: 'scuro' }, kind: { hand: 'mano', stage: 'tappa', before: 'prima' },
  daytime: { morning: 'mattino', day: 'giorno', evening: 'sera', night: 'notte' }, weather: { clear: 'sereno', clouds: 'nuvole', rain: 'pioggia', storm: 'temporale', snow: 'neve', fog: 'nebbia', sand: 'sabbia' },
  state: { sleep: 'sonno', poison: 'veleno', burn: 'scottatura', frost: 'gelo', paralysis: 'paralisi', badPoison: 'iperveleno' },
  k: { beginning: 'inizio', place: 'luogo', companion: 'compagno', levelUp: 'livello', badge: 'medaglia', encounter: 'incontro', shiny: 'cromatico', heal: 'cura' }, // evolve, ko and dex are the same
}
/** Records whose keys are data (numbers, places, journeys), not field names. */
const LOOSE = new Set(['seen', 'caught', 'done', 'count', 'byGym', 'learned', 'said'])
const JUNIPER = { 'k:caughtFirst': 'k:presoPrimo', 'k:shiny': 'k:cromatico', 'k:bornAt': 'k:nato', 'k:evolvesOnly': 'k:evolveSolo', 'k:fainted': 'k:stremati', 'k:fainted2': 'k:stremati2', 'k:fromAfar': 'k:lontano', 'k:night': 'k:notte', 'k:morning': 'k:mattino', 'k:season0': 'k:stagione0', 'k:season1': 'k:stagione1', 'k:season2': 'k:stagione2', 'k:season3': 'k:stagione3' }
const BUILDINGS = { center: 'centro', gym: 'palestra', museum: 'museo', lab: 'laboratorio', school: 'scuola', shop: 'negozio', office: 'ufficio', house: 'casa', outside: 'fuori' }

const flip = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([a, b]) => [b, a]))
const swap = (table: Record<string, string>, x: unknown) => (typeof x === 'string' && Object.hasOwn(table, x) ? table[x] : x)
function translator(out: boolean) {
  const way = (o: Record<string, string>) => (out ? o : flip(o)), fields = way(FIELDS), words = Object.fromEntries(Object.entries(WORDS).map(([k, o]) => [k, way(o)])), buildings = way(BUILDINGS), juniper = way(JUNIPER)
  const walk = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(walk); if (!x || typeof x !== 'object') return x
    return Object.fromEntries(Object.entries(x).map(([k, v]) => {
      const to = Object.hasOwn(fields, k) ? fields[k] : k, code = out ? k : to // `code` is the English name, whichever way we are going
      if (code === 'images' && v && typeof v === 'object') return [to, v]
      if (LOOSE.has(code) && v && typeof v === 'object' && !Array.isArray(v)) return [to, Object.fromEntries(Object.entries(v).map(([i, y]) => [i, code === 'learned' ? swap(buildings, y) : code === 'said' && Array.isArray(y) ? y.map(s => swap(juniper, s)) : walk(y)]))]
      return [to, Object.hasOwn(words, code) ? swap(words[code], v) ?? v : walk(v)]
    }))
  }
  return walk
}
/** From the code to the save, and back. Both take anything and leave what they don't know as it is. */
export const toStored = translator(true)
export const fromStored = translator(false)

/** The storage for zustand: same keys and same contents as always. */
export function stored<T>(): PersistStorage<T> | undefined {
  return createJSONStorage<T>(() => { const box = localStorage; return { // where there is no storage this throws, and zustand goes on without saving
    getItem: k => { const t = box.getItem(k); if (!t) return null; const x = JSON.parse(t) as { state: unknown }; return JSON.stringify({ ...x, state: fromStored(x.state) }) },
    setItem: (k, t) => { const x = JSON.parse(t) as { state: unknown }; box.setItem(k, JSON.stringify({ ...x, state: toStored(x.state) })) },
    removeItem: k => box.removeItem(k),
  } })
}
