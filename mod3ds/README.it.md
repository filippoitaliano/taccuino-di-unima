# Il taccuino in diretta dal 3DS

Un modulo gira accanto a Pokémon Bianco sul 3DS e manda la partita al sito del taccuino, attraverso il Wi-Fi di casa. Non serve un computer acceso. Il taccuino mostra dove sei, la squadra con i PS veri e chi hai davanti in lotta, e avanza da solo quando vinci una medaglia.

**È sperimentale.** Finora ha girato su un solo 3DS vero, con l'edizione italiana (in fondo c'è l'elenco di cosa è stato provato). Fai prima la copia del salvataggio.

*Homebrew non ufficiale, non affiliato né approvato da Nintendo: usalo a tuo rischio. Vedi il [disclaimer](../README.it.md#disclaimer).*

[English guide](README.md)

## Funziona per te?

- Serve il gioco avviato come **file .nds da TWiLight Menu++**. Se usi la **cartuccia**, questa strada non va: apri invece il file .sav, o usa il taccuino a mano.
- Il 3DS deve poter uscire su Internet dal Wi-Fi di casa. Le reti con una pagina di accesso (alberghi, treni) non vanno.
- Serve una rete **WPA2 a 2,4 GHz** salvata nelle Impostazioni della console.
- Mentre il modulo è attivo, il **C-Gear e il multigiocatore senza fili** del gioco non funzionano.
- Il Luma3DS che hai già resta com'è: cambiano solo file sulla scheda SD.

Se vuoi solo aggiornare il taccuino ogni tanto, non serve niente di tutto questo: copia il file .sav dalla scheda SD e aprilo in «Salvataggi».

## 1. Scarica i file per la scheda SD

Apri le [Releases](https://github.com/filippoitaliano/taccuino-di-unima/releases) e, nella più recente, apri *Assets* in fondo e scarica **`sd-card.zip`**: non serve un account. Dentro ci sono la cartella `_nds` e un foglio con le istruzioni brevi.

Accanto trovi `sd-card-sources.zip`, con i sorgenti, e `SHA256SUMS.txt`, per controllare che i file siano arrivati interi. Per giocare non servono.

**Preferisci compilarli sul computer?** Si fa, con Docker, dalla cartella del progetto:

```bash
docker build -t taccuino-3ds mod3ds
docker run --rm -v "$PWD":/t taccuino-3ds
```

I file finiscono in `mod3ds/SD`.

**Hai pubblicato il tuo taccuino?** Il modulo manda la partita al servizio scritto in `module/line.h`. Per usare il tuo, aggiungi il suo indirizzo, senza `https://`: `docker run --rm -e LIVE_HOST=il-tuo-servizio.onrender.com -v "$PWD":/t taccuino-3ds`.

## 2. Copiali

1. Copia sul computer il tuo salvataggio: di solito è `saves/<nome del gioco>.sav`, accanto al gioco.
2. Se sulla scheda c'è già `_nds/nds-bootstrap-nightly.nds`, mettine via una copia.
3. Copia la cartella `_nds` nella scheda SD, unendola a quella che c'è.

| File | A cosa serve |
| --- | --- |
| `nds-bootstrap-nightly.nds` | Il programma con cui TWiLight avvia i giochi DS, con il supporto al Wi-Fi |
| `gen4-modern-wifi-3ds.bin` | Il collegamento WPA2 |
| `gen4-modern-wifi-tunnel-3ds.bin` | Il modulo del taccuino |
| `wifi_options.ini` | Accende i due file qui sopra |

## 3. Impostazioni in TWiLight Menu++

Nelle impostazioni del singolo gioco (di solito tasto **Y** su Pokémon Bianco):

- *Versione di nds-bootstrap*: **Nightly**
- *Esegui in*: **modalità DS**, non DSi

Gli altri giochi continuano a usare la versione normale.

## 4. Gioca

1. Apri <https://animaletti.onrender.com>, sezione **Dal 3DS**, dal telefono o dal computer.
2. Accendi il gioco sul 3DS e carica la partita. Mentre si collega il gioco può rallentare, al massimo per un quarto di minuto.
3. Quando appare «La partita di…» tocca **È il mio**, poi **Segui questa partita**.

Il servizio che riceve la partita è gratuito e si addormenta se non lo usa nessuno: la prima volta può volerci un minuto. Box e Pensione arrivano con calma: per vederli tutti può servire qualche minuto. La scelta del 3DS resta nel browser, quindi la volta dopo si collega da solo.

Il taccuino riconosce il 3DS perché stanno sulla stessa rete. Se sei altrove, o usi la rete del telefono, tocca «Cerca con la Scheda Allenatore» e scrivi nome e numero ID.

### Oppure tutto in casa

Se preferisci che i dati non escano dalla tua rete, tieni acceso un computer con `npm install` e `npm run play`, e apri `http://localhost:5173`. Quando il modulo trova quel computer, manda la partita lì e non al sito; quando lo spegni, torna al sito. Windows e macOS possono chiedere se permettere a Node di ricevere connessioni: rispondi di sì, solo per le reti private.

**Vuoi vedere l'effetto prima di toccare la console?** Con `npm run play` aperto, lancia `npm run fake3ds` in un secondo terminale: un 3DS finto gioca una breve avventura.

## Se qualcosa non va

| Cosa vedi | Prova così |
| --- | --- |
| «Cerco il tuo 3DS» o «Aspetto il 3DS» non finisce mai | Aspetta un paio di minuti con la partita aperta. Prova «Cerca con la Scheda Allenatore». Controlla Nightly e modalità DS. Con `npm run play`, computer e 3DS sulla stessa rete, non quella per gli ospiti |
| «Il 3DS è in rete», ma niente partita | Entra nella partita, oltre la schermata del titolo |
| La lotta non appare, il resto sì | Aspetta qualche secondo: se non è al posto previsto, il modulo la cerca lì vicino. Se continua a mancare segnalalo, con la lingua del gioco |
| In una lotta in doppio vedi un solo avversario | Fuori dall'edizione inglese il gioco non lo dice con certezza: premi «È una lotta in doppio?» |
| `npm run play` si ferma con `command-lock` | Il taccuino è già aperto in un’altra finestra del terminale: usa quella, o chiudila |
| Il gioco non parte o si blocca | Rimetti *Versione di nds-bootstrap* su **Release** |

**Per tornare com'era prima**: rimetti *Release* nelle impostazioni del gioco, cancella dalla cartella `_nds` i quattro file della tabella e rimetti la tua copia di `nds-bootstrap-nightly.nds`, se l'avevi.

## Che cosa manda, e a chi

Squadra, borsa, ora e data della console, dati dell'allenatore (nome, ID, ore di gioco), posizione, medaglie, soldi, Pokédex, eventi della storia, lotta in corso, Box del PC, Pensione e inizio dell'avventura. 

- **Verso il sito**, la connessione è cifrata (TLS 1.3). Il servizio tiene la partita solo in memoria: la dimentica dieci minuti dopo che 3DS e taccuino si sono scollegati, o quando si riavvia. Può vederla chi è sulla tua stessa rete, o chi conosce nome e numero ID della tua Scheda Allenatore.
- Un limite: il modulo **non controlla il certificato** del sito, perché sul DS non c'è spazio per l'elenco delle autorità. Nessuno può leggere di passaggio, ma chi controllasse la tua rete potrebbe fingersi il sito. In gioco ci sono solo i dati della partita.
- **Verso il computer di casa**, tutto resta nella tua rete, senza cifratura.

Il modulo legge soltanto: non scrive né nella memoria del gioco né nel salvataggio.

## Che cosa è stato provato

- Il lettore dei salvataggi dà gli stessi risultati di PKHeX su due partite di prova (`npm test`).
- Il modulo gira su un computer con la memoria del DS agli indirizzi veri e rete vera: trova la partita, segue mappa, lotta, medaglie e ritorno al titolo, e la memoria del gioco resta identica (`mod3ds/tests/bench.c`, incluso in `npm test` se c'è `gcc -m32`).
- Il codice compilato per ARM7 gira in un emulatore di processore e manda i dati giusti (`mod3ds/tests/arm.py`).
- Il modulo si collega da solo a un server cifrato, con una rete IP vera, pacchetti persi e riavvii del servizio (`src/tests/line.test.ts`); lo stesso con il codice ARM7 nell'emulatore (`mod3ds/tests/arm_line.py`).
- A ogni modifica, GitHub fa collegare il modulo al servizio vero su Internet (`mod3ds/tests/live.sh`) e prova le aggiunte al nucleo Wi-Fi (`mod3ds/tests/core.sh`).
- La modifica al caricamento è provata su un computer (`mod3ds/tests/loader.c`).

- **Su una console vera**: il 25 dicembre 2026 un 3DS con l'edizione italiana si è collegato al sito e ha mostrato in diretta luogo, ora e squadra. Giocando sono arrivate anche le lotte, nell'erba, con gli allenatori e in palestra.

**Non è ancora confermato su una console**: medaglie, Box, lotte in doppio e le edizioni diverse da quella italiana.

## Com'è fatto

```
Pokémon Bianco ── memoria ──> module/notebook.c ── module/line.h, WebSocket cifrato ──> bridge/service.ts, su Render ──┐
                                      │                                                                              EventSource ──> taccuino
                                      └── UDP 52533, se in casa c'è un computer ──> bridge/bridge.ts ──────────────────────┘
```

`patch/core.patch` permette ai moduli di uscire dalla rete di casa passando dal router. `patch/nds-bootstrap.patch` cambia tre cose nel loader: carica il nucleo Wi-Fi dalla SD senza bisogno di un Luma3DS modificato, mette al loro posto i moduli prima di svuotare la memoria di passaggio (nella versione di partenza sul 3DS si perdevano), e ritenta il collegamento se cade.

Come tutto il progetto, questa cartella è GPL-3.0 (vedi `LICENSE`): si appoggia a [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi) e a un ramo di [nds-bootstrap](https://github.com/jsillick/nds-bootstrap). Gli indirizzi in memoria vengono da [PokeLua](https://github.com/Real96/PokeLua) e [NDS-Ironmon-Tracker](https://github.com/Brian0255/NDS-Ironmon-Tracker), il formato dei salvataggi da [PKHeX](https://github.com/kwsch/PKHeX).
