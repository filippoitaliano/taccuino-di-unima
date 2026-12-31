// Gli oggetti che arrivano dalla cartuccia: che faccia hanno e a che cosa servono. Parole nostre.
import { tr } from '../i18n'
import slug from '../data/gen/itemslug.json'
import { STRUMENTI_TESTI } from '../data/strumenti'
import { macchina, OGGETTI } from './borsa'
import { MOSSE, MT, TIPI } from './dati'

const ARCHIVIO = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/', TIPO_EN = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']
/** Il nome per esteso: di una MT si dice anche la mossa. */
export const nomeOggetto = (id: number) => { const k = macchina(id), m = k && MOSSE[MT[k]]; return m ? `${OGGETTI[id]} ${m[0]}` : OGGETTI[id] ?? tr('An item') }
/** L'immagine di un oggetto, caricata dalla rete come gli sprite dei Pokémon. */
export function urlOggetto(id: number): string | null {
  const k = macchina(id); if (k) { const m = MOSSE[MT[k]]; return m ? `${ARCHIVIO}${k > 100 ? 'hm' : 'tm'}-${k > 100 && !['normal', 'flying', 'water', 'fighting'].includes(TIPO_EN[m[1]]) ? 'normal' : TIPO_EN[m[1]]}.png` : null }
  const s = (slug as Record<string, string>)[id]; return s ? ARCHIVIO + s + '.png' : null
}
/** Il tipo della mossa, se è una MT o una MN. */
export const tipoMacchina = (id: number) => { const k = macchina(id); return k && MOSSE[MT[k]] ? MOSSE[MT[k]][1] : null }

