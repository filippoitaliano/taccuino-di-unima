![Taccuino di Unima: il plastico della regione e un 3DS collegato alla mappa](docs/cover.jpg)

# Taccuino di Unima

**Un compagno di viaggio per Pokémon Bianco che ti segue in diretta dal 3DS.** Giochi sulla console, e sul telefono o sul computer una mappa 3D si muove con te: dove sei, la squadra, le lotte.

> **Progetto non ufficiale di appassionati.** Non è affiliato, sponsorizzato né approvato da Nintendo, Creatures, GAME FREAK o The Pokémon Company. Niente gioco, niente ROM, nessun servizio di Nintendo: vedi il [disclaimer](#disclaimer).

[**Apri il taccuino**](https://animaletti.onrender.com) · [Collega il 3DS](mod3ds/README.it.md) · [File per il 3DS](https://github.com/filippoitaliano/taccuino-di-unima/releases) · [Tutti i dettagli](docs/DETAILS.it.md) · [English](README.md)

| | |
| --- | --- |
| ![La pagina Dal 3DS, con la squadra e i PS veri](docs/live.jpg) | ![Una lotta due contro due, vista dal taccuino](docs/battle.jpg) |
| **In diretta.** Luogo, squadra e PS arrivano dalla partita vera. | **Le lotte, come in un cartone.** Ogni entrata e ogni colpo hanno la loro scena. |

## Cosa fa

- **Plastico 3D di Unima**, con ore, stagioni e meteo. Il tuo personaggio ci cammina sopra.
- **Niente spoiler.** Dici a che punto sei e vedi solo quello. Un test rilegge tutti i testi e fallisce se uno anticipa qualcosa.
- **Si muove da solo.** Lotte, catture, livelli ed evoluzioni si aprono mentre giochi. Si spegne con un tocco.
- **Pokédex, squadra, sfide, leggende e un'enciclopedia** da accendere stella per stella.
- **Va bene anche senza 3DS:** apri il file `.sav`, oppure segna tu dove sei arrivato.

![Levantopoli di sera](docs/town.jpg)

## Come parla con il 3DS

Un gioco per DS del 2010 non sa collegarsi a un sito di oggi. Qui un piccolo modulo gira accanto al gioco, legge la partita dalla memoria e la manda fuori da solo, senza un computer in mezzo.

```mermaid
flowchart LR
  G["Pokémon Bianco<br>su 3DS"] -->|legge la memoria| M["Modulo ARM7<br>mod3ds/"]
  M -->|WebSocket su TLS 1.3| S["Servizio della diretta<br>bridge/service.ts"]
  M -.->|UDP, se in casa c'è un computer| P["Ponte di casa<br>bridge/bridge.ts"]
  S -->|EventSource| T["Taccuino<br>nel browser"]
  P -.->|EventSource| T
```

- **Una linea cifrata scritta da zero.** DNS, TCP, TLS 1.3 e WebSocket stanno in un solo file C, [`line.h`](mod3ds/module/line.h), e girano sul processore che intanto si occupa dell'audio e dei tasti del gioco.
- **Legge soltanto.** Il modulo non scrive nella memoria del gioco né nel salvataggio.
- **Si prova senza console.** Il modulo vero gira su un PC con una memoria finta, e in un emulatore ARM7. A ogni modifica GitHub lo fa collegare al servizio vero.

Il Wi-Fi WPA2 e l'avvio del gioco sono merito di [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi) e [nds-bootstrap](https://github.com/jsillick/nds-bootstrap).

> [!WARNING]
> È sperimentale: finora ha girato su un solo 3DS, con l'edizione italiana. Prima di provare fai una copia del salvataggio. Il modulo non controlla il certificato del server: la [guida](mod3ds/README.it.md) spiega che cosa viaggia e chi può vederlo.

## Provalo sul computer

Serve Node.js 24.

```bash
git clone https://github.com/filippoitaliano/taccuino-di-unima
cd taccuino-di-unima
npm install
npm run play      # poi apri http://localhost:5173
npm run fake3ds   # in un altro terminale: un 3DS finto che gioca da solo
```

Con `npm run dev` lavori sul codice, con `npm test` lanci tutte le prove.

## Pubblica il tuo

Il sito è statico e va su qualsiasi hosting. Il servizio della diretta è un processo Node. [`render.yaml`](render.yaml) li descrive entrambi per Render: cambia i nomi e gli indirizzi con i tuoi, poi costruisci la scheda SD per il tuo servizio come dice la [guida](mod3ds/README.it.md). Il servizio di questo progetto è gratuito e piccolo: va bene per una prova, non per tanta gente.

## Dove stanno le cose

| Cartella | Cosa c'è |
| --- | --- |
| `src/world` | Il plastico, le città, gli interni e le scene di lotta, in three.js |
| `src/lib` | La partita: lettura del `.sav`, diretta, salvataggi, consigli |
| `src/data` | Luoghi, racconti, enciclopedia e dati di quinta generazione |
| `bridge` | Chi riceve la partita dal 3DS e la passa al browser |
| `mod3ds` | Il modulo per la console, le modifiche al loader e le loro prove |

L'app è in italiano e in inglese, il codice in inglese. Che cosa resta in italiano e perché è spiegato nei [dettagli](docs/DETAILS.it.md#due-lingue).

## Grazie a

Questo taccuino esiste perché altri hanno condiviso il loro lavoro per primi.

- **[jsillick](https://github.com/jsillick)** ha scritto [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi), che porta il Wi-Fi WPA2 nei giochi DS e permette a piccoli moduli di girarci accanto, e il ramo di [nds-bootstrap](https://github.com/jsillick/nds-bootstrap) che lo carica. Il nostro modulo per il 3DS si innesta su entrambi.
- **[Rocket Robz](https://github.com/RocketRobz), [ahezard](https://github.com/ahezard) e chi contribuisce a [nds-bootstrap](https://github.com/DS-Homebrew/nds-bootstrap)** hanno creato il programma che avvia i giochi, e il gruppo DS-Homebrew realizza [TWiLight Menu++](https://github.com/DS-Homebrew/TWiLightMenu).
- **[Real96](https://github.com/Real96/PokeLua)** e **[Brian0255](https://github.com/Brian0255/NDS-Ironmon-Tracker)** hanno pubblicato gli indirizzi di memoria che ci dicono dove sei e con chi lotti.
- **[kwsch e chi contribuisce a PKHeX](https://github.com/kwsch/PKHeX)** hanno documentato il formato dei salvataggi.
- **[PokéAPI](https://github.com/PokeAPI/pokeapi)** fornisce i dati di gioco e, se lo scegli, gli sprite.
- **[devkitPro](https://devkitpro.org)** realizza gli strumenti con cui si compila per la console.

Non partecipano a questo progetto e non lo sostengono: se qualcosa non va, scrivilo a noi, non a loro. L'elenco completo, con le licenze, è in [LICENSES.md](LICENSES.md).

## Licenza

[GPL-3.0](LICENSE). Le licenze di ogni parte sono in [LICENSES.md](LICENSES.md).

## Disclaimer

È un progetto di appassionati, gratuito e senza scopo di lucro. **Non è affiliato, sponsorizzato né approvato da Nintendo, Creatures Inc., GAME FREAK inc. o The Pokémon Company**, a cui appartengono Pokémon, i personaggi e i relativi nomi. Sono citati solo per dire a che cosa serve il taccuino.

- **Che cos'è:** un compagno per chi ha già Pokémon Bianco, un gioco per Nintendo DS del 2010. Non sostituisce il gioco.
- **Che cosa non contiene:** il gioco, ROM, né sue immagini, musiche o testi della storia. Plastico, disegni, musica e racconti sono originali.
- **Che cosa non usa:** API, server o account di Nintendo. I dati di gioco vengono da [PokéAPI](https://pokeapi.co), un progetto indipendente della comunità. Se lo scegli, da lì il tuo browser carica anche gli sprite e le voci del Pokédex, che restano dei loro proprietari.
- **Il modulo per il 3DS** è homebrew. Legge soltanto la partita in corso sulla tua console e non modifica né il gioco né il salvataggio. Installarlo è una tua scelta, a tuo rischio.

Fatto per tornare bambini, insieme a [Claude Code](https://claude.com/claude-code).
