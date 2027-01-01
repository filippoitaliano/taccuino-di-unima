# Taccuino di Unima, nel dettaglio

Tutto quello che c'è dentro, come si pubblica e dove stanno le cose. Per cominciare basta il [README](../README.it.md). [In English](DETAILS.md)

## Cosa c'è dentro

- **Plastico 3D** di Unima in carta: mare mosso, vento, barchette, stormi, lampioni di notte. I Pokémon delle zone già aperte ci passeggiano sopra e il tuo compagno ti aspetta alla fermata. Nascosti in giro, 18 fogli luminosi da trovare.
- **Mappa a tutto schermo**: le pagine sono una card che si apre quando serve e si chiude con ✕, Esc o trascinandola giù. Quando arrivi in un posto la mappa si avvicina con calma e si ferma, col nord in alto. Al posto del segnalino c'è il tuo personaggio, ragazzo o ragazza, che cammina lungo le strade col compagno dietro.
- **Dal vivo**: scene 3D ad altezza d'occhi, ognuna col suo ambiente. Scendi nell'erba alta e incontri chi vive davvero lì, con le percentuali giuste; vedi ogni Pokémon a grandezza reale accanto a te; provi la lotta contro capipalestra e rivali; scatti la foto di gruppo della squadra.
- **Il cielo**: ora, stagione e tempo colorano tutta l'app, dalle pagine alla musica. Sono 112 atmosfere, seguono l'orologio oppure si scelgono dalla finestrella in alto.
- **Viaggio**: 31 fermate, dalla prima scelta al ritorno alla Lega, disegnate come una linea della metropolitana.
- **Luoghi**: oggetti, persone, segreti e incontri con percentuali per stagione.
- **Pokédex** con valori di quinta generazione, evoluzioni, mosse, debolezze, e per ognuno dei 156 di Unima da dove vengono il nome e l'idea.
- **Squadra**: costruttore, buchi di copertura, scontri simulati contro la prossima sfida, squadre già pensate per ogni iniziale.
- **Sfide**: capipalestra, rivali e Lega, con un piano per ognuno.
- **Città in miniatura:** case, botteghe, grattacieli, la scuola di Levantopoli, il museo di Zefiropoli, la ruota di Sciroccopoli. Ogni edificio ha il suo lotto: niente si incastra con strade, alberi e monumenti, e un test lo controlla.
- **Leggende**: 20 racconti in volo sul plastico, 5 dei quali nascosti.
- **Enciclopedia**: 88 voci in sette costellazioni, da accendere leggendole, anche in un planetario 3D da girare con il dito. Più un dizionario di mosse, abilità, nature, strumenti e gruppi uova, i posti migliori dove allenarsi e una ricerca su tutto.
- **Strumenti**: calcolatore di cattura, tabella dei tipi, cose da raccogliere, stagioni, «Indovina chi».
- Musica e suoni d'ambiente generati dal vivo, uso senza rete.
- **Le lotte del 3DS, come in un cartone:** ogni entrata, colpo e KO aspetta il suo turno, con inquadrature, rallentatore ed effetti per tipo. Un cartellino dice sempre chi hai davanti: selvatico, allenatore, rivale o capopalestra. Si calma da «Lotte in stile anime» in Opzioni.
- **Il cammino in palestra:** la sala, gli allenatori battuti, chi comanda. Si ricava dalle lotte vinte lì dentro e dalla medaglia, perché il 3DS non dice a che punto è l'enigma.
- **Dentro gli edifici:** quando sul 3DS varchi una porta, entra anche il taccuino. Palestre, museo, metropolitana, teatro, laboratorio, case e negozi hanno la loro stanza 3D. Il Centro Pokémon lo riconosce la prima volta che curi la squadra, e la cura si guarda dal vivo. Se un posto non lo conosce lo chiede, e se ne ricorda.
- **Professoressa Aralia:** si affaccia quando arrivi in un posto, trovi qualcosa, catturi una specie nuova o vinci una medaglia, e racconta una cosa breve. Non si ripete, non anticipa niente, e quello che ha detto resta negli appunti dell'enciclopedia.
- **Salvataggi:** automatici a ogni fermata e medaglia, a mano quando vuoi (pulsante sulla mappa o Ctrl+S), da caricare, annullare, scaricare e riaprire altrove.
- **Dal 3DS** (sperimentale): la partita vera in diretta sul taccuino, attraverso il Wi-Fi di casa. Oppure si apre il file .sav. Dentro ci trovi le carte dei tuoi compagni, i Box, il medagliere e un diario che si scrive da solo.