const PS: Record<number, string> = { 17: '20', 26: '50', 25: '200', 30: '50', 31: '60', 32: '80', 33: '100', 34: '50', 35: '200', 43: '20', 134: '20', 155: '10' }
const TESTI: Record<number, string> = {
  1: tr('Catches any Pokémon, always. There’s only one: keep it for someone who really matters.'), 2: tr('Catches twice as well as a Poké Ball.'), 3: tr('Catches one and a half times as well as a Poké Ball.'), 4: tr('For catching a wild Pokémon. Weaken it first.'),
  6: tr('Excellent with Water- and Bug-type Pokémon.'), 7: tr('Excellent when you go underwater.'), 8: tr('The lower the Pokémon’s level, the better it works.'), 9: tr('Excellent with a species you’ve already caught.'), 10: tr('The longer the battle, the better it works.'), 11: tr('Comfortable: whoever ends up in it grows fond of you sooner.'), 12: tr('Like a Poké Ball, but white. You get a free one for every ten.'), 13: tr('Excellent at night and in caves.'), 14: tr('Restores whoever it catches to full strength.'), 15: tr('Throw it on the first turn: it works five times better.'), 16: tr('Red and rare: only for great occasions.'),
  18: tr('Cures poison.'), 19: tr('Cures burns.'), 20: tr('Melts the ice.'), 21: tr('Wakes up a sleeper.'), 22: tr('Cures paralysis.'), 27: tr('Cures any status condition.'), 36: tr('Cures any status condition, but it’s terribly bitter.'), 591: tr('Castelia City’s famous ice cream: cures any status condition.'),
  23: tr('Restores all HP and cures any status condition.'), 24: tr('Restores all HP.'), 28: tr('Revives a fainted Pokémon, with half its HP.'), 29: tr('Revives a fainted Pokémon, with all its HP.'), 37: tr('Revives a fainted Pokémon, but it tastes awful.'), 44: tr('Revives the whole team. Only once.'), 38: tr('Restores 10 PP to one move.'), 39: tr('Restores all PP to one move.'), 40: tr('Restores 10 PP to every move.'), 41: tr('Restores all PP to every move.'),
  50: tr('Raises one level, right away.'), 51: tr('Raises a move’s maximum PP.'), 53: tr('Raises a move’s PP to the maximum.'), 63: tr('Lets you escape from a wild Pokémon.'), 64: tr('Lets you escape from a wild Pokémon.'), 577: tr('Lets you escape from a wild Pokémon.'), 76: tr('Keeps weak Pokémon away for 200 steps.'), 77: tr('Keeps weak Pokémon away for 250 steps.'), 79: tr('Keeps weak Pokémon away for 100 steps.'), 78: tr('Takes you back to a cave’s entrance in an instant.'),
  72: tr('Someone in Unova trades for these.'), 73: tr('Someone in Unova trades for these.'), 74: tr('Someone in Unova trades for these.'), 75: tr('Someone in Unova trades for these.'), 94: tr('Use it in the grass: it attracts wild Pokémon.'), 112: tr('An orb heavier than it looks.'),
  428: tr('Everything you need to explore the Underground.'), 442: tr('The map of Unova. The paper one, though, is already in front of you.'), 450: tr('Time to ride! The map will scroll faster here too.'), 445: tr('You fish with this.'), 446: tr('You fish better with this.'), 447: tr('You fish the strongest Pokémon with this.'), 448: tr('A watering can shaped like a duck.'), 471: tr('It rings when there’s a hidden item nearby.'), 474: tr('Its sound is crystal clear.'), 465: tr('Records battles to watch again.'), 578: tr('Holds everything you need to dress up Pokémon for the Musical.'), 621: tr('Calls the professor and your friends, wherever you are.'), 638: tr('A mirror that shows the true form.'), 532: tr('Reacts to the dragon of the sky.'), 616: tr('The white dragon sleeps inside.'), 617: tr('The black dragon sleeps inside.'), 574: tr('Opens a passage by sea.'), 626: tr('Calls the professor and your friends, wherever you are.'), 630: tr('Lets you through where you couldn’t go before.'), 631: tr('Helps you find an egg.'), 632: tr('Makes it easier to meet a shiny.'),
}
const VENDI = new Set([86, 87, 88, 89, 90, 91, 92, 106, 571, 580, 581, 582, 583, 584, 585, 586, 587, 588, 589, 590]), FOSSILI = new Set([99, 100, 101, 102, 103, 104, 105, 572, 573])
const VITAMINE: Record<number, string> = { 45: tr('HP@@the'), 46: tr('Attack@@the'), 47: tr('Defense@@the'), 48: tr('Speed@@the'), 49: tr('Special Attack@@the'), 52: tr('Special Defense@@the'), 565: tr('HP@@the'), 566: tr('Attack@@the'), 567: tr('Defense@@the'), 568: tr('Special Attack@@the'), 569: tr('Special Defense@@the'), 570: tr('Speed@@the') }
const BACCHE: Record<number, string> = { 149: tr('Cures paralysis.'), 150: tr('Wakes up a sleeper.'), 151: tr('Cures poison.'), 152: tr('Cures burns.'), 153: tr('Melts the ice.'), 154: tr('Restores 10 PP to one move.'), 156: tr('Cures confusion.'), 157: tr('Cures any status condition.'), 158: tr('Restores a quarter of HP.') }
/** Una riga sola: a che cosa serve. */
export function aCheServe(id: number): string {
  const k = macchina(id); if (k) { const m = MOSSE[MT[k]]; return m ? tr('Teaches {0}, {1} type. {2}', m[0], TIPI[m[1]], k > 100 ? tr('Useful outside battle too.') : tr('It’s never used up: use it as often as you like.')) : tr('Teaches a move.') }
  if (TESTI[id]) return TESTI[id]; if (PS[id]) return tr('Restores {0} HP.', PS[id]); if (VITAMINE[id]) return tr('Raises {0} a little, forever.', VITAMINE[id]); if (BACCHE[id]) return BACCHE[id] + tr(' If a Pokémon holds it, it uses it by itself.')
  const nome = OGGETTI[id] ?? ''; if (STRUMENTI_TESTI[nome]) return STRUMENTI_TESTI[nome]
  if (VENDI.has(id)) return tr('No use in battle, but it sells well.'); if (FOSSILI.has(id)) return tr('A fossil: the Nacrene museum can bring it back to life.')
  if (id >= 548 && id <= 564) return tr('Boosts moves of its type a single time, then it vanishes.'); if (id >= 149 && id <= 212) return tr('A berry: have a Pokémon hold it.'); if (id >= 137 && id <= 148) return tr('Stationery: a Pokémon carries it.')
  if ([222, 233, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251].includes(id) || (id >= 298 && id <= 313)) return tr('Boosts moves of its type by a fifth, if a Pokémon holds it.')
  if (id >= 55 && id <= 62) return tr('Used in battle: gives a boost until the end of the fight.'); if ((id >= 80 && id <= 85) || (id >= 107 && id <= 109)) return tr('Makes certain Pokémon evolve.')
  return (id >= 428 && id <= 484) || (id >= 501 && id <= 536) || id >= 616 ? tr('An important item: take good care of it.') : tr('A new item in your bag.')
}
