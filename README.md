![Taccuino di Unima: a 3D model of the region, with a 3DS linked to the map](docs/copertina.jpg)

# Taccuino di Unima

**A travel companion for Pokémon White that follows your game live from a 3DS.** You play on the console, and a 3D map on your phone or computer moves with you: where you are, your team, your battles.

[**Open the app**](https://animaletti.onrender.com) · [3DS setup guide (Italian)](mod3ds/LEGGIMI.md) · [Italiano](README.it.md)

| | |
| --- | --- |
| ![The live page, with the team and its real HP](docs/diretta.jpg) | ![A two-on-two battle, seen from the app](docs/lotta.jpg) |
| **Live.** Location, team and HP come from the real game. | **Battles, cartoon style.** Every entrance and hit gets its own shot. |

The app speaks English and Italian: pick one on the cover or in Options. The code is still being translated, so many names and comments are in Italian. "Unima" is the Italian name of Unova.

## How the 3DS talks to a website

A 2010 DS game can't connect to a modern website. Here a small module runs next to the game, reads its state from memory and sends it out on its own, with no computer in between.

```mermaid
flowchart LR
  G["Pokémon White<br>on a 3DS"] -->|reads memory| M["ARM7 module<br>mod3ds/"]
  M -->|WebSocket over TLS 1.3| S["Live service<br>ponte/servizio.ts"]
  M -.->|UDP, if a home computer is listening| P["Home bridge<br>ponte/ponte.ts"]
  S -->|EventSource| T["App<br>in the browser"]
  P -.->|EventSource| T
```

- **An encrypted connection written from scratch.** DNS, TCP, TLS 1.3 and WebSocket live in one C file, [`linea.h`](mod3ds/modulo/linea.h), on the processor that is also handling the game's sound and buttons.
- **Read-only.** The module never writes to the game's memory or to the save file.
- **Testable without a console.** The real module runs on a PC against fake DS memory, and in an ARM7 emulator. On every change, GitHub Actions connects it to the real service.

WPA2 Wi-Fi and game loading come from [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi) and [nds-bootstrap](https://github.com/jsillick/nds-bootstrap).

> [!WARNING]
> This is experimental: so far it has run on a single 3DS, with the Italian edition. Back up your save first. The module does not verify the server's certificate, so someone controlling your network could impersonate the server. Only game data is sent, including your trainer name and ID.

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
npm run gioca      # then open http://localhost:5173
npm run finto3ds   # in another terminal: a fake 3DS that plays by itself
```

`npm run dev` is for working on the code, `npm test` runs every test.

To host your own, change the names and addresses in [`render.yaml`](render.yaml), then build the SD card files for your service:

```bash
docker build -t taccuino-3ds mod3ds
docker run --rm -e DIRETTA=your-service.onrender.com -v "$PWD":/t taccuino-3ds
```

This project's own live service is small and free: fine for a try, not for a crowd.

## Where things are

| Folder | What's inside |
| --- | --- |
| `src/world` | The 3D model, towns, interiors and battle scenes, in three.js |
| `src/lib` | The game state: `.sav` reader, live feed, saves, advice |
| `src/data` | Places, stories, encyclopedia and fifth-generation data |
| `ponte` ("bridge") | Receives the game from the 3DS and passes it to the browser |
| `mod3ds` | The console module, the loader patches and their tests |

A few names you'll meet everywhere: `taccuino` = notebook, `diretta` = live feed, `lotta` = battle, `squadra` = team, `luogo` = place, `fermata` = story milestone, `prove` = tests.

## License

[GPL-3.0](LICENSE). Sources and credits are in [LICENZE.md](LICENZE.md).

A non-profit fan project, **not affiliated with Nintendo, Game Freak, Creatures or The Pokémon Company**, who own Pokémon and its names. This repository contains neither the game nor its images, music or text: the 3D model, drawings, music and stories are original. If you opt in, your browser loads sprites from PokéAPI.

Made with [Claude Code](https://claude.com/claude-code).
