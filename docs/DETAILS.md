# Taccuino di Unima, in detail

Everything that's inside, how it's published and where things are. To get started the [README](../README.md) is enough. [In italiano](DETAILS.it.md)

## What's inside

- **A 3D paper model** of Unova: moving sea, wind, little boats, flocks, street lamps at night. The Pokémon of the areas you've opened stroll on it, and 18 glowing sheets are hidden around for you to find.
- **Full-screen map**: pages are a card that opens when needed and closes with ✕, Esc or by dragging it down. When you arrive somewhere the map moves in calmly and stops, with north up. Instead of a marker there's your character, boy or girl, walking along the roads with a partner behind.
- **Live scenes**: 3D scenes at eye level, each with its own setting. Step into the tall grass and meet who really lives there, with the right odds; see every Pokémon at its real size next to you; rehearse the battle against gym leaders and rivals; take a group photo of the team.
- **The sky**: time, season and weather colour the whole app, from the pages to the music. There are 112 atmospheres; they follow the clock, or you choose them from the little window at the top.
- **Journey**: 31 stops, from the first choice to the return to the League, drawn like an underground line.
- **Places**: items, people, secrets, and encounters with odds for each season.
- **Pokédex** with fifth-generation values, evolutions, moves, weaknesses, and, for each of the 156 from Unova, where the name and the idea come from.
- **Team**: builder, coverage gaps, simulated match-ups against the next challenge, ready-made teams for each starter.
- **Challenges**: gym leaders, rivals and League, with a plan for each.
- **Miniature towns**: houses, shops, skyscrapers, Striaton's school, Nacrene's museum, Nimbasa's Ferris wheel. Every building has its own plot: nothing cuts into roads, trees or landmarks, and a test checks it.
- **Legends**: 20 tales told flying over the model, 5 of them hidden.
- **Encyclopedia**: 88 entries in seven constellations that light up as you read them, also in a 3D planetarium you turn with a finger. Plus a dictionary of moves, abilities, natures, items and egg groups, the best places to train, and a search over everything.
- **Tools**: catch calculator, type chart, things to collect, seasons, a guessing game.
- Music and ambient sounds generated on the spot, and offline use.
- **Battles from the 3DS, like a cartoon**: every entrance, hit and KO waits its turn, with camera shots, slow motion and effects by type. A tag always says who's in front of you: wild, trainer, rival or gym leader. It can be calmed down in Options.
- **The path through a gym**: the hall, the trainers beaten, the leader. It's worked out from the battles won in there and from the badge, because the 3DS doesn't say how far the puzzle has got.
- **Inside the buildings**: when you go through a door on the 3DS, the notebook goes in too. Gyms, museum, subway, theater, laboratory, houses and shops have their own 3D room. It recognises the Pokémon Center the first time you heal the team, and you watch the healing live. If it doesn't know a place it asks, and remembers.
- **Professor Juniper**: she drops by when you arrive somewhere, find something, catch a new species or win a badge, and says one short thing. She doesn't repeat herself, gives nothing away, and what she said stays in the encyclopedia's notes.
- **Saves**: automatic at every stop and badge, by hand whenever you like (button on the map or Ctrl+S), to load, undo, download and open elsewhere.
- **From the 3DS** (experimental): the real game live in the notebook, over your home Wi-Fi. Or open the .sav file. Inside you'll find your partners' cards, the Boxes, the badge case and a diary that writes itself.

## Two languages

The app is in English and Italian: the choice is on the cover and in Options. It doesn't depend on the language of the game: any ROM works with either one.

English texts are written in the code, inside `tr()`, and double as the key; the Italian ones are in `src/i18n/it.json` and `src/data/gen/names.it.json`. `src/tests/dictionary.test.ts` fails if a text is missing on either side. To add a language you'd add those two files and an entry in `src/i18n/index.ts`.

The code is in English too, with a few exceptions made on purpose:

- **What's saved**: the browser and save files keep the first field names, which are Italian, so that saves made on day one open for good. `src/lib/stored.ts` is the only place that knows both.
- **Identifiers of contents** (challenges, encyclopedia entries, legends), for the same reason.
- **Older names that others rely on**: the service still answers its first addresses, and `npm run gioca`, `finto3ds` and `diretta` still work. The `SEGRETO`, `SITI` and `VITE_DIRETTA` variables keep their names because they're already set on the server.

## Running it

```bash
npm install
npm run dev      # development
npm run build    # final version in dist/
npm run play     # final version, open to your phone and 3DS too
npm run fake3ds  # a fake 3DS, to see the live feed without a console
npm run live     # the live service, as on Render
npm test         # includes the automatic spoiler check
```

