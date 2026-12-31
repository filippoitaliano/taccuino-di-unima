// Leggende di Unima raccontate con parole nostre. Ogni passo può spostare la camera su un luogo del plastico.
import { tr } from '../i18n'
export interface Leggenda { id: string; m: number; titolo: string; sotto: string; nascosta?: boolean; passi: { l: string; t: string }[] }
export const LEGGENDE: Leggenda[] = [
  { id: 'venti', m: 0, titolo: tr('A region made of clouds'), sotto: tr('Why the towns have these names'), passi: [
    { l: 'nuvema-town', t: tr('Nuvema. There’s a nuvem in it, a cloud in Portuguese: the very first one, before it decides where to go. Whoever named the map gave almost every town a piece of sky.') },
    { l: 'accumula-town', t: tr('Further on the clouds pile up. Hidden in the names are cumulus, stratus, nacreous clouds, castellanus, nimbus, cirrus.') },
    { l: 'accumula-town', t: tr('Keep them in mind as you travel. The higher the road climbs, the higher the clouds: the last ones float above all others, made of nothing but ice.') } ] },
  { id: 'ascolta', m: 1, titolo: tr('The boy who listens'), sotto: tr('First encounter in the square'), passi: [
    { l: 'accumula-town', t: tr('In the square a man in a robe asks the crowd to free their Pokémon. He speaks well. That’s exactly the problem.') },
    { l: 'accumula-town', t: tr('Then a boy comes up and says he can hear your partner’s voice. He doesn’t say it to amaze you: he seems amazed that you can’t.') },
    { l: 'accumula-town', t: tr('Unova is the first region to ask the question out loud: what if catching were wrong? The game won’t answer you right away. Keep an eye on who asks the question, and on who uses it.') } ] },
  { id: 'fumo', m: 4, titolo: tr('The smoke of dreams'), sotto: tr('Munna, Musharna and a stubborn scientist'), passi: [
    { l: 'dreamyard', t: tr('The Dreamyard was a laboratory. Someone was looking for energy, then an accident, then nothing. What’s left are half-walls and Pokémon that feed on dreams.') },
    { l: 'dreamyard', t: tr('Musharna puffs out a mist that takes the shape of dreams. That’s why, here, those with something to hide saw the very person they feared the most.') },
    { l: 'entralink', t: tr('Fennel wanted to turn that smoke into a bridge: putting a Pokémon to sleep in one world and waking another in yours. For a few years, through the internet, it really happened.') } ] },
  { id: 'newyork', m: 9, titolo: tr('The real city under the city'), sotto: tr('Where Unova comes from'), passi: [
    { l: 'skyarrow-bridge', t: tr('Earlier regions looked to Japan. Unova looks to New York and its surroundings: suspension bridges, piers, the subway, skyscrapers.') },
    { l: 'castelia-city', t: tr('Castelia City is the tip of Manhattan, seen by someone walking into it for the first time. People don’t look at you: they’re in a hurry. It’s a deliberate choice, and it makes you feel small.') },
    { l: 'liberty-garden', t: tr('Offshore, an islet with a lighthouse. To the north, a district of lights and stages. A drawbridge, a market, an airport. And in the middle a desert, which New York doesn’t have: Unova is a dream of that city, not its photograph.') } ] },
  { id: 'vittoria', m: 9, titolo: tr('The lighthouse and the victory'), sotto: tr('Pokémon number zero'), nascosta: true, passi: [
    { l: 'liberty-garden', t: tr('In Unova’s Pokédex the numbering doesn’t start from one. It starts from zero, and zero is Victini.') },
    { l: 'liberty-garden', t: tr('The story goes that two centuries ago a very rich man bought the whole island and hid Victini in the lighthouse basement. Not out of cruelty: he was afraid of what others would do with a Pokémon that grants victory.') },
    { l: 'liberty-garden', t: tr('It’s the whole region’s dilemma, in miniature: is protecting someone by locking them up still protecting them?') } ] },
  { id: 'reggia', m: 10, titolo: tr('A palace under the sand'), sotto: tr('Masks, guardians, sarcophagi'), passi: [
    { l: 'relic-castle', t: tr('Where there’s sand now, there was a civilization. The walls say so, and so do the Pokémon that stayed.') },
    { l: 'relic-castle', t: tr('Yamask carries a mask: it was its face when it was a person. Sometimes it looks at it and cries. It’s one of the saddest ideas ever hidden in a Pokédex.') },
    { l: 'desert-resort', t: tr('Sigilyph still flies over the same route, repeating its patrol to protect a city that no longer exists. Nobody told it that it can stop.') } ] },
  { id: 'ruota', m: 12, titolo: tr('The Ferris wheel'), sotto: tr('A confession a hundred feet up'), passi: [
    { l: 'nimbasa-city', t: tr('N adores the wheel: the motion, the mechanics, the perfection of the circle. He invites you aboard to look together for whoever you’re chasing.') },
    { l: 'nimbasa-city', t: tr('At the top, where you can’t get off, he tells you who he is: the king of Team Plasma. He says it gently, as if it were good news.') },
    { l: 'nimbasa-city', t: tr('Notice one thing: he never threatens you. He wants to convince you. He’s an opponent who hopes he’s wrong, or at least hopes to find someone who can prove it.') } ] },
  { id: 'campana', m: 17, titolo: tr('The tower that remembers'), sotto: tr('Bells, candles, farewells'), passi: [
    { l: 'celestial-tower', t: tr('You climb between rows of gravestones. Some bring flowers, some train, some just sit. In Unova, death has an address.') },
    { l: 'celestial-tower', t: tr('Litwick’s little flame seems to light the way for travelers. In truth it feeds on the life force of whoever follows it. And yet it’s adorable: that’s the trap.') },
    { l: 'celestial-tower', t: tr('At the top, the bell. They say its sound reveals the character of whoever rings it, and that it calms spirits. Ring it at night, then come back by day. It isn’t the same sound.') } ] },
  { id: 'spade', m: 19, titolo: tr('Three against an army'), sotto: tr('The musketeers of Unova'), passi: [
    { l: 'mistralton-cave', t: tr('A war between humans set a forest on fire. The Pokémon who lived there were trapped in the flames.') },
    { l: 'twist-mountain', t: tr('Three of them came. One led the escape by its presence alone, one broke through the walls that blocked the way, one turned the flames aside, swift as the wind.') },
    { l: 'pinwheel-forest', t: tr('They have avoided people ever since. That’s why you must find Cobalion first: only when it accepts you will the others let you come near.') },
    { l: 'pinwheel-forest', t: tr('There are whispers of a fourth, a colt orphaned in that fire and raised by them. It exists in your game, but no road leads to it.') } ] },
  { id: 'fossile', m: 19, titolo: tr('The island with no signs'), sotto: tr('P2 Laboratory'), nascosta: true, passi: [
    { l: 'p2-laboratory', t: tr('Far from everything, Team Plasma had a laboratory. A scientist brought a three-hundred-million-year-old predator back to life and mounted a cannon on its back.') },
    { l: 'p2-laboratory', t: tr('N discovered the project and ordered it shut down: to him that wasn’t liberation, it was the opposite. The scientist stayed there, finishing the work alone.') },
    { l: 'p2-laboratory', t: tr('It’s one of the few places where you see N say no to his own people. Keep it in mind, it will matter later.') } ] },
  { id: 'eroi', m: 23, titolo: tr('Two heroes, a single dragon'), sotto: tr('Truth and ideals'), passi: [
    { l: 'opelucid-city', t: tr('In the beginning there was one dragon and two heroes: twin brothers. Together they founded Unova.') },
    { l: 'dragonspiral-tower', t: tr('Then they quarreled. The elder sought truth, the younger ideals. The dragon, who loved them both, split in two: Reshiram, white, followed truth; Zekrom, black, followed ideals.') },
    { l: 'relic-castle', t: tr('Neither could win, because neither was wrong. They stopped. But their sons began again, and the two dragons reduced the region to ashes before falling asleep in two stones.') },
    { l: 'opelucid-city', t: tr('Now you have the Dark Stone. The dragon of ideals doesn’t choose whoever is right: it chooses whoever is willing to build a world that isn’t there yet.') } ] },
  { id: 'nero', m: 27, titolo: tr('Why White’s dragon is black'), sotto: tr('The reversal everything rests on'), passi: [
    { l: 'ns-castle', t: tr('You’re playing Pokémon White and your partner is a black dragon. It isn’t a trick of the cover: the story is about opposites that contain each other.') },
    { l: 'ns-castle', t: tr('The names whisper it: in Japanese shiro is white, kuro is black. You can hear them inside Reshiram and Zekrom.') },
    { l: 'ns-castle', t: tr('N brings the truth: Pokémon suffer, he saw it with his own eyes. You bring an ideal: that people and Pokémon are better together. In the end you don’t win because he’s lying. You win because his truth is incomplete.') } ] },
  { id: 'cameretta', m: 27, titolo: tr('The little bedroom'), sotto: tr('The saddest room in the castle'), nascosta: true, passi: [
    { l: 'ns-castle', t: tr('A toy train, a basketball hoop, a skateboard. A child’s room with a music box tune that keeps getting stuck. Some of the toys have claw marks.') },
    { l: 'ns-castle', t: tr('This is where N grew up. Ghetsis surrounded him only with Pokémon that people had hurt, so that he would never know any others. He built a made-to-measure truth around him, then put a crown on his head.') },
    { l: 'ns-castle', t: tr('Anthea and Concordia, the two women who heal you in the castle, truly loved him. They knew. It’s the reason they don’t ask you to stop.') },
    { l: 'ns-castle', t: tr('Read the whole game again from here: every time N asked you to listen to your Pokémon, he was discovering that the world wasn’t the way he’d been told.') } ] },
  { id: 'saggi', m: 27, titolo: tr('After the castle'), sotto: tr('The Seven Sages and the Shadow Triad'), passi: [
    { l: 'nuvema-town', t: tr('Looker, of the International Police, asks you to find the Sages still on the run. They’re scattered across places you’ve already visited: seeing them again now feels different.') },
    { l: 'cold-storage', t: tr('Some believed in the cause, others only wanted to rule. Listen to them before you have them arrested: they’re the confession Ghetsis will never make.') },
    { l: 'nimbasa-city', t: tr('The Shadow Triad, on the other hand, answer to no law. They owe their lives to Ghetsis and spend them for him. They’ll even bring you the dragons’ orbs: not out of friendship, but to settle a debt.') } ] },
  { id: 'tempesta', m: 27, titolo: tr('Wind, thunder, earth'), sotto: tr('The shrine among the rice fields'), passi: [
    { l: 'route-7', t: tr('Two mischievous spirits raced across the sky: one brought hurricanes, the other lightning. Wherever they passed, crops were flattened.') },
    { l: 'abundant-shrine', t: tr('Landorus came down to stop them. Where it walks, the soil turns fertile again: that’s why the farmers built it a shrine and not a statue.') },
    { l: 'abundant-shrine', t: tr('In your version only Thundurus roams. To see Landorus you need both of the quarreling pair, and so the help of someone who plays Black. This legend too, in its own way, is about making peace.') } ] },
  { id: 'bianconero', m: 27, titolo: tr('The city you don’t have'), sotto: tr('White Forest and Black City'), passi: [
    { l: 'white-forest', t: tr('In your version, to the east, there’s a forest. In a friend’s, on the very same spot, a metropolis of merchants and neon.') },
    { l: 'white-forest', t: tr('There you buy, here you grow. Both live on people: neglect them and they empty out. Neither of the two is the right one.') },
    { l: 'opelucid-city', t: tr('Opelucid City changes too: stone and wood for you, light and metal for them. And speaking of opposites: the Gym doesn’t have the same Leader.') } ] },
  { id: 'bambina', m: 27, titolo: tr('The girl on the bridge'), sotto: tr('Marvelous Bridge'), nascosta: true, passi: [
    { l: 'marvelous-bridge', t: tr('You cross the bridge and for an instant, halfway, there’s a girl. She doesn’t speak. One step later she’s gone.') },
    { l: 'marvelous-bridge', t: tr('People who live nearby remember a girl who used to play there with her Abra. The game explains nothing else, and points no arrow at it.') },
    { l: 'marvelous-bridge', t: tr('Fans and the curious have joined the dots in different ways. What’s certain is that someone programmed a ghost, and never wrote it down anywhere.') } ] },
  { id: 'notte', m: 28, titolo: tr('Lacunosa’s night'), sotto: tr('The walls aren’t there to stop people'), passi: [
    { l: 'lacunosa-town', t: tr('In Lacunosa Town, when it gets dark, you go home. The wall around the town is ancient, and the elders aren’t joking when they explain it.') },
    { l: 'giant-chasm', t: tr('Something fell from the sky and opened a crater. In it lived a creature that came at night with the freezing wind and carried off people and Pokémon.') },
    { l: 'giant-chasm', t: tr('Kyurem is Dragon and Ice, and it’s asymmetrical, as if something were missing. Many think it’s what remained of the original dragon after truth and ideals left it.') },
    { l: 'giant-chasm', t: tr('The game doesn’t confirm it. But try thinking about it while you look at it: an empty body, waiting. Neither white nor black.') } ] },
  { id: 'abissi', m: 28, titolo: tr('Four floors under the sea'), sotto: tr('The inscriptions of the Abyssal Ruins'), nascosta: true, passi: [
    { l: 'abyssal-ruins', t: tr('Under the bay there’s a stepped building, narrower on every floor. Its walls are covered in a script nobody in the game can read.') },
    { l: 'abyssal-ruins', t: tr('Players deciphered it symbol by symbol. Some texts are reversed, others speak of prime numbers. What they say isn’t a curse: it’s gratitude to a king and to Pokémon.') },
    { l: 'abyssal-ruins', t: tr('Every time you take too many steps, the water carries you out. The place lets you look, not stay.') } ] },
  { id: 'resta', m: 30, titolo: tr('What remains'), sotto: tr('The last page'), passi: [
    { l: 'nuvema-town', t: tr('Three friends set out together. One wants to become strong and discovers he doesn’t know why. One discovers she isn’t strong, and finds her way all the same. The other is you.') },
    { l: 'pokemon-league', t: tr('Alder had lost his first partner and had stopped taking himself seriously. N had been given everything except someone to talk to. The journey changed them at least as much as it changed you.') },
    { l: 'nuvema-town', t: tr('Truth or ideals? The region’s answer is: listen first. Then set out anyway.') } ] },
]

