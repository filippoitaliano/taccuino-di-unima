# Il taccuino in diretta dal 3DS

Un modulo gira accanto a Pokémon Bianco sul 3DS e manda la partita al computer, attraverso il Wi-Fi di casa. Il taccuino mostra dove sei, la squadra con i PS veri e chi hai davanti in lotta, e avanza da solo quando vinci una medaglia.

**È sperimentale.** Nessuno l'ha ancora provato su un 3DS vero. Il modulo è stato provato su un computer, con una memoria finta e un emulatore di processore (in fondo c'è l'elenco). Il primo giro sulla console è il tuo: fai prima la copia del salvataggio.

## Funziona per te?

- Serve il gioco avviato come **file .nds da TWiLight Menu++**. Se usi la **cartuccia**, questa strada non va: apri invece il file .sav, o usa il taccuino a mano.
- Serve un **computer acceso** sulla stessa rete: un browser da solo non può ricevere i messaggi del 3DS.
- Serve una rete **WPA2 a 2,4 GHz** salvata nelle Impostazioni della console.
- Mentre il modulo è attivo, il **C-Gear e il multigiocatore senza fili** del gioco non funzionano.
- Il Luma3DS che hai già resta com'è: cambiano solo file sulla scheda SD.

Se vuoi solo aggiornare il taccuino ogni tanto, non serve niente di tutto questo: copia il file .sav dalla scheda SD e aprilo in «Salvataggi».

## 1. Costruisci i file per la scheda SD

**Da GitHub**, senza installare niente: nel repository apri *Actions*, scegli *File per il 3DS* e apri l'esecuzione più recente con la spunta verde. In fondo alla pagina scarica `scheda-SD`. I file scadono dopo 90 giorni: se non ci sono più, premi *Run workflow* e aspetta la spunta.

**Oppure sul computer**, con Docker, dalla cartella del progetto:

```bash
docker build -t taccuino-3ds mod3ds
docker run --rm -v "$PWD":/t taccuino-3ds
```

I file finiscono in `mod3ds/SD`.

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

```bash
npm install      # solo la prima volta
npm run gioca
```

Apri `http://localhost:5173`, sezione **Dal 3DS**, e accendi il gioco. Il collegamento parte pochi secondi dopo l'avvio. Mentre si collega il gioco può rallentare, al massimo per un quarto di minuto. Poi premi **Segui questa partita**. Box e Pensione arrivano con calma, un pezzo alla volta: per vederli tutti può servire qualche minuto.

Per avere il taccuino sul telefono, apri dal telefono l'indirizzo scritto in fondo alla pagina.

Windows e macOS possono chiedere se permettere a Node di ricevere connessioni: rispondi di sì, solo per le reti private.

**Vuoi vedere l'effetto prima di toccare la console?** Con il taccuino aperto, lancia `npm run finto3ds` in un secondo terminale: un 3DS finto gioca una breve avventura.

## Se qualcosa non va

| Cosa vedi | Prova così |
| --- | --- |
| «Aspetto il 3DS» non finisce mai | Computer e 3DS sulla stessa rete, non quella per gli ospiti. Controlla il firewall. Controlla Nightly e modalità DS |
| «Il 3DS è in rete», ma niente partita | Entra nella partita, oltre la schermata del titolo |
| La lotta non appare, il resto sì | Aspetta qualche secondo: se non è al posto previsto, il modulo la cerca lì vicino. Se continua a mancare segnalalo, con la lingua del gioco |
| In una lotta in doppio vedi un solo avversario | Fuori dall'edizione inglese il gioco non lo dice con certezza: premi «È una lotta in doppio?» |
| `npm run gioca` si ferma con `command-lock` | Il taccuino è già aperto in un’altra finestra del terminale: usa quella, o chiudila |
| Il gioco non parte o si blocca | Rimetti *Versione di nds-bootstrap* su **Release** |

**Per tornare com'era prima**: rimetti *Release* nelle impostazioni del gioco, cancella dalla cartella `_nds` i quattro file della tabella e rimetti la tua copia di `nds-bootstrap-nightly.nds`, se l'avevi.

## Che cosa manda, e a chi

Squadra, borsa, ora e data della console, dati dell'allenatore (nome, ID, ore di gioco), posizione, medaglie, soldi, Pokédex, eventi della storia, lotta in corso, Box del PC, Pensione e inizio dell'avventura. Tutto resta nella rete di casa, senza cifratura. Il modulo legge soltanto: non scrive né nella memoria del gioco né nel salvataggio.

## Che cosa è stato provato

- Il lettore dei salvataggi dà gli stessi risultati di PKHeX su due partite di prova (`npm test`).
- Il modulo gira su un computer con la memoria del DS agli indirizzi veri e rete vera: trova la partita, segue mappa, lotta, medaglie e ritorno al titolo, e la memoria del gioco resta identica (`mod3ds/prove/banco.c`, incluso in `npm test` se c'è `gcc -m32`).
- Il codice compilato per ARM7 gira in un emulatore di processore e manda i dati giusti (`mod3ds/prove/arm.py`).
- La modifica al caricamento è provata su un computer (`mod3ds/prove/caricatore.c`).

**Non è stato provato**: la costruzione dei file del punto 1 (loader e nucleo Wi-Fi non sono ancora mai stati compilati con queste modifiche), il collegamento Wi-Fi insieme a Pokémon Bianco e qualsiasi cosa su una console.

## Com'è fatto

```
Pokémon Bianco ── memoria ──> modulo/taccuino.c ── UDP 52533 ──> ponte/ponte.ts ── EventSource ──> taccuino
```

La patch in `patch/` cambia tre cose nel loader: carica il nucleo Wi-Fi dalla SD senza bisogno di un Luma3DS modificato, mette al loro posto i moduli prima di svuotare la memoria di passaggio (nella versione di partenza sul 3DS si perdevano), e ritenta il collegamento se cade.

Questa cartella è GPL-3.0 (vedi `LICENSE`), perché si appoggia a [gen4-modern-wifi](https://github.com/jsillick/gen4-modern-wifi) e a un ramo di [nds-bootstrap](https://github.com/jsillick/nds-bootstrap). Gli indirizzi in memoria vengono da [PokeLua](https://github.com/Real96/PokeLua) e [NDS-Ironmon-Tracker](https://github.com/Brian0255/NDS-Ironmon-Tracker), il formato dei salvataggi da [PKHeX](https://github.com/kwsch/PKHeX).