## Due lingue

L'app è in italiano e in inglese: si sceglie dalla copertina o in Opzioni. Non dipende dalla lingua del gioco: va bene qualsiasi ROM con l'una o con l'altra.

I testi inglesi stanno nel codice, dentro `tr()`, e fanno da chiave; quelli italiani in `src/i18n/it.json` e `src/data/gen/names.it.json`. `src/tests/dictionary.test.ts` fallisce se ne manca uno da una delle due parti.

Anche il codice è in inglese. Restano in italiano, apposta, i nomi dei campi nei salvataggi (così quelli vecchi si apriranno sempre: li traduce `src/lib/stored.ts`), gli identificativi dei contenuti, qualche variabile già impostata sul server e i vecchi comandi `gioca`, `finto3ds` e `diretta`, che funzionano ancora.

## Avvio

```bash
npm install
npm run dev      # sviluppo
npm run build    # versione finale in dist/
npm run play    # versione finale, aperta anche al telefono e al 3DS
npm run fake3ds # un 3DS finto, per vedere la diretta senza console
npm run live     # il servizio della diretta, come su Render
npm test         # include il controllo automatico degli spoiler
```

`dist/` è un sito statico: va bene qualsiasi hosting. Dal telefono, «Aggiungi a schermata Home» lo installa come app.

## Rilascio

