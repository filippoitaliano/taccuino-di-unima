# Taccuino di Unima

Un compagno di viaggio per giocare a **Pokémon Bianco** su Nintendo DS, senza spoiler.

Dici a che punto sei e il taccuino mostra solo quello. Tutto il resto della regione è coperto da nuvole di carta, che si aprono una fermata alla volta.

## Cosa c'è dentro

- **Plastico 3D** di Unima in carta, con stagioni e luce che seguono l'orologio vero, come nel gioco. Al suo interno sono nascosti 18 fogli luminosi da trovare.
- **Viaggio**: 31 fermate, dalla prima scelta al ritorno alla Lega, disegnate come una linea della metropolitana.
- **Luoghi**: oggetti, persone, segreti e incontri con percentuali per stagione.
- **Pokédex** con valori di quinta generazione, evoluzioni, mosse, debolezze.
- **Squadra**: costruttore, buchi di copertura, scontri simulati contro la prossima sfida, squadre già pensate per ogni iniziale.
- **Sfide**: capipalestra, rivali e Lega, con un piano per ognuno.
- **Leggende**: 20 racconti in volo sul plastico, 5 dei quali nascosti.
- **Strumenti**: calcolatore di cattura, tabella dei tipi, cose da raccogliere, stagioni, «Indovina chi».
- Musica generata dal vivo, tema notturno, uso senza rete, salvataggio esportabile.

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

## Dati

I file in `src/data/gen` nascono dai CSV del progetto [PokeAPI](https://github.com/PokeAPI/pokeapi) riportati alla quinta generazione:

```bash
node scripts/build-data.mjs <cartella-dei-csv>
```

Coordinate, consigli e racconti sono scritti a mano nei file di `src/data`.

## Immagini e diritti

Progetto amatoriale, senza scopo di lucro e non affiliato a Nintendo, Game Freak, Creatures o The Pokémon Company, a cui appartengono Pokémon e i relativi nomi.

Il repository **non contiene immagini, musiche o testi del gioco**. Plastico, sigilli, colonna sonora e racconti sono originali. Chi usa l'app può scegliere di far caricare al proprio browser gli sprite pubblicati da PokeAPI, oppure aggiungere immagini proprie, che restano sul dispositivo.

Caratteri: Archivo e Alegreya, licenza SIL Open Font License.
