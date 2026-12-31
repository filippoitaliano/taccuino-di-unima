// Luoghi di Unima. Le coordinate sono quelle del plastico (x verso est, y verso sud).
import { tr } from '../i18n'
export type Tipo = 'citta' | 'percorso' | 'grotta' | 'bosco' | 'edificio' | 'ponte' | 'acqua' | 'rovina'
export type Nota = 'oggetto' | 'persona' | 'evento' | 'segreto' | 'consiglio' | 'leggenda'
export interface Luogo { id: string; n: string; k: Tipo; x: number; y: number; m: number; d: string; p: [number, Nota, string][] }
export const LUOGHI: Luogo[] = [
  { id: 'nuvema-town', n: tr('Nuvema Town'), k: 'citta', x: 138, y: 97, m: 0, d: tr('Four houses, the sea and a lab whose light is always on. Your starting point.'), p: [
    [0, 'persona', tr('Professor Juniper entrusts you with the Pokédex. Her father will upgrade it much later.')],
    [0, 'consiglio', tr('Your mother heals your team for free: while you’re on the first routes, she’s your Pokémon Center.')],
    [27, 'persona', tr('Looker is waiting near your house: he gives you the Super Rod and a mission about the Seven Sages.')] ] },
  { id: 'route-1', n: tr('Route 1'), k: 'percorso', x: 130, y: 90, m: 0, d: tr('The first tall grass of your life, looking out over the water.'), p: [
    [0, 'consiglio', tr('Lillipup can carry the whole adventure: it evolves early and learns useful moves against almost anything.')],
    [19, 'segreto', tr('With Surf, you can reach Routes 17 and 18 from the western edge.')] ] },
  { id: 'accumula-town', n: tr('Accumula Town'), k: 'citta', x: 121, y: 84, m: 0, d: tr('A town of steps and views. The square in front of the Pokémon Center is unusually crowded today.'), p: [
    [0, 'consiglio', tr('The Pokémon Center has the shop inside too: in Unova they’re always in the same building.')],
    [1, 'persona', tr('People play music in the houses: a piano and a drum kit. Talk to both and the town’s music grows richer.')] ] },
  { id: 'route-2', n: tr('Route 2'), k: 'percorso', x: 119, y: 76, m: 1, d: tr('A short stretch with the first real Trainers.'), p: [
    [1, 'consiglio', tr('Purrloin is fast but fragile. If you chose Tepig you can do without it, otherwise it’s good support.')],
    [1, 'evento', tr('Bianca challenges you before the city: heal your team as soon as you enter the route.')] ] },
  { id: 'striaton-city', n: tr('Striaton City'), k: 'citta', x: 112, y: 68, m: 1, d: tr('Tidy gardens, a Trainers’ School, a restaurant that is also a Gym.'), p: [
    [2, 'consiglio', tr('At the school they explain status conditions and items. It’s worth the two minutes it takes.')],
    [3, 'oggetto', tr('Fennel, on the top floor of her house, gives you HM01 Cut and later the C-Gear.')],
    [19, 'segreto', tr('In the garden pond, with Surf, you’ll find Water-type Pokémon.')] ] },
  { id: 'dreamyard', n: tr('Dreamyard'), k: 'rovina', x: 122, y: 65, m: 2, d: tr('A ruined laboratory where kids come to play and Munna come to dream.'), p: [
    [2, 'oggetto', tr('At the entrance a girl gives you Pansage, Pansear or Panpour: the one that covers your starter’s weak spot.')],
    [2, 'consiglio', tr('In rustling grass you may find an Audino: it gives a huge amount of experience.')],
    [27, 'evento', tr('On Fridays, in the basement, you’ll meet a level 50 Musharna with a special Ability.')] ] },
  { id: 'route-3', n: tr('Route 3'), k: 'percorso', x: 103, y: 71, m: 3, d: tr('Meadows, a preschool and the Pokémon Day Care.'), p: [
    [3, 'persona', tr('The Day Care: leave two compatible Pokémon here to get eggs.')],
    [3, 'consiglio', tr('Blitzle lives here: incredibly fast, and precious against the sixth Gym.')],
    [3, 'consiglio', tr('The first dark grass: stronger Pokémon, and sometimes they come in pairs.')] ] },
  { id: 'wellspring-cave', n: tr('Wellspring Cave'), k: 'grotta', x: 100, y: 62, m: 4, d: tr('A small, damp cave with a black lake on the floor below.'), p: [
    [4, 'oggetto', tr('TM46 Thief is here, on the first floor.')],
    [4, 'consiglio', tr('The dust that rises in caves hides gems or a Drilbur: always chase it.')],
    [19, 'segreto', tr('Surf and a little light open up the lower floor.')] ] },
  { id: 'nacrene-city', n: tr('Nacrene City'), k: 'citta', x: 89, y: 71, m: 5, d: tr('Railway warehouses turned into artists’ studios. The museum keeps more than it shows.'), p: [
    [6, 'persona', tr('In one warehouse they’ll trade a Cottonee for your Petilil: it’s the quickest way to get one in White.')],
    [7, 'oggetto', tr('The museum revives fossils. Your first fossil is waiting in the desert.')],
    [22, 'leggenda', tr('The old stone displayed as a relic wasn’t just any stone.')] ] },
  { id: 'pinwheel-forest', n: tr('Pinwheel Forest'), k: 'bosco', x: 77, y: 73, m: 6, d: tr('Outside, paths and fields to train in. Inside, a thick wood where the longest road is the richest.'), p: [
    [6, 'consiglio', tr('Timburr, Sawk and Throh live outside the wood: the answer to the second Gym. In White, Throh is the most common.')],
    [7, 'oggetto', tr('TM94 Rock Smash is given to you here; TM86 Grass Knot is along the outer path.')],
    [8, 'segreto', tr('A large moss-covered rock gives off a special energy: it makes Eevee evolve.')] ] },
  { id: 'rumination-field', n: tr('Rumination Field'), k: 'bosco', x: 70, y: 67, m: 19, d: tr('A clearing you can reach from only one exact point of the wood, where the silence has weight.'), p: [
    [19, 'leggenda', tr('Virizion (Lv. 42) appears here, but only after you’ve met the first of its companions, Cobalion.')] ] },
  { id: 'skyarrow-bridge', n: tr('Skyarrow Bridge'), k: 'ponte', x: 68, y: 82, m: 8, d: tr('The longest suspension bridge in the region. Trucks pass below, the city grows ahead.'), p: [
    [8, 'consiglio', tr('Walk it the first time. The camera does the rest.')] ] },
  { id: 'castelia-city', n: tr('Castelia City'), k: 'citta', x: 58, y: 89, m: 8, d: tr('Five piers, three great avenues, crowds at every hour. The biggest city in Unova.'), p: [
    [9, 'oggetto', tr('In the office skyscraper, beat the Trainers all the way to the top: the prize is the Exp. Share.')],
    [9, 'persona', tr('In the narrow alley there’s a hidden café where battles sometimes break out.')],
    [9, 'evento', tr('The ice cream stand on the pier: on some days Casteliacones sell out at once.')],
    [9, 'segreto', tr('The game’s authors work in one of the buildings. After the credits one of them challenges you.')],
    [9, 'evento', tr('Zorua: a man in the authors’ building hands it over only to those who have an event Celebi.')] ] },
  { id: 'liberty-garden', n: tr('Liberty Garden'), k: 'acqua', x: 62, y: 107, m: 9, d: tr('An islet with a lighthouse, reached by ferry and only with a special ticket.'), p: [
    [9, 'evento', tr('Victini (Lv. 15) is in the lighthouse basement. The Liberty Pass was an internet gift in 2011, no longer available today.')] ] },
  { id: 'route-4', n: tr('Route 4'), k: 'percorso', x: 60, y: 76, m: 10, d: tr('A highway being built in a sandstorm. In White, houses are growing at its sides.'), p: [
    [10, 'oggetto', tr('A worker gives you TM28 Dig: perfect for the fourth Gym.')],
    [10, 'consiglio', tr('The sand hurts anyone who isn’t Rock, Ground or Steel, every turn. Bring a reserve.')],
    [10, 'evento', tr('Cheren is waiting for you halfway.')] ] },
  { id: 'desert-resort', n: tr('Desert Resort'), k: 'rovina', x: 47, y: 73, m: 10, d: tr('Dunes, sleeping statues and the remains of something very big.'), p: [
    [10, 'consiglio', tr('Catch a Sandile: it solves the fourth Gym by itself and stays strong to the end.')],
    [10, 'segreto', tr('The strange statues among the ruins are not statues.')],
    [27, 'segreto', tr('With a RageCandyBar the statues wake up: they’re level 35 Darmanitan with the Zen Mode Ability.')] ] },
  { id: 'relic-castle', n: tr('Relic Castle'), k: 'rovina', x: 41, y: 67, m: 10, d: tr('The sand swallows you and carries you to the floor below. It used to be a palace.'), p: [
    [10, 'oggetto', tr('A visitor on the first floor lets you choose a fossil: Cover Fossil (Tirtouga) or Plume Fossil (Archen).')],
    [10, 'consiglio', tr('Yamask lives here: catch it early, it becomes one of the sturdiest walls in the region.')],
    [21, 'oggetto', tr('Deep down there’s TM26 Earthquake. It’s worth the descent all by itself.')],
    [27, 'leggenda', tr('In the deepest chamber, beyond a maze of sand, Volcarona (Lv. 70).')] ] },
  { id: 'nimbasa-city', n: tr('Nimbasa City'), k: 'citta', x: 62, y: 57, m: 11, d: tr('An amusement park, stadiums, musicals and a station whose trains are for battling.'), p: [
    [11, 'oggetto', tr('Help the old man in front of the gate: he gives you the Bicycle.')],
    [12, 'oggetto', tr('HM04 Strength: a man in the house northwest of the Pokémon Center gives it to you.')],
    [12, 'evento', tr('The Ferris wheel gives you a different riding companion depending on the season.')],
    [12, 'persona', tr('Musical Theater: props won’t help you win, but your Pokémon look gorgeous on stage.')],
    [12, 'consiglio', tr('You can battle athletes in the stadiums every day: it’s the handiest training in the middle of the game.')] ] },
  { id: 'battle-subway', n: tr('Battle Subway'), k: 'edificio', x: 65, y: 61, m: 12, d: tr('Seven battles in a row in a train car, then another ride, then yet another.'), p: [
    [12, 'consiglio', tr('Basic lines are played with three Pokémon brought to level 50. Battle Points buy rare items.')],
    [27, 'persona', tr('The two Subway Bosses, one in white and one in black, wait at the twenty-first battle.')] ] },
  { id: 'anville-town', n: tr('Anville Town'), k: 'citta', x: 10, y: 74, m: 12, d: tr('A small town of train lovers, at the end of a line nobody else takes.'), p: [
    [12, 'evento', tr('On weekends people trade on the bridge: items for other items.')],
    [12, 'segreto', tr('You can only get there from Nimbasa City’s station, on the Brown Line.')] ] },
  { id: 'route-16', n: tr('Route 16'), k: 'percorso', x: 76, y: 56, m: 12, d: tr('Short, quiet, with a wood that swallows the curious.'), p: [
    [12, 'consiglio', tr('Solosis, exclusive to White, lives here: slow, but with a special attack that few can take.')] ] },
  { id: 'lostlorn-forest', n: tr('Lostlorn Forest'), k: 'bosco', x: 81, y: 47, m: 12, d: tr('Those who enter without a goal find themselves at the exit without knowing how.'), p: [
    [12, 'segreto', tr('In the camper lives a woman who may not be what she seems.')],
    [12, 'evento', tr('Zoroark (Lv. 25) reveals itself only if you bring one of the three event legendary beasts.')] ] },
  { id: 'route-5', n: tr('Route 5'), k: 'percorso', x: 51, y: 56, m: 13, d: tr('Street performers, campers and a man with fiery hair watching the children play.'), p: [
    [13, 'persona', tr('You meet Alder here. Remember his face.')],
    [13, 'consiglio', tr('Minccino lives here: with a Shiny Stone it becomes one of the most fun attackers in the game.')] ] },
  { id: 'driftveil-drawbridge', n: tr('Driftveil Drawbridge'), k: 'ponte', x: 42, y: 57, m: 13, d: tr('A red drawbridge over the great channel.'), p: [
    [13, 'segreto', tr('The shadows racing across the bridge are Ducklett: step on them to meet one, or to find feathers that raise stats.')] ] },
  { id: 'driftveil-city', n: tr('Driftveil City'), k: 'citta', x: 31, y: 58, m: 13, d: tr('A port, a mine and a market. The only place where you’ll find certain very bitter roots.'), p: [
    [14, 'oggetto', tr('The market sells cheap herbal medicine. Pokémon hate it: it lowers their friendship.')],
    [15, 'oggetto', tr('Bianca challenges you and gives you HM02 Fly.')],
    [14, 'persona', tr('In one house they’ll trade a Blue-Striped Basculin for your Minccino.')] ] },
  { id: 'cold-storage', n: tr('Cold Storage'), k: 'edificio', x: 27, y: 67, m: 14, d: tr('Containers, icy floors and someone hiding right where it’s coldest.'), p: [
    [14, 'consiglio', tr('Vanillite lives in the grass outside: an Ice type will be very useful for the eighth Gym.')],
    [14, 'oggetto', tr('TM55 Scald is among the containers.')] ] },
  { id: 'route-6', n: tr('Route 6'), k: 'percorso', x: 25, y: 49, m: 15, d: tr('A stream, a season research center and Deerling that change color.'), p: [
    [15, 'persona', tr('At the season lab, show them a Deerling from every season: they study its forms.')],
    [15, 'consiglio', tr('That Poké Ball on the ground might have spores. Foongus pretends to be an item.')] ] },
  { id: 'mistralton-cave', n: tr('Mistralton Cave'), k: 'grotta', x: 17, y: 44, m: 19, d: tr('Dark, silent, with a room at the top that seems to be waiting for someone.'), p: [
    [19, 'oggetto', tr('TM80 Rock Slide is in here.')],
    [19, 'consiglio', tr('Axew, the tusked dragon: found only here.')],
    [19, 'leggenda', tr('In the Guidance Chamber, up high, Cobalion (Lv. 42). Meeting it frees its companions too.')] ] },
  { id: 'chargestone-cave', n: tr('Chargestone Cave'), k: 'grotta', x: 28, y: 40, m: 15, d: tr('Blue stones hanging in the air and threads of light along the walls.'), p: [
    [15, 'oggetto', tr('Professor Juniper gives you a Lucky Egg: have someone hold it right away, it increases the experience earned.')],
    [15, 'consiglio', tr('Joltik and Ferroseed are here. Once evolved, Ferroseed can stand up to almost any dragon.')],
    [15, 'segreto', tr('The cave’s magnetic field makes Nosepass and Magneton evolve.')] ] },
  { id: 'mistralton-city', n: tr('Mistralton City'), k: 'citta', x: 23, y: 31, m: 16, d: tr('A runway, hangars full of fruit crates and a wind that’s always behind you.'), p: [
    [17, 'oggetto', tr('TM40 Aerial Ace and TM58 Sky Drop are found in the city.')],
    [16, 'persona', tr('The growers behind the runway talk about a tower where people go to remember.')] ] },
  { id: 'route-7', n: tr('Route 7'), k: 'percorso', x: 32, y: 27, m: 16, d: tr('You walk on raised boardwalks, above a sea of very tall grass.'), p: [
    [16, 'persona', tr('In one house they’ll trade an Emolga for your Boldore.')],
    [27, 'leggenda', tr('During a storm the old woman in the house invites you in: from then on Thundurus (Lv. 40) roams the region.')] ] },
  { id: 'celestial-tower', n: tr('Celestial Tower'), k: 'edificio', x: 41, y: 31, m: 16, d: tr('The place where Unova remembers the Pokémon who are gone.'), p: [
    [16, 'consiglio', tr('Litwick lives only here. It’s slow to grow but becomes a terrifying special attacker.')],
    [16, 'oggetto', tr('TM65 Shadow Claw is on the way up.')],
    [17, 'segreto', tr('You can ring the bell again whenever you want. Its tone changes with the hours of the day.')] ] },
  { id: 'twist-mountain', n: tr('Twist Mountain'), k: 'grotta', x: 37, y: 19, m: 18, d: tr('A mountain dug in a spiral. In winter the snow opens passages that don’t exist in summer.'), p: [
    [18, 'oggetto', tr('Alder gives you HM03 Surf at the entrance.')],
    [18, 'evento', tr('In winter the piled-up snow lets you reach other levels of the quarry.')],
    [18, 'oggetto', tr('TM91 Flash Cannon is here.')],
    [27, 'oggetto', tr('A miner gives you a fossil from the older regions every day.')] ] },
  { id: 'icirrus-city', n: tr('Icirrus City'), k: 'citta', x: 50, y: 18, m: 18, d: tr('A city of marshes and mist. In winter it disappears under the snow.'), p: [
    [19, 'persona', tr('The Pokémon Fan Club measures friendship and gives away items.')],
    [19, 'oggetto', tr('The shop sells the most powerful, least accurate special moves: Blizzard, Fire Blast, Thunder.')] ] },
  { id: 'dragonspiral-tower', n: tr('Dragonspiral Tower'), k: 'rovina', x: 53, y: 8, m: 20, d: tr('The oldest building in the region. Nobody knows who built it, or why it’s still whole.'), p: [
    [20, 'consiglio', tr('In winter the snow creates alternative paths in the courtyard, where Druddigon hides.')],
    [20, 'segreto', tr('Inside lives Golett, a clay automaton that looks like part of the furniture.')],
    [26, 'leggenda', tr('If you can’t catch Zekrom when the time comes, you’ll find it again later at the top of this tower.')] ] },
  { id: 'route-8', n: tr('Route 8'), k: 'percorso', x: 62, y: 19, m: 20, d: tr('Rain, puddles and grass that never dries. In winter the water freezes.'), p: [
    [20, 'consiglio', tr('Karrablast and Shelmet evolve only when traded for each other.')],
    [22, 'evento', tr('Bianca challenges you before the bridge.')],
    [20, 'segreto', tr('A rock that’s always frozen, near Twist Mountain, makes Eevee evolve into its coldest form.')] ] },
  { id: 'moor-of-icirrus', n: tr('Moor of Icirrus'), k: 'acqua', x: 63, y: 10, m: 20, d: tr('Mud up to your knees and a Stunfisk under every step.'), p: [
    [20, 'segreto', tr('In winter the marsh freezes and you can reach some items on foot.')] ] },
  { id: 'tubeline-bridge', n: tr('Tubeline Bridge'), k: 'ponte', x: 71, y: 21, m: 22, d: tr('A steel tube with subway trains racing through it.'), p: [
    [22, 'evento', tr('On Friday nights a gang of bikers gathers here: their boss is a tough opponent.')] ] },
  { id: 'route-9', n: tr('Route 9'), k: 'percorso', x: 79, y: 23, m: 22, d: tr('The region’s shopping mall, with a parking lot full of bikers.'), p: [
    [22, 'oggetto', tr('The mall has almost everything, vitamins and battle items included.')],
    [22, 'consiglio', tr('Pawniard is around here: careful, it only evolves at level 52.')] ] },
  { id: 'challengers-cave', n: tr('Challenger’s Cave'), k: 'grotta', x: 82, y: 15, m: 22, d: tr('A completely dark cave where people come to train on purpose.'), p: [
    [22, 'consiglio', tr('Bring Flash and Surf: without them you’ll see half of the cave.')] ] },
  { id: 'opelucid-city', n: tr('Opelucid City'), k: 'citta', x: 89, y: 24, m: 22, d: tr('In White it’s a city of stone and wood, true to tradition. In Black it’s all lights and animated floors.'), p: [
    [23, 'persona', tr('Drayden and Iris tell the story of the two heroes. Listen to all of it.')],
    [23, 'segreto', tr('In Pokémon Black this city’s Gym Leader is someone else: your challenger is exclusive to White.')] ] },
  { id: 'route-10', n: tr('Route 10'), k: 'percorso', x: 90, y: 15, m: 24, d: tr('The last open stretch, with the river on one side and the mountain ahead.'), p: [
    [24, 'evento', tr('Your friends say goodbye in their own way: heal your team before moving on.')],
    [24, 'consiglio', tr('Rufflet, exclusive to White, lives here. It evolves late (Lv. 54) but it’s worth it.')] ] },
  { id: 'victory-road', n: tr('Victory Road'), k: 'grotta', x: 98, y: 11, m: 24, d: tr('Rock terraces linked by slides. If you fall, you’ve only discovered another way.'), p: [
    [24, 'oggetto', tr('TM02 Dragon Claw and TM93 Wild Charge are on the way up.')],
    [24, 'leggenda', tr('In the Trial Chamber, Terrakion (Lv. 42): it appears after you’ve met Cobalion.')],
    [24, 'consiglio', tr('Deino lives here. It takes level 50 and then 64, but in the end you have a three-headed dragon.')] ] },
  { id: 'pokemon-league', n: tr('Pokémon League'), k: 'edificio', x: 100, y: 4, m: 25, d: tr('Four staircases, four rooms, a statue in the middle.'), p: [
    [25, 'consiglio', tr('You can face the Elite Four in any order: start with the one who worries you most, while you still have all your medicine.')],
    [29, 'consiglio', tr('In the rematch their levels go beyond 70.')] ] },
  { id: 'ns-castle', n: tr('N’s Castle'), k: 'edificio', x: 105, y: 7, m: 26, d: tr('A palace that wasn’t on the maps. Some rooms say more than the people who live in them.'), p: [
    [26, 'consiglio', tr('Before the throne room two people heal your team. Talk to them.')],
    [26, 'segreto', tr('There’s a little bedroom full of toys. Stop and really look at it.')],
    [26, 'leggenda', tr('Zekrom (Lv. 50) battles at your side: catching it is almost guaranteed and it can join your party at once.')] ] },
  { id: 'route-17', n: tr('Route 17'), k: 'acqua', x: 118, y: 98, m: 19, d: tr('Very strong currents that choose your course for you.'), p: [
    [19, 'consiglio', tr('Try more than one starting point: every current leads to a different rock.')] ] },
  { id: 'route-18', n: tr('Route 18'), k: 'percorso', x: 104, y: 98, m: 19, d: tr('A remote beach with a little house and an unusual gift.'), p: [
    [19, 'oggetto', tr('A man in the house entrusts you with an egg: it hatches into Larvesta. It only evolves at level 59: raising it is an act of faith.')],
    [19, 'oggetto', tr('HM05 Waterfall is on the western side.')] ] },
  { id: 'p2-laboratory', n: tr('P2 Laboratory'), k: 'edificio', x: 94, y: 104, m: 19, d: tr('An abandoned laboratory on an island nobody likes to mention.'), p: [
    [19, 'oggetto', tr('TM24 Thunderbolt is just outside.')],
    [19, 'evento', tr('With Genesect in your party the scientist hands over the drives that change its move’s type.')] ] },
  { id: 'entralink', n: tr('Entralink'), k: 'bosco', x: 76, y: 37, m: 4, d: tr('In the middle of the region there’s a place you can only reach from the C-Gear, halfway to other people’s worlds.'), p: [
    [4, 'consiglio', tr('You can visit it from the C-Gear at any time. Pokémon met in dreams used to arrive here.')] ] },
  { id: 'marvelous-bridge', n: tr('Marvelous Bridge'), k: 'ponte', x: 101, y: 54, m: 27, d: tr('The tallest and quietest bridge, over the water that splits the region in two.'), p: [
    [27, 'segreto', tr('Sometimes, halfway across, there’s a girl. Then she’s gone.')],
    [27, 'persona', tr('Some guy sells an “extraordinary” Magikarp for 500 Pokémon Dollars. It’s a Magikarp.')] ] },
  { id: 'route-15', n: tr('Route 15'), k: 'percorso', x: 115, y: 52, m: 27, d: tr('Cliffs, little bridges and a trailer that’s a transport lab.'), p: [
    [27, 'oggetto', tr('The Poké Transfer Lab brings your Pokémon here from earlier DS games. You need a second DS.')],
    [27, 'persona', tr('They’ll trade a Rotom for your Ditto.')] ] },
  { id: 'white-forest', n: tr('White Forest'), k: 'bosco', x: 128, y: 51, m: 27, d: tr('Exclusive to White: it grows or empties depending on the people who live there. In Black, a metropolis stands in its place.'), p: [
    [27, 'segreto', tr('Every resident draws Pokémon into the grass that don’t exist elsewhere in Unova.')],
    [27, 'consiglio', tr('Talk to the residents often: if you neglect them, they leave.')] ] },
  { id: 'route-14', n: tr('Route 14'), k: 'percorso', x: 137, y: 43, m: 27, d: tr('Fog, waterfalls and terraces of rock.'), p: [
    [27, 'consiglio', tr('With Waterfall you reach the path to Abundant Shrine.')] ] },
  { id: 'abundant-shrine', n: tr('Abundant Shrine'), k: 'rovina', x: 127, y: 41, m: 27, d: tr('A small shrine among the rice fields, dedicated to the one who makes crops grow.'), p: [
    [27, 'leggenda', tr('Bring Tornadus and Thundurus together: Landorus (Lv. 70) comes to separate them. Tornadus has to come from Pokémon Black.')] ] },
  { id: 'undella-town', n: tr('Undella Town'), k: 'citta', x: 143, y: 29, m: 27, d: tr('A seaside resort: full in summer, deserted in the other seasons.'), p: [
    [27, 'persona', tr('Cynthia, Champion of another region, stays in one of the villas. Her Garchomp is level 77.')],
    [27, 'oggetto', tr('HM06 Dive: a girl in front of the villa gives it to you.')],
    [27, 'persona', tr('They’ll trade a Munchlax for your Cinccino.')] ] },
  { id: 'undella-bay', n: tr('Undella Bay'), k: 'acqua', x: 152, y: 33, m: 27, d: tr('Shallow blue water, with four dark patches on the bottom.'), p: [
    [27, 'evento', tr('The wildlife changes a lot with the season: check the table before you fish.')] ] },
  { id: 'abyssal-ruins', n: tr('Abyssal Ruins'), k: 'rovina', x: 154, y: 42, m: 27, d: tr('Four sunken floors, each smaller than the last. The walls are covered in writing.'), p: [
    [27, 'oggetto', tr('Ancient treasures a collector pays a fortune for, and almost all the Plates.')],
    [27, 'consiglio', tr('The current throws you out after a certain number of steps: plan your route before you go in.')] ] },
  { id: 'route-13', n: tr('Route 13'), k: 'percorso', x: 133, y: 22, m: 27, d: tr('A beach and windswept cliffs.'), p: [
    [27, 'oggetto', tr('TM29 Psychic is here.')],
    [27, 'persona', tr('A man looks for items on the beach: drop by every day, he gives away what he finds.')] ] },
  { id: 'lacunosa-town', n: tr('Lacunosa Town'), k: 'citta', x: 122, y: 24, m: 27, d: tr('A walled town where nobody leaves the house at night.'), p: [
    [27, 'leggenda', tr('Go into the houses and ask why. The elders remember.')] ] },
  { id: 'giant-chasm', n: tr('Giant Chasm'), k: 'grotta', x: 118, y: 12, m: 28, d: tr('A crater with a wood inside. Something fell here once.'), p: [
    [28, 'leggenda', tr('Kyurem (Lv. 75) is at the end of the inner cave. Save before you get close.')],
    [28, 'oggetto', tr('TM13 Ice Beam and TM03 Psyshock are in the area.')],
    [28, 'consiglio', tr('Clefairy, Piloswine and other Pokémon of older generations live here.')] ] },
  { id: 'route-12', n: tr('Route 12'), k: 'percorso', x: 113, y: 28, m: 27, d: tr('Hills, flowers, beetles.'), p: [ [27, 'consiglio', tr('Here you’ll find Bug-type Pokémon from other regions, such as Heracross or Pinsir: check which ones appear in White.')] ] },
  { id: 'village-bridge', n: tr('Village Bridge'), k: 'ponte', x: 106, y: 30, m: 27, d: tr('A bridge people built houses on two hundred years ago, and never left.'), p: [
    [27, 'segreto', tr('There’s music here: find the musicians scattered along the bridge and the melody becomes complete.')] ] },
  { id: 'route-11', n: tr('Route 11'), k: 'percorso', x: 98, y: 28, m: 27, d: tr('A waterfall, a camper, clear water.'), p: [ [27, 'consiglio', tr('An area rich in Pokémon from other regions: ideal for the National Pokédex.')] ] },
]
export const luogo = (id: string) => LUOGHI.find(l => l.id === id)!
// Strade del plastico: si disegnano solo quando entrambi i capi sono raggiungibili.
export const STRADE: [string, string][] = [
  ['nuvema-town', 'route-1'], ['route-1', 'accumula-town'], ['accumula-town', 'route-2'], ['route-2', 'striaton-city'], ['striaton-city', 'dreamyard'],
  ['striaton-city', 'route-3'], ['route-3', 'wellspring-cave'], ['route-3', 'nacrene-city'], ['nacrene-city', 'pinwheel-forest'], ['pinwheel-forest', 'rumination-field'],
  ['pinwheel-forest', 'skyarrow-bridge'], ['skyarrow-bridge', 'castelia-city'], ['castelia-city', 'liberty-garden'], ['castelia-city', 'route-4'], ['route-4', 'desert-resort'],
  ['desert-resort', 'relic-castle'], ['route-4', 'nimbasa-city'], ['nimbasa-city', 'route-16'], ['route-16', 'lostlorn-forest'], ['nimbasa-city', 'route-5'],
  ['route-5', 'driftveil-drawbridge'], ['driftveil-drawbridge', 'driftveil-city'], ['driftveil-city', 'cold-storage'], ['driftveil-city', 'route-6'], ['route-6', 'mistralton-cave'],
  ['route-6', 'chargestone-cave'], ['chargestone-cave', 'mistralton-city'], ['mistralton-city', 'route-7'], ['route-7', 'celestial-tower'], ['route-7', 'twist-mountain'],
  ['twist-mountain', 'icirrus-city'], ['icirrus-city', 'dragonspiral-tower'], ['icirrus-city', 'route-8'], ['route-8', 'moor-of-icirrus'], ['route-8', 'tubeline-bridge'],
  ['tubeline-bridge', 'route-9'], ['route-9', 'challengers-cave'], ['route-9', 'opelucid-city'], ['opelucid-city', 'route-10'], ['route-10', 'victory-road'], ['victory-road', 'pokemon-league'],
  ['pokemon-league', 'ns-castle'], ['opelucid-city', 'route-11'], ['route-11', 'village-bridge'], ['village-bridge', 'route-12'], ['route-12', 'lacunosa-town'], ['lacunosa-town', 'giant-chasm'],
  ['lacunosa-town', 'route-13'], ['route-13', 'undella-town'], ['undella-town', 'undella-bay'], ['undella-bay', 'abyssal-ruins'], ['undella-town', 'route-14'], ['route-14', 'abundant-shrine'],
  ['route-14', 'white-forest'], ['white-forest', 'route-15'], ['route-15', 'marvelous-bridge'], ['marvelous-bridge', 'route-16'], ['route-1', 'route-17'], ['route-17', 'route-18'], ['route-18', 'p2-laboratory'],
]