- **Sito, su Render.** `render.yaml` descrive il sito `animaletti`, nel progetto Animaletti: a ogni push su `main` Render rifà i controlli (`npm run test:site`), costruisce e pubblica. La prima volta si collega dal pannello di Render con *New*, *Blueprint*, scegliendo questo repository. L'indirizzo è pubblico, ma chiede ai motori di ricerca di non elencarlo.
- **File per il 3DS, su GitHub Actions.** `.github/workflows/mod-3ds.yml` parte quando cambia la mod, oppure a mano. Prova il modulo, poi compila tutto e lascia `sd-card` da scaricare. Per pubblicare una [Release](https://github.com/filippoitaliano/taccuino-di-unima/releases) scegli *Run workflow* e scrivi una versione, oppure carica un tag come `3ds-v0.1.0`: esce solo se passano tutte le prove, con le note di `mod3ds/RELEASE.md`.

- **Diretta dal 3DS, su Render.** `animaletti-diretta` è un piccolo servizio gratuito (`bridge/service.ts`): il 3DS ci si collega da solo e il sito ascolta. Riparte solo quando cambia il suo codice. Il suo indirizzo è scritto in `render.yaml` e in `mod3ds/module/line.h`: se cambia, va rifatta la scheda SD.

I salvataggi del sito e quelli di `localhost` sono separati, si spostano con «Scarica tutto».

## Niente spoiler, sul serio

Ogni contenuto ha una fermata minima. `src/tests/spoiler.test.ts` rilegge tutti i testi e fallisce se uno nomina un luogo o un Pokémon che si scopre più avanti. Le poche eccezioni volute stanno in `src/tests/allowed.ts`.

## Salvataggi

Ogni fermata raggiunta lascia un salvataggio automatico; gli altri li fai tu, con un nome se vuoi. Caricarne uno riporta indietro il viaggio (fermata, Pokédex, squadra, sfide, fogli) e lascia stare le preferenze. Prima di caricare, correggere la fermata o ricominciare, il taccuino mette da parte una copia della partita in corso.

I salvataggi restano nel browser in cui li fai. «Scarica tutto» crea un file `.json` con l'intero elenco e le immagini aggiunte da te: si riapre su un altro dispositivo dalla copertina («Ho già un salvataggio») o dalla pagina Salvataggi. Importare aggiunge all'elenco e non tocca la partita in corso; se un salvataggio importato va più avanti di te, il suo nome resta coperto finché non lo carichi.

La logica è in `src/lib/saves.ts`, le prove in `src/tests/saves.test.ts`.

## Dal 3DS

La sezione «Dal 3DS» mostra luogo, squadra con i PS veri e avversario in lotta, e fa avanzare il viaggio quando vinci una medaglia. Aggiunge soltanto: non toglie mai niente dal taccuino, e prima di seguire una partita ne salva una copia.

Con la borsa e l’orologio della console consiglia anche la Ball giusta, le cure, le MT da insegnare, chi manca nella zona e la strada più breve, in volo se qualcuno conosce Volo. Il meteo del gioco non viene letto: il cielo del taccuino è un’atmosfera, tranne la sabbia del deserto.

Dalla partita arrivano anche i compagni uno per uno (natura, talento, punti base, dove vi siete conosciuti), i Box del PC, la Pensione e gli incontri unici già fatti. Il diario annota catture, evoluzioni e medaglie, e «Rivivi il viaggio» le ripercorre sul plastico. In «Sfide» si vede chi portare tra tutti i Pokémon che hai, e la lotta in corso si può guardare dal vivo in 3D.

Mentre giochi il taccuino **si muove da solo**: entra nelle lotte e nell’erba, mostra oggetti, catture, livelli ed evoluzioni, segue i tuoi spostamenti. Non interrompe chi sta scrivendo e non riapre quello che hai chiuso a mano. Si spegne tutto insieme con il fulmine sulla mappa, o una parte alla volta in «Opzioni». Il 3DS non dice quando si calpesta l’erba: la scena si apre quando sbuca un Pokémon. La regia è in `src/ui/director.ts`, il confronto tra un momento e l’altro in `src/lib/events.ts`.

- **Con il file .sav**, da subito: si apre in «Salvataggi» o in «Dal 3DS». Viene letto nel browser e resta sul dispositivo.
- **In diretta**: serve un modulo sulla scheda SD. Il 3DS si collega da solo al sito; in alternativa, a un computer di casa con `npm run play`. Guida, limiti e che cosa è stato provato: [mod3ds/README.it.md](../mod3ds/README.it.md). Su un 3DS vero funzionano collegamento, luogo, squadra e lotte; medaglie, Box e lotte in doppio non sono ancora confermati.

Il ponte vive in `bridge/`, il lettore della partita in `src/lib/gen5.ts`, il modulo in `mod3ds/`. Su un hosting statico il ponte non c'è e resta la lettura del .sav.

## Come si vede bene

`src/lib/atmosphere.ts` calcola i colori di ogni cielo e corregge i testi finché si leggono: `src/tests/atmosphere.test.ts` controlla il contrasto di tutte le combinazioni. Il tempo che fa nel taccuino è un'atmosfera del taccuino, non quello della cartuccia.

La prova di lotta usa danni medi, senza strumenti, mosse di stato o colpi critici: è un'indicazione, non una garanzia.

Se il plastico va a scatti, in Opzioni si spengono gli «Effetti da modellino». L'app comunque se ne accorge e alleggerisce da sola.

## Dati

I file in `src/data/gen` nascono dai CSV del progetto [PokeAPI](https://github.com/PokeAPI/pokeapi) riportati alla quinta generazione:

```bash
node scripts/build-data.mjs <cartella-dei-csv>
```

Coordinate, consigli, racconti ed enciclopedia sono scritti a mano nei file di `src/data`. Le origini dei nomi in `inspirations.ts` sono quelle più condivise tra gli appassionati, non dichiarazioni ufficiali.
