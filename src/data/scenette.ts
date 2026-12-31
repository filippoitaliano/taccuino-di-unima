// Le piccole cose che succedono negli edifici mentre si gioca. {a} e {b} sono due compagni della squadra. Testi nostri.
import { tr } from '../i18n'
import type { Posto } from '../lib/edifici'

export const SCENETTE: Record<Posto, string[]> = {
  centro: [tr('{a} says hello to everyone in line, one by one.'), tr('{a} has found the softest sofa and has no intention of moving.'), tr('{a} and {b} watch the heart on the screen beat in time.'), tr('{a} tries to read a leaflet. Upside down.'), tr('The nurse gives {a} a pat. {b} gets in line for one.'), tr('{a} looks at its reflection in the gleaming floor.')],
  palestra: [tr('Someone in the stands shouts {a}’s name!'), tr('{a} warms up by hopping on the spot.'), tr('{a} and {b} exchange a look: here we go.'), tr('The wave begins. {a} tries to keep up.'), tr('{a} studies the field as if it had to learn it by heart.')],
  museo: [tr('{a} stares at the skeleton. The skeleton, perhaps, stares at {a}.'), tr('{b} swears it saw a rib move.'), tr('{a} presses its nose against the glass. It leaves a print.'), tr('Quiet, reading in progress. {a} leafs through a book without pictures, very seriously.'), tr('{a} strikes a pose next to the bones: it could end up in the catalog.')],
  metro: [tr('{a} understands what the yellow line is for. {b} doesn’t yet.'), tr('A puff of air from the tunnel: something is coming.'), tr('{a} waves at the windows. Someone inside waves back.'), tr('{b} counts the stops on the sign, then starts again.'), tr('{a} listens to the rails sing.')],
  musical: [tr('{a} has rhythm in its blood. {b} mostly has enthusiasm.'), tr('The spotlight looks for {a} and {a} looks for the spotlight.'), tr('Applause! {a} takes a bow, then another, then another.'), tr('{a} improvises a new step: from today it bears its name.'), tr('In the front row someone is tapping their feet to the beat.')],
  laboratorio: [tr('{a} looks at itself in a test tube and finds itself very interesting.'), tr('The machine goes “beep”. {a} answers.'), tr('{b} walks over the scattered papers. Now they’re data with paw prints.'), tr('{a} follows the helix of light with its eyes until its head spins.')],
  scuola: [tr('{a} raises a paw. It doesn’t know the answer, but raises it anyway.'), tr('{a} and {b} pass each other a note. There’s a berry drawn on it.'), tr('Someone at the back of the class applauds {a} just for being there.'), tr('{b} tasted some chalk: fail.'), tr('{a} reads the blackboard with a very, very competent look.'), tr('The bell rings! {a} is already at the door.')],
  negozio: [tr('{a} has made its choice. It chose everything.'), tr('{b} stands guard over the basket of Balls.'), tr('{a} sniffs a box, then another, then the first one again.'), tr('They smile at {a} at the counter: customer of the year.')],
  ufficio: [tr('{a} presses a random key. Nobody noticed.'), tr('{b} looks at the city from above and feels on top of the world.'), tr('Someone runs by holding papers. {a} runs along, out of solidarity.'), tr('{a} falls asleep on the chair with wheels. The chair rolls away.')],
  casa: [tr('{a} sniffs the rug, circles it three times and settles down.'), tr('The kettle whistles. {a} whistles louder.'), tr('{b} watches television from so close that it’s sniffing it.'), tr('{a} found a crumb. Best day ever.'), tr('The weather does what it does: {a} and {b} enjoy the window.')],
}
/** Le lezioni sulla lavagna: i problemi di stato, come funzionano in questa edizione. `s`: gli appunti col gesso. */
export const LEZIONI: { n: string; s: [string, string]; t: string }[] = [
  { n: tr('Poison'), s: [tr('−1/8 HP per turn'), tr('cure: Antidote')], t: tr('A poisoned Pokémon loses an eighth of its HP every turn. Outside battle, luckily, poison no longer does damage.') },
  { n: tr('Burn'), s: [tr('Attack halved'), tr('cure: Burn Heal')], t: tr('A burn takes an eighth of HP per turn and halves the damage of physical moves. Against heavy hitters it’s as good as a shield.') },
  { n: tr('Paralysis'), s: [tr('Speed reduced'), tr('cure: Paralyze Heal')], t: tr('Paralysis cuts Speed to a quarter and blocks the turn one time in four. It’s also a great help when you want to catch someone.') },
  { n: tr('Sleep'), s: [tr('1–3 turns asleep'), tr('cure: Awakening')], t: tr('A sleeping Pokémon skips one to three turns. It’s much easier to catch, too: sleep first, then the Ball.') },
  { n: tr('Freeze'), s: [tr('thaws at random'), tr('cure: Ice Heal')], t: tr('A frozen Pokémon doesn’t move, but every turn it has one chance in five of breaking free. A Fire-type move thaws it at once.') },
]
/** Quello che si può guardare da vicino al museo. */
export const TECHE: { n: string; t: string }[] = [
  { n: tr('The skeleton'), t: tr('A large winged Pokémon, mounted bone by bone. Its wings were huge compared to its body: those who studied it think it was a traveler, the ocean-crossing kind.') },
  { n: tr('The fossils'), t: tr('A stone spiral and a tooth. A fossil isn’t the bone: it’s the shape the bone left behind, filled with rock over millions of years.') },
  { n: tr('The meteorite'), t: tr('It comes from space and looks like an ordinary stone. But at night, the keepers say, it glows a little. I overdid it here, but only a little.') },
]
