# The notebook, live from the 3DS

A module runs next to Pokémon White on the 3DS and sends the game to the notebook's site over your home Wi-Fi. No computer needs to be on. The notebook shows where you are, your team with its real HP and who is in front of you in battle, and moves on by itself when you win a badge.

**This is experimental.** So far it has run on a single real 3DS, with the Italian edition (what has been tested is listed at the bottom). Back up your save first.

*Unofficial homebrew, not affiliated with or approved by Nintendo: use it at your own risk. See the [disclaimer](../README.md#disclaimer).*

[Guida in italiano](README.it.md)

## Will it work for you?

- The game must be started as a **.nds file from TWiLight Menu++**. With the **cartridge** this route doesn't work: open the .sav file instead, or use the notebook by hand.
- The 3DS must be able to reach the internet over your home Wi-Fi. Networks with a login page (hotels, trains) won't do.
- You need a **WPA2, 2.4 GHz** network saved in the console's settings.
- While the module is active, the game's **C-Gear and wireless multiplayer** don't work.
- The Luma3DS you already have stays as it is: only files on the SD card change.

If you only want to update the notebook now and then, you need none of this: copy the .sav file from the SD card and open it in "Saves".

## 1. Get the files for the SD card

Open [Releases](https://github.com/filippoitaliano/taccuino-di-unima/releases), go to the latest one, open *Assets* at the bottom and download **`sd-card.zip`**: you don't need an account. Inside are the `_nds` folder and a short instruction sheet.

Next to it are `sd-card-sources.zip`, with the sources, and `SHA256SUMS.txt`, to check that the files arrived whole. You don't need them to play.

**Would you rather build them yourself?** You can, with Docker, from the project folder:

```bash
docker build -t taccuino-3ds mod3ds
docker run --rm -v "$PWD":/t taccuino-3ds
```

The files end up in `mod3ds/SD`.

**Hosting your own notebook?** The module sends the game to the service written in `module/line.h`. To use yours, add its address without `https://`: `docker run --rm -e LIVE_HOST=your-service.onrender.com -v "$PWD":/t taccuino-3ds`.

## 2. Copy them

1. Copy your save to the computer: it is usually `saves/<game name>.sav`, next to the game.
2. If the card already has `_nds/nds-bootstrap-nightly.nds`, put a copy away.
3. Copy the `_nds` folder to the SD card, merging it with the one already there.

| File | What it's for |
| --- | --- |
| `nds-bootstrap-nightly.nds` | The program TWiLight uses to start DS games, with Wi-Fi support |
| `gen4-modern-wifi-3ds.bin` | The WPA2 connection |
| `gen4-modern-wifi-tunnel-3ds.bin` | The notebook's module |
| `wifi_options.ini` | Turns on the two files above |

## 3. Settings in TWiLight Menu++

In the settings of that single game (usually the **Y** button on Pokémon White):

- *nds-bootstrap version*: **Nightly**
- *Run in*: **DS mode**, not DSi

Your other games keep using the normal version.

## 4. Play

1. Open <https://animaletti.onrender.com>, section **From the 3DS**, on your phone or computer.
2. Start the game on the 3DS and load your save. While it connects the game may slow down, for a quarter of a minute at most.
3. When your trainer's game appears, tap **It's mine**, then **Follow this game**.

The service that receives the game is free and falls asleep when nobody uses it: the first time it can take a minute. Boxes and Day Care arrive in their own time and may need a few minutes. Your choice of 3DS stays in the browser, so next time it connects by itself.

The notebook recognises your 3DS because both are on the same network. If you are elsewhere, or on mobile data, use the search with your Trainer Card and type your name and ID number.

### Or all at home

If you'd rather keep the data inside your network, leave a computer on with `npm install` and `npm run play`, and open `http://localhost:5173`. When the module finds that computer it sends the game there instead of the site; when you turn it off, it goes back to the site. Windows and macOS may ask whether Node can receive connections: say yes, for private networks only.

**Want to see it before touching your console?** With `npm run play` open, run `npm run fake3ds` in a second terminal: a fake 3DS plays a short adventure.

## If something goes wrong

| What you see | Try this |
| --- | --- |
| The notebook keeps waiting for the 3DS | Give it a couple of minutes with your game loaded. Search with your Trainer Card. Check Nightly and DS mode. With `npm run play`, computer and 3DS must be on the same network, not the guest one |
| "The 3DS is online", but no game | Go past the title screen, into your save |
| The battle doesn't appear, everything else does | Wait a few seconds: if it isn't where expected, the module looks for it nearby. If it still doesn't show, please report it with the language of your game |
| Only one opponent in a double battle | Outside the English edition the game doesn't say so for certain: tap "Is it a double battle?" |
| `npm run play` stops with `command-lock` | The notebook is already open in another terminal window: use that one, or close it |
| The game doesn't start, or freezes | Set *nds-bootstrap version* back to **Release** |

**To go back to how it was**: choose *Release* again in the game's settings, delete the four files in the table from the `_nds` folder and put back your copy of `nds-bootstrap-nightly.nds`, if you had one.

## What it sends, and to whom

Team, bag, the console's time and date, trainer data (name, ID, play time), position, badges, money, Pokédex, story events, the current battle, PC Boxes, Day Care and the start of the adventure.

- **To the site**, the connection is encrypted (TLS 1.3). The service keeps the game in memory only: it forgets it ten minutes after 3DS and notebook have disconnected, or when it restarts. It can be seen by anyone on your own network, and by anyone who knows the name and ID number on your Trainer Card.
- One limit: the module **does not check the site's certificate**, because there is no room on the DS for the list of authorities. Nobody can read along in passing, but someone controlling your network could pose as the site. Only game data is at stake.
- **To the home computer**, everything stays in your network, unencrypted.

The module only reads: it never writes to the game's memory or to the save.

## What has been tested

- The save reader gives the same results as PKHeX on two sample games (`npm test`).
- The module runs on a computer with the DS memory at its real addresses and a real network: it finds the game, follows map, battle, badges and the return to the title, and the game's memory stays identical (`mod3ds/tests/bench.c`, part of `npm test` when `gcc -m32` is available).
- The code compiled for ARM7 runs in a processor emulator and sends the right data (`mod3ds/tests/arm.py`).
- The module connects by itself to an encrypted server, over a real IP network, with lost packets and service restarts (`src/tests/line.test.ts`); so does the ARM7 code in the emulator (`mod3ds/tests/arm_line.py`).
- On every change, GitHub connects the module to the real service on the internet (`mod3ds/tests/live.sh`) and tests the additions to the Wi-Fi core (`mod3ds/tests/core.sh`).
- The change to the loader is tested on a computer (`mod3ds/tests/loader.c`).
- **On a real console**: on December 25, 2026 a 3DS with the Italian edition connected to the site and showed place, time and team live. Battles came through as well, in the grass, with trainers and in a gym.

**Not confirmed on a console yet**: badges, Boxes, double battles, and any edition other than the Italian one.

## How it's made

```
Pokémon White ── memory ──> module/notebook.c ── module/line.h, encrypted WebSocket ──> bridge/service.ts, on Render ──┐
                                    │                                                                            EventSource ──> notebook
                                    └── UDP 52533, if there is a computer at home ──> bridge/bridge.ts ────────────────┘
```

`patch/core.patch` lets modules leave the home network through the router. `patch/nds-bootstrap.patch` changes three things in the loader: it loads the Wi-Fi core from the SD card without needing a modified Luma3DS, it puts the modules in place before clearing the staging memory (in the original version they were lost on a 3DS), and it retries the connection if it drops.

Like the whole project, this folder is GPL-3.0 (see `LICENSE`): it builds on [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi) and a branch of [nds-bootstrap](https://github.com/jsillick/nds-bootstrap). Memory addresses come from [PokeLua](https://github.com/Real96/PokeLua) and [NDS-Ironmon-Tracker](https://github.com/Brian0255/NDS-Ironmon-Tracker), the save format from [PKHeX](https://github.com/kwsch/PKHeX).
