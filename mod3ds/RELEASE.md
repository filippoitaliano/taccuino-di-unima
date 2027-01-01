Files for the 3DS SD card: they send your Pokémon White game live to [Taccuino di Unima](https://animaletti.onrender.com), over your home Wi-Fi.

> [!WARNING]
> **Experimental.** So far this has run on a single real 3DS, with the Italian edition. **Back up your `.sav` first.** No warranty: use it at your own risk.

**Download `sd-card.zip`** from *Assets* below, copy its `_nds` folder to the SD card, then follow the [guide](https://github.com/filippoitaliano/taccuino-di-unima/blob/main/mod3ds/README.md). It also says how to go back to how it was.

- **You need** a 3DS with TWiLight Menu++, your own copy of Pokémon White as a `.nds` file, and WPA2, 2.4 GHz Wi-Fi. It doesn't work with the cartridge in the slot.
- **It only reads:** the module never writes to the game's memory or to the save.
- **Where your game goes:** team, bag, position, trainer name and ID go to this project's own small, free service. People on your network, or who know your trainer name and ID, can see it. The module does not check the site's certificate. The [guide](https://github.com/filippoitaliano/taccuino-di-unima/blob/main/mod3ds/README.md#what-it-sends-and-to-whom) has the details, and how to keep everything at home or use a service of your own.
- **Not confirmed on a console yet:** badges, Boxes, double battles and other editions. If you try one, please open an issue and say which language your game is.

---

**In italiano.** Scarica `sd-card.zip` da *Assets*, qui sotto, copia la cartella `_nds` sulla scheda SD e segui la [guida](https://github.com/filippoitaliano/taccuino-di-unima/blob/main/mod3ds/README.it.md). È sperimentale: **fai prima una copia del tuo `.sav`**. Il modulo legge soltanto, e manda la partita al piccolo servizio gratuito di questo progetto: nella guida c'è scritto cosa manda e chi può vederla.

---

Unofficial fan project, not affiliated with, sponsored or approved by Nintendo, Creatures, GAME FREAK or The Pokémon Company. It contains no game and no ROM. Free software under [GPL-3.0](https://github.com/filippoitaliano/taccuino-di-unima/blob/main/LICENSE): `sd-card-sources.zip` has the sources of everything in the package, which builds on [nds-bootstrap](https://github.com/jsillick/nds-bootstrap) and [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi).