`dist/` is a static site: any hosting will do. On a phone, "Add to Home Screen" installs it as an app.

## Releasing

- **Site, on Render.** `render.yaml` describes the `animaletti` site: at every push to `main` Render runs the checks again (`npm run test:site`), builds and publishes. The first time, connect it from Render's dashboard with *New*, *Blueprint*, choosing this repository. The address is public, but it asks search engines not to list it.
- **Live feed from the 3DS, on Render.** `animaletti-diretta` is a small free service (`bridge/service.ts`): the 3DS connects to it by itself and the site listens. It restarts only when its own code changes. Its address is written in `render.yaml` and in `mod3ds/module/line.h`: if it changes, the SD card must be built again.
- **3DS files, on GitHub Actions.** `.github/workflows/mod-3ds.yml` starts when the mod changes, or by hand. It tests the module, then builds everything and leaves `sd-card` to download. To publish a [release](https://github.com/filippoitaliano/taccuino-di-unima/releases), choose *Run workflow* and write a version, or push a tag such as `3ds-v0.1.0`: it comes out only if every test passes, with the notes in `mod3ds/RELEASE.md`.

The site's saves and those of `localhost` are separate; move them with "Download everything".

## No spoilers, for real

Every piece of content has a minimum stop. `src/tests/spoiler.test.ts` reads every text and fails if one names a place or a Pokémon found later on. The few deliberate exceptions are in `src/tests/allowed.ts`.

## Saves

Every stop you reach leaves an automatic save; you make the others, with a name if you like. Loading one brings the journey back (stop, Pokédex, team, challenges, sheets) and leaves preferences alone. Before loading, correcting the stop or starting over, the notebook puts aside a copy of the current game.

Saves stay in the browser where you make them. "Download everything" creates a `.json` file with the whole list and the images you added: open it on another device from the cover or from the Saves page. Importing adds to the list and doesn't touch the current game; if an imported save is further ahead than you are, its name stays covered until you load it.

The logic is in `src/lib/saves.ts`, the tests in `src/tests/saves.test.ts`.

## From the 3DS

The "From the 3DS" section shows place, team with real HP and the opponent in battle, and moves the journey forward when you win a badge. It only adds: it never removes anything from the notebook, and it saves a copy before following a game.

With the bag and the console's clock it can also suggest the right Ball, healing, TMs to teach, who's missing in the area and the shortest way, flying if someone knows Fly. The game's weather isn't read: the notebook's sky is an atmosphere, except for the sand in the desert.

Partners come in one by one too (nature, talent, effort values, where you met), along with PC Boxes, Day Care and one-off encounters already done. The diary notes catches, evolutions and badges, and "Relive the journey" goes through them on the model.

As you play the notebook **moves by itself**: it steps into battles and grass, shows items, catches, levels and evolutions, follows you around. It doesn't interrupt someone typing and doesn't reopen what you closed by hand. Turn it all off with the lightning bolt on the map, or one part at a time in Options. The 3DS doesn't say when you step on grass: the scene opens when a Pokémon appears. The direction is in `src/ui/director.ts`, the comparison between one moment and the next in `src/lib/events.ts`.

- **With the .sav file**, right away: open it in "Saves" or in "From the 3DS". It's read in the browser and stays on the device.
- **Live**: you need a module on the SD card. The 3DS connects to the site by itself; or to a home computer with `npm run play`. Guide, limits and what has been tested: [mod3ds/README.md](../mod3ds/README.md).

The bridge lives in `bridge/`, the game reader in `src/lib/gen5.ts`, the module in `mod3ds/`. On a static host there's no bridge, and reading the .sav remains.

## Making it readable

`src/lib/atmosphere.ts` computes the colours of every sky and corrects the texts until they can be read: `src/tests/atmosphere.test.ts` checks the contrast of every combination.

The battle rehearsal uses average damage, without items, status moves or critical hits: it's a hint, not a guarantee.

If the model stutters, turn off the miniature effects in Options. The app notices anyway and lightens itself.

## Data

The files in `src/data/gen` come from the CSVs of the [PokeAPI](https://github.com/PokeAPI/pokeapi) project, taken back to the fifth generation:

```bash
node scripts/build-data.mjs <csv-folder>
```

Coordinates, tips, tales and encyclopedia are written by hand in the files of `src/data`. The name origins in `inspirations.ts` are the ones most widely shared among fans, not official statements.
