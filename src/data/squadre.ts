// Squadre consigliate per finire la storia. Tutte catturabili in Bianco senza scambi né eventi.
// [specie finale, fermata da cui prenderlo, dove, perché]
import { tr } from '../i18n'
export interface Consiglio { nome: string; idea: string; membri: [number, number, string, string][] }
export const CONSIGLI: Record<'erba' | 'fuoco' | 'acqua', Consiglio[]> = {
  erba: [
    { nome: tr('Roots and blades'), idea: tr('Serperior holds and wears down, the others strike where it can’t reach.'), membri: [
      [497, 0, tr('Starter'), tr('Slow to do damage, incredibly hard to bring down. With Leech Seed it decides long battles.')],
      [508, 0, tr('Route 1, from Lillipup'), tr('The most reliable of the early ones: Intimidate and Normal hits all the way to the League.')],
      [523, 3, tr('Route 3, from Blitzle'), tr('Solves the sixth Gym and outruns almost everyone.')],
      [553, 10, tr('Desert Resort, from Sandile'), tr('Blocks the fourth Gym and sweeps Shauntal and Caitlin.')],
      [555, 10, tr('Desert Resort, from Darumaka'), tr('The Fire type you’re missing. Sheer Force is scary.')],
      [614, 18, tr('Twist Mountain, from Cubchoo (in winter also Route 7)'), tr('Physical Ice for Iris and the final dragons.')] ] },
    { nome: tr('Velvet paws'), idea: tr('Speed and special hits. Fragile but thrilling.'), membri: [
      [497, 0, tr('Starter'), tr('The only one on the team that can take a hit.')],
      [521, 3, tr('Route 3 or Pinwheel Forest, from Pidove'), tr('Fly always with you, and good physical attacks.')],
      [579, 12, tr('Route 5 or 16, from Solosis'), tr('Exclusive to White. Slow, but its Special Attack is enormous.')],
      [609, 16, tr('Celestial Tower, from Litwick'), tr('Fire and Ghost: it needs a Dusk Stone, and it’s worth every effort.')],
      [596, 15, tr('Chargestone Cave, from Joltik'), tr('Electric for Skyla, Bug for Grimsley and Caitlin.')],
      [537, 6, tr('Pinwheel Forest, from Tympole'), tr('Water and Ground: a single weakness.')] ] },
  ],
  fuoco: [
    { nome: tr('Fire and toil'), idea: tr('Emboar opens doors with its shoulder: in the first half of the game almost nobody can resist it.'), membri: [
      [500, 0, tr('Starter'), tr('Fighting from level 17: the second and third Gyms become simple.')],
      [537, 6, tr('Pinwheel Forest, from Tympole'), tr('Covers Ground, Water and Rock, Emboar’s three problems.')],
      [521, 3, tr('Route 3 or Pinwheel Forest, from Pidove'), tr('Fly, and an answer to Marshal.')],
      [553, 10, tr('Desert Resort, from Sandile'), tr('Immune to Electric and Psychic: two free rooms.')],
      [598, 15, tr('Chargestone Cave, from Ferroseed'), tr('A wall of steel: it looks at dragons and doesn’t budge.')],
      [604, 15, tr('Chargestone Cave, from Tynamo (rare)'), tr('No weaknesses. Tynamo starts out very weak: be patient.')] ] },
    { nome: tr('Heavyweights'), idea: tr('Physical attack, clean hits, few subtleties.'), membri: [
      [500, 0, tr('Starter'), tr('The hammer.')],
      [523, 3, tr('Route 3, from Blitzle'), tr('The speed the others lack.')],
      [530, 4, tr('Dust in caves, from Drilbur'), tr('Perhaps the best Pokémon of the adventure: look for it in Wellspring Cave.')],
      [569, 13, tr('Route 5 or 16, from Trubbish'), tr('Absorbs special hits and poisons.')],
      [628, 24, tr('Route 10, Rufflet'), tr('Exclusive to White. It evolves at 54: an investment for after the League.')],
      [612, 19, tr('Mistralton Cave, from Axew'), tr('The team’s dragon, with a frightening Attack.')] ] },
  ],
  acqua: [
    { nome: tr('Tide'), idea: tr('Samurott does a bit of everything; the others specialize.'), membri: [
      [503, 0, tr('Starter'), tr('Physical or special: choose the moves the others lack.')],
      [508, 0, tr('Route 1, from Lillipup'), tr('A solid partner from beginning to end.')],
      [555, 10, tr('Desert Resort, from Darumaka'), tr('Burns Burgh a little late, Brycen right on time.')],
      [530, 4, tr('Dust in caves, from Drilbur'), tr('Cancels Volt Switch and holds up in the League.')],
      [549, 7, tr('Pinwheel Forest, from Petilil'), tr('In White it lives in the forest grass. With Quiver Dance it becomes unstoppable.')],
      [604, 15, tr('Chargestone Cave, from Tynamo (rare)'), tr('Electric with no weaknesses.')] ] },
    { nome: tr('Cold currents'), idea: tr('Control and precision: designed to reach the last three challenges in top shape.'), membri: [
      [503, 0, tr('Starter'), tr('With Ice Beam, after the credits, it covers dragons too.')],
      [542, 7, tr('Pinwheel Forest, from Sewaddle'), tr('Fast, evolves through friendship: always keep it with you.')],
      [560, 10, tr('Route 4 or the desert, from Scraggy'), tr('Dark and Fighting: perfect against Caitlin and Grimsley.')],
      [584, 14, tr('Cold Storage, from Vanillite'), tr('Special Ice all ready for Iris.')],
      [609, 16, tr('Celestial Tower, from Litwick'), tr('The special cannon.')],
      [598, 15, tr('Chargestone Cave, from Ferroseed'), tr('The anchor that keeps the team steady.')] ] },
  ],
}
