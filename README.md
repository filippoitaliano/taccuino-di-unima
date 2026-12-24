# Taccuino di Unima

Un compagno di viaggio per giocare a **Pokémon Bianco** su Nintendo DS, senza spoiler.

Dici a che punto sei e il taccuino mostra solo quello. Tutto il resto della regione è coperto da nuvole di carta, che si aprono una fermata alla volta.

## Cosa c'è dentro

- **Plastico 3D** di Unima in carta: mare mosso, vento, barchette, stormi, lampioni di notte. I Pokémon delle zone già aperte ci passeggiano sopra e il tuo compagno ti aspetta alla fermata. Nascosti in giro, 18 fogli luminosi da trovare.
- **Dal vivo**: scene 3D ad altezza d'occhi, ognuna col suo ambiente. Scendi nell'erba alta e incontri chi vive davvero lì, con le percentuali giuste; vedi ogni Pokémon a grandezza reale accanto a te; provi la lotta contro capipalestra e rivali; scatti la foto di gruppo della squadra.
- **Il cielo**: ora, stagione e tempo colorano tutta l'app, dalle pagine alla musica. Sono 112 atmosfere, seguono l'orologio oppure si scelgono dalla finestrella in alto.
- **Viaggio**: 31 fermate, dalla prima scelta al ritorno alla Lega, disegnate come una linea della metropolitana.
- **Luoghi**: oggetti, persone, segreti e incontri con percentuali per stagione.
- **Pokédex** con valori di quinta generazione, evoluzioni, mosse, debolezze.
- **Squadra**: costruttore, buchi di copertura, scontri simulati contro la prossima sfida, squadre già pensate per ogni iniziale.
- **Sfide**: capipalestra, rivali e Lega, con un piano per ognuno.
- **Leggende**: 20 racconti in volo sul plastico, 5 dei quali nascosti.
- **Strumenti**: calcolatore di cattura, tabella dei tipi, cose da raccogliere, stagioni, «Indovina chi».
- Musica e suoni d'ambiente generati dal vivo, uso senza rete.
- **Salvataggi:** automatici a ogni fermata e medaglia, a mano quando vuoi (pulsante sulla mappa o Ctrl+S), da caricare, annullare, scaricare e riaprire altrove.

## Avvio

```bash
npm install
npm run dev      # sviluppo
npm run build    # versione finale in dist/
npm test         # include il controllo automatico degli spoiler
```

`dist/` è un sito statico: va bene qualsiasi hosting. Vercel, Netlify e Cloudflare Pages accettano repository privati nel piano gratuito; GitHub Pages da un repository privato richiede un piano a pagamento. Dal telefono, «Aggiungi a schermata Home» lo installa come app.

## Niente spoiler, sul serio

Ogni contenuto ha una fermata minima. `src/prove/spoiler.test.ts` rilegge tutti i testi e fallisce se uno nomina un luogo o un Pokémon che si scopre più avanti. Le poche eccezioni volute stanno in `src/prove/permessi.ts`.

## Salvataggi

Ogni fermata raggiunta lascia un salvataggio automatico; gli altri li fai tu, con un nome se vuoi. Caricarne uno riporta indietro il viaggio (fermata, Pokédex, squadra, sfide, fogli) e lascia stare le preferenze. Prima di caricare, correggere la fermata o ricominciare, il taccuino mette da parte una copia della partita in corso.

I salvataggi restano nel browser in cui li fai. «Scarica tutto» crea un file `.json` con l'intero elenco e le immagini aggiunte da te: si riapre su un altro dispositivo dalla copertina («Ho già un salvataggio») o dalla pagina Salvataggi. Importare aggiunge all'elenco e non tocca la partita in corso; se un salvataggio importato va più avanti di te, il suo nome resta coperto finché non lo carichi.

La logica è in `src/lib/salvataggi.ts`, le prove in `src/prove/salvataggi.test.ts`.

## Come si vede bene

`src/lib/atmosfera.ts` calcola i colori di ogni cielo e corregge i testi finché si leggono: `src/prove/atmosfera.test.ts` controlla il contrasto di tutte le combinazioni. Il tempo che fa nel taccuino è un'atmosfera del taccuino, non quello della cartuccia.

La prova di lotta usa danni medi, senza strumenti, mosse di stato o colpi critici: è un'indicazione, non una garanzia.

Se il plastico va a scatti, in Opzioni si spengono gli «Effetti da modellino». L'app comunque se ne accorge e alleggerisce da sola.

## Dati

I file in `src/data/gen` nascono dai CSV del progetto [PokeAPI](https://github.com/PokeAPI/pokeapi) riportati alla quinta generazione:

```bash
node scripts/build-data.mjs <cartella-dei-csv>
```

Coordinate, consigli e racconti sono scritti a mano nei file di `src/data`.

## Immagini e diritti

Progetto amatoriale, senza scopo di lucro e non affiliato a Nintendo, Game Freak, Creatures o The Pokémon Company, a cui appartengono Pokémon e i relativi nomi.

Il repository **non contiene immagini, musiche o testi del gioco**. Plastico, sigilli, colonna sonora e racconti sono originali. Chi usa l'app può scegliere di far caricare al proprio browser gli sprite pubblicati da PokeAPI, oppure aggiungere immagini proprie, che restano sul dispositivo.

Caratteri: Archivo e Alegreya, licenza SIL Open Font License. Librerie: three.js, React, zustand, d3-contour, gifuct-js, tutte con licenze aperte (MIT o ISC).
