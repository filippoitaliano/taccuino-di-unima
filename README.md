![Taccuino di Unima: a 3D model of the region, with a 3DS linked to the map](docs/cover.jpg)

# Taccuino di Unima

**A travel companion for Pokémon White that follows your game live from a 3DS.** You play on the console, and a 3D map on your phone or computer moves with you: where you are, your team, your battles.

> **Unofficial fan project.** Not affiliated with, sponsored or approved by Nintendo, Creatures, GAME FREAK or The Pokémon Company. No game, no ROMs, no Nintendo services: see the [disclaimer](#disclaimer).

[**Open the app**](https://animaletti.onrender.com) · [Connect your 3DS](mod3ds/README.md) · [3DS files](https://github.com/filippoitaliano/taccuino-di-unima/releases) · [All the details](docs/DETAILS.md) · [Italiano](README.it.md)

| | |
| --- | --- |
| ![The live page, with the team and its real HP](docs/live.jpg) | ![A two-on-two battle, seen from the app](docs/battle.jpg) |
| **Live.** Location, team and HP come from the real game. | **Battles, cartoon style.** Every entrance and hit gets its own shot. |

The app speaks English and Italian: pick one on the cover or in Options. Either works with a game in any language. "Taccuino di Unima" is Italian for "Unova Notebook".

## How the 3DS talks to a website

A 2010 DS game can't connect to a modern website. Here a small module runs next to the game, reads its state from memory and sends it out on its own, with no computer in between.

```mermaid
flowchart LR
  G["Pokémon White<br>on a 3DS"] -->|reads memory| M["ARM7 module<br>mod3ds/"]
  M -->|WebSocket over TLS 1.3| S["Live service<br>bridge/service.ts"]
  M -.->|UDP, if a home computer is listening| P["Home bridge<br>bridge/bridge.ts"]
  S -->|EventSource| T["App<br>in the browser"]
  P -.->|EventSource| T
```

- **An encrypted connection written from scratch.** DNS, TCP, TLS 1.3 and WebSocket live in one C file, [`line.h`](mod3ds/module/line.h), on the processor that is also handling the game's sound and buttons.
- **Read-only.** The module never writes to the game's memory or to the save file.
- **Testable without a console.** The real module runs on a PC against fake DS memory, and in an ARM7 emulator. On every change, GitHub Actions connects it to the real service.

WPA2 Wi-Fi and game loading come from [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi) and [nds-bootstrap](https://github.com/jsillick/nds-bootstrap).

> [!WARNING]
> This is experimental: so far it has run on a single 3DS, with the Italian edition. Back up your save first. The module does not verify the server's certificate, so someone controlling your network could impersonate the server: the [guide](mod3ds/README.md) says what is sent and who can see it. Only game data is sent, including your trainer name and ID.

## Also in the box

- **No spoilers.** You say how far you are and see only that. A test reads every text and fails if one gives something away.
- **It reacts as you play.** Battles, catches, level-ups and evolutions open by themselves, and one tap turns that off.
- **Pokédex, team builder, challenges, legends and an encyclopedia.**
- **Works without a 3DS too:** open a `.sav` file, or set your progress by hand.

## Try it

You need Node.js 24.

```bash
git clone https://github.com/filippoitaliano/taccuino-di-unima
cd taccuino-di-unima
npm install
npm run play      # then open http://localhost:5173
npm run fake3ds   # in another terminal: a fake 3DS that plays by itself
```

`npm run dev` is for working on the code, `npm test` runs every test.

To host your own, change the names and addresses in [`render.yaml`](render.yaml), then build the SD card files for your service:

```bash
docker build -t taccuino-3ds mod3ds
docker run --rm -e LIVE_HOST=your-service.onrender.com -v "$PWD":/t taccuino-3ds
```

This project's own live service is small and free: fine for a try, not for a crowd.

## Where things are

| Folder | What's inside |
| --- | --- |
| `src/world` | The 3D model, towns, interiors and battle scenes, in three.js |
| `src/lib` | The game state: `.sav` reader, live feed, saves, advice |
| `src/data` | Places, stories, encyclopedia and fifth-generation data |
| `bridge` | Receives the game from the 3DS and passes it to the browser |
| `mod3ds` | The console module, the loader patches and their tests |

Code and comments are in English. The save format and a few identifiers stay in Italian on purpose, so that old saves keep opening: see [the details](docs/DETAILS.md#two-languages).

## Thanks

This notebook exists because others shared their work first.

- **[jsillick](https://github.com/jsillick)** wrote [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi), which brings WPA2 Wi-Fi to DS games and lets small modules run next to them, and the [nds-bootstrap](https://github.com/jsillick/nds-bootstrap) branch that loads it. Our 3DS module plugs into both.
- **[Rocket Robz](https://github.com/RocketRobz), [ahezard](https://github.com/ahezard) and the [nds-bootstrap](https://github.com/DS-Homebrew/nds-bootstrap) contributors** made the loader itself, and the DS-Homebrew team makes [TWiLight Menu++](https://github.com/DS-Homebrew/TWiLightMenu).
- **[Real96](https://github.com/Real96/PokeLua)** and **[Brian0255](https://github.com/Brian0255/NDS-Ironmon-Tracker)** published the memory addresses that tell us where you are and who you're battling.
- **[kwsch and the PKHeX contributors](https://github.com/kwsch/PKHeX)** documented the save format.
- **[PokéAPI](https://github.com/PokeAPI/pokeapi)** provides the game data and, if you opt in, the sprites.
- **[devkitPro](https://devkitpro.org)** makes the tools that build for the console.

They are not involved in this project and don't endorse it: if something breaks, tell us, not them. The full list, with licenses, is in [LICENSES.md](LICENSES.md).

## License

[GPL-3.0](LICENSE). What each part is released under is in [LICENSES.md](LICENSES.md).

## Disclaimer

This is a free, non-commercial fan project. It is **not affiliated with, sponsored or approved by Nintendo, Creatures Inc., GAME FREAK inc. or The Pokémon Company**, who own Pokémon, its characters and its names. They are mentioned only to say what the companion is for.

- **What it is:** a companion for people who already have Pokémon White, a Nintendo DS game from 2010. It does not replace the game.
- **What it doesn't contain:** the game, ROMs, or its images, music or story text. The 3D model, drawings, music and stories are original.
- **What it doesn't use:** any Nintendo API, server or account. Game data comes from [PokéAPI](https://pokeapi.co), an independent community project. If you opt in, your browser also loads sprites and Pokédex entries from there; they belong to their owners.
- **The 3DS module** is homebrew. It only reads the game running on your own console, and never changes the game or the save. Installing it is your choice and at your own risk.

Made with [Claude Code](https://claude.com/claude-code).