// Fogli nascosti nel plastico: si trovano esplorando la mappa.
export interface Foglio { id: string; l: string; dx: number; dy: number; t: string }
export const FOGLI: Foglio[] = [
  { id: 'f1', l: 'nuvema-town', dx: 4, dy: 1, t: tr('The seasons change every real month. In a year Unova lives three springs, three summers, three autumns and three winters.') },
  { id: 'f2', l: 'accumula-town', dx: -5, dy: 1, t: tr('Until the credits you’ll only meet Pokémon never seen before: 156 new species, no old acquaintances. It only ever happened in Unova.') },
  { id: 'f3', l: 'striaton-city', dx: -5, dy: -3, t: tr('On the routes the music has one more instrument while you walk. Stop for a moment: the drums stop with you.') },
  { id: 'f4', l: 'wellspring-cave', dx: 3, dy: -3, t: tr('When one of your Pokémon is about to give in, the classic alarm becomes a real piece of music. Here, fear has rhythm.') },
  { id: 'f5', l: 'pinwheel-forest', dx: -4, dy: 4, t: tr('From this region on, TMs are no longer used up. Before Unova, every disc worked only once.') },
  { id: 'f6', l: 'castelia-city', dx: 5, dy: 4, t: tr('Three dancers practice around Castelia City. Bring them back together: they’ll thank you with something concrete.') },
  { id: 'f7', l: 'desert-resort', dx: -4, dy: 5, t: tr('Fifty years ago something crashed in the desert. They say a Pokémon arrived that way. Nobody ever said which.') },
  { id: 'f8', l: 'nimbasa-city', dx: 5, dy: 2, t: tr('When a Gym Leader is down to a single Pokémon, the music changes. It isn’t tension: it’s your victory theme, starting early.') },
  { id: 'f9', l: 'driftveil-city', dx: -6, dy: 1, t: tr('White favors rotation battles, Black triple ones. Same region, two different ways to take the field.') },
  { id: 'f10', l: 'chargestone-cave', dx: 4, dy: -2, t: tr('Klink suddenly appeared in this cave about a century ago. Before that, the records don’t have a single line.') },
  { id: 'f11', l: 'celestial-tower', dx: 4, dy: 2, t: tr('Certain clay giants wear a seal on their chest. Those who studied them advise against removing it.') },
  { id: 'f12', l: 'icirrus-city', dx: -5, dy: 2, t: tr('In winter the snow covers doors and fences and opens new ways. If your DS says April, August or December, come back here.') },
  { id: 'f13', l: 'opelucid-city', dx: 5, dy: 1, t: tr('At the heart of every old dojo there’s a saying about those who fall. Here there’s only one: ask your dragon.') },
  { id: 'f14', l: 'route-18', dx: -4, dy: -3, t: tr('When ash darkened the sky, they say an insect of fire took the place of the sun.') },
  { id: 'f15', l: 'ns-castle', dx: 4, dy: 3, t: tr('N is only the initial. The full name recalls a natural harmony: someone chose it the way you choose a title, not a name.') },
  { id: 'f16', l: 'undella-town', dx: -4, dy: -4, t: tr('In summer the villas fill with rich and very strong Trainers. In the other seasons only the waves remain.') },
  { id: 'f17', l: 'white-forest', dx: 4, dy: 4, t: tr('The forest grows with people. A wood that needs neighbors: in what other region have you seen that?') },
  { id: 'f18', l: 'giant-chasm', dx: 5, dy: -1, t: tr('White, black, and ice in between. Three dragons, a single empty place.') },
]
