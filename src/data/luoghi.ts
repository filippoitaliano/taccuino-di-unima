// Luoghi di Unima. Le coordinate sono quelle del plastico (x verso est, y verso sud).
export type Tipo = 'citta' | 'percorso' | 'grotta' | 'bosco' | 'edificio' | 'ponte' | 'acqua' | 'rovina'
export type Nota = 'oggetto' | 'persona' | 'evento' | 'segreto' | 'consiglio' | 'leggenda'
export interface Luogo { id: string; n: string; k: Tipo; x: number; y: number; m: number; d: string; p: [number, Nota, string][] }
export const LUOGHI: Luogo[] = [
  { id: 'nuvema-town', n: 'Soffiolieve', k: 'citta', x: 138, y: 97, m: 0, d: 'Quattro case, il mare e un laboratorio con la luce sempre accesa. Il tuo punto di partenza.', p: [
    [0, 'persona', 'La Professoressa Aralia ti affida il Pokédex. Suo padre lo aggiornerà molto più avanti.'],
    [0, 'consiglio', 'Tua madre cura la squadra gratis: finché resti sui primi percorsi è il tuo Centro Pokémon.'],
    [27, 'persona', 'Bellocchio ti aspetta vicino a casa: ti consegna il Super Amo e una missione sui Sette Saggi.'] ] },
  { id: 'route-1', n: 'Percorso 1', k: 'percorso', x: 130, y: 90, m: 0, d: 'Il primo filo d’erba alta della tua vita, affacciato sull’acqua.', p: [
    [0, 'consiglio', 'Lillipup regge tutta l’avventura: evolve presto e impara mosse utili contro quasi tutto.'],
    [19, 'segreto', 'Con Surf, dal bordo occidentale si raggiungono i Percorsi 17 e 18.'] ] },
  { id: 'accumula-town', n: 'Quattroventi', k: 'citta', x: 121, y: 84, m: 0, d: 'Città di gradini e panorami. La piazza davanti al Centro Pokémon oggi è insolitamente affollata.', p: [
    [0, 'consiglio', 'Nel Centro Pokémon c’è anche il negozio: a Unima sono sempre nello stesso edificio.'],
    [1, 'persona', 'Nelle case si suona: un pianoforte e una batteria. Parla con entrambi e la musica della città si arricchisce.'] ] },
  { id: 'route-2', n: 'Percorso 2', k: 'percorso', x: 119, y: 76, m: 1, d: 'Tratto breve con i primi allenatori veri.', p: [
    [1, 'consiglio', 'Purrloin è veloce ma fragile. Se hai scelto Tepig puoi farne a meno, altrimenti è un buon supporto.'],
    [1, 'evento', 'Belle ti sfida prima della città: cura la squadra appena entri nel percorso.'] ] },
  { id: 'striaton-city', n: 'Levantopoli', k: 'citta', x: 112, y: 68, m: 1, d: 'Giardini ordinati, una scuola per allenatori, un ristorante che è anche una palestra.', p: [
    [2, 'consiglio', 'Alla scuola ti spiegano problemi di stato e strumenti. Vale i due minuti che chiede.'],
    [3, 'oggetto', 'Zania, all’ultimo piano di casa sua, ti dà la MN01 Taglio e più avanti il C-Gear.'],
    [19, 'segreto', 'Nel laghetto dei giardini, con Surf, si trovano Pokémon d’acqua.'] ] },
  { id: 'dreamyard', n: 'Cantiere dei Sogni', k: 'rovina', x: 122, y: 65, m: 2, d: 'Un laboratorio in rovina dove i ragazzi vengono a giocare e i Munna a sognare.', p: [
    [2, 'oggetto', 'All’ingresso una ragazza ti regala Pansage, Pansear o Panpour: quello che copre il punto debole del tuo starter.'],
    [2, 'consiglio', 'Nell’erba che si muove puoi trovare un Audino: dà moltissima esperienza.'],
    [27, 'evento', 'Di venerdì, nei sotterranei, si incontra una Musharna di livello 50 con abilità speciale.'] ] },
  { id: 'route-3', n: 'Percorso 3', k: 'percorso', x: 103, y: 71, m: 3, d: 'Prati, una scuola materna e la Pensione Pokémon.', p: [
    [3, 'persona', 'La Pensione: lascia qui due Pokémon compatibili per ottenere uova.'],
    [3, 'consiglio', 'Qui vive Blitzle: velocissimo e prezioso contro la sesta palestra.'],
    [3, 'consiglio', 'La prima erba scura: Pokémon più forti, e a volte arrivano in due.'] ] },
  { id: 'wellspring-cave', n: 'Falda Sotterranea', k: 'grotta', x: 100, y: 62, m: 4, d: 'Una grotta piccola, umida, con un lago nero al piano di sotto.', p: [
    [4, 'oggetto', 'MT46 Furto è qui, nel primo piano.'],
    [4, 'consiglio', 'La polvere che si alza nelle grotte nasconde gemme oppure un Drilbur: inseguila sempre.'],
    [19, 'segreto', 'Surf e un po’ di luce aprono il piano inferiore.'] ] },
  { id: 'nacrene-city', n: 'Zefiropoli', k: 'citta', x: 89, y: 71, m: 5, d: 'Magazzini ferroviari diventati studi d’artista. Il museo custodisce più di quello che espone.', p: [
    [6, 'persona', 'In un magazzino scambiano un Cottonee per un tuo Petilil: è il modo più rapido per averlo in Bianco.'],
    [7, 'oggetto', 'Il museo riporta in vita i fossili. Il tuo primo fossile ti aspetta nel deserto.'],
    [22, 'leggenda', 'La vecchia pietra esposta come reperto non era una pietra qualunque.'] ] },
  { id: 'pinwheel-forest', n: 'Bosco Girandola', k: 'bosco', x: 77, y: 73, m: 6, d: 'Fuori, sentieri e campi per allenarsi. Dentro, un bosco fitto dove la strada più lunga è la più ricca.', p: [
    [6, 'consiglio', 'Fuori dal bosco vivono Timburr, Sawk e Throh: la risposta alla seconda palestra. In Bianco Throh è il più comune.'],
    [7, 'oggetto', 'MT94 Spaccaroccia te la danno qui; MT86 Laccioerboso è lungo il percorso esterno.'],
    [8, 'segreto', 'Una grande roccia coperta di muschio emana un’energia speciale: fa evolvere Eevee.'] ] },
  { id: 'rumination-field', n: 'Radura Filosofia', k: 'bosco', x: 70, y: 67, m: 19, d: 'Una radura che si raggiunge solo da un punto preciso del bosco, dove il silenzio pesa.', p: [
    [19, 'leggenda', 'Virizion (Lv. 42) compare qui, ma solo dopo che hai incontrato il primo dei suoi compagni, Cobalion.'] ] },
  { id: 'skyarrow-bridge', n: 'Ponte Freccialuce', k: 'ponte', x: 68, y: 82, m: 8, d: 'Il ponte sospeso più lungo della regione. Sotto passano i camion, davanti cresce la città.', p: [
    [8, 'consiglio', 'Percorrilo a piedi la prima volta. La telecamera fa il resto.'] ] },
  { id: 'castelia-city', n: 'Austropoli', k: 'citta', x: 58, y: 89, m: 8, d: 'Cinque moli, tre grandi viali, folla a ogni ora. La città più grande di Unima.', p: [
    [9, 'oggetto', 'Nel grattacielo degli uffici batti gli allenatori fino in cima: in premio la Condividi Esperienza.'],
    [9, 'persona', 'Nel vicolo stretto c’è un caffè nascosto dove ogni tanto si fanno lotte.'],
    [9, 'evento', 'La gelateria del molo: in certi giorni i Conostropoli finiscono subito.'],
    [9, 'segreto', 'In un palazzo lavorano gli autori del gioco. Dopo i titoli di coda uno di loro ti sfida.'],
    [9, 'evento', 'Zorua: un signore nell’edificio degli autori lo consegna solo a chi ha un Celebi da evento.'] ] },
  { id: 'liberty-garden', n: 'Isola Libertà', k: 'acqua', x: 62, y: 107, m: 9, d: 'Un isolotto con un faro, raggiungibile in traghetto solo con un biglietto speciale.', p: [
    [9, 'evento', 'Victini (Lv. 15) è nel sotterraneo del faro. Il Liberticket era un dono via internet del 2011, oggi non più distribuito.'] ] },
  { id: 'route-4', n: 'Percorso 4', k: 'percorso', x: 60, y: 76, m: 10, d: 'Un’autostrada in costruzione nella tempesta di sabbia. In Bianco ai lati crescono case.', p: [
    [10, 'oggetto', 'Un operaio ti regala MT28 Fossa: perfetta per la quarta palestra.'],
    [10, 'consiglio', 'La sabbia ferisce a ogni turno chi non è Roccia, Terra o Acciaio. Porta una riserva.'],
    [10, 'evento', 'Komor ti aspetta a metà strada.'] ] },
  { id: 'desert-resort', n: 'Deserto della Quiete', k: 'rovina', x: 47, y: 73, m: 10, d: 'Dune, statue addormentate e i resti di qualcosa di molto grande.', p: [
    [10, 'consiglio', 'Prendi un Sandile: da solo risolve la quarta palestra e resta forte fino alla fine.'],
    [10, 'segreto', 'Le strane statue tra le rovine non sono statue.'],
    [27, 'segreto', 'Con un’Iramella le statue si svegliano: sono Darmanitan di livello 35 con l’abilità Stato Zen.'] ] },
  { id: 'relic-castle', n: 'Castello Sepolto', k: 'rovina', x: 41, y: 67, m: 10, d: 'La sabbia ti inghiotte e ti porta al piano di sotto. Un tempo era una reggia.', p: [
    [10, 'oggetto', 'Una visitatrice al primo piano ti fa scegliere un fossile: Fossiltappo (Tirtouga) o Fossilpiuma (Archen).'],
    [10, 'consiglio', 'Yamask vive qui: prendilo presto, diventa uno dei muri più solidi della regione.'],
    [21, 'oggetto', 'Nei piani profondi c’è MT26 Terremoto. Da sola giustifica la discesa.'],
    [27, 'leggenda', 'Nella camera più profonda, oltre un labirinto di sabbia, Volcarona (Lv. 70).'] ] },
  { id: 'nimbasa-city', n: 'Sciroccopoli', k: 'citta', x: 62, y: 57, m: 11, d: 'Luna park, stadi, musical e una stazione da cui partono treni per combattere.', p: [
    [11, 'oggetto', 'Aiuta l’anziano signore davanti al varco: ti regala la Bicicletta.'],
    [12, 'oggetto', 'MN04 Forza: te la dà un uomo nella casa a nord-ovest del Centro Pokémon.'],
    [12, 'evento', 'La ruota panoramica cambia compagno di giro a seconda della stagione.'],
    [12, 'persona', 'Teatro Musical: i gadget non servono a vincere, ma i tuoi Pokémon sul palco sono bellissimi.'],
    [12, 'consiglio', 'Negli stadi puoi lottare ogni giorno contro atleti: è l’allenamento più comodo di metà gioco.'] ] },
  { id: 'battle-subway', n: 'Metrò Lotta', k: 'edificio', x: 65, y: 61, m: 12, d: 'Sette lotte di fila su un vagone, poi un’altra corsa, poi un’altra ancora.', p: [
    [12, 'consiglio', 'Le linee semplici si affrontano con tre Pokémon portati a livello 50. I Punti Lotta comprano strumenti rari.'],
    [27, 'persona', 'I due capitreno, uno in bianco e uno in nero, aspettano alla ventunesima lotta.'] ] },
  { id: 'anville-town', n: 'Roteolia', k: 'citta', x: 10, y: 74, m: 12, d: 'Un paesino di appassionati di treni, in fondo a una linea che nessun altro prende.', p: [
    [12, 'evento', 'Il fine settimana sul ponte si fanno scambi: strumenti in cambio di altri strumenti.'],
    [12, 'segreto', 'Ci si arriva solo dalla stazione di Sciroccopoli, con la linea marrone.'] ] },
  { id: 'route-16', n: 'Percorso 16', k: 'percorso', x: 76, y: 56, m: 12, d: 'Corto, tranquillo, con un bosco che inghiotte i curiosi.', p: [
    [12, 'consiglio', 'Solosis, esclusivo di Bianco, vive qui: lento, ma con un attacco speciale che pochi reggono.'] ] },
  { id: 'lostlorn-forest', n: 'Bosco Smarrimento', k: 'bosco', x: 81, y: 47, m: 12, d: 'Chi entra senza meta si ritrova all’uscita senza sapere come.', p: [
    [12, 'segreto', 'Nel camper vive una donna che forse non è quello che sembra.'],
    [12, 'evento', 'Zoroark (Lv. 25) si rivela solo se porti con te uno dei tre cani leggendari da evento.'] ] },
  { id: 'route-5', n: 'Percorso 5', k: 'percorso', x: 51, y: 56, m: 13, d: 'Artisti di strada, camper e un uomo dai capelli di fuoco che guarda i bambini giocare.', p: [
    [13, 'persona', 'Qui incontri Nardo. Ricordati la sua faccia.'],
    [13, 'consiglio', 'Minccino vive qui: con una Pietrabrillo diventa uno degli attaccanti più divertenti del gioco.'] ] },
  { id: 'driftveil-drawbridge', n: 'Ponte Libecciopoli', k: 'ponte', x: 42, y: 57, m: 13, d: 'Un ponte mobile rosso sul grande canale.', p: [
    [13, 'segreto', 'Le ombre che corrono sul ponte sono Ducklett: passaci sopra per incontrarli, o per trovare piume che alzano le statistiche.'] ] },
  { id: 'driftveil-city', n: 'Libecciopoli', k: 'citta', x: 31, y: 58, m: 13, d: 'Porto, miniera e mercato. L’unico posto dove trovi certe radici amarissime.', p: [
    [14, 'oggetto', 'Il mercato vende erbe curative economiche. I Pokémon le detestano: calano l’amicizia.'],
    [15, 'oggetto', 'Belle ti sfida e ti consegna la MN02 Volo.'],
    [14, 'persona', 'In una casa scambiano un Basculin lineablu per il tuo Minccino.'] ] },
  { id: 'cold-storage', n: 'Deposito Frigo', k: 'edificio', x: 27, y: 67, m: 14, d: 'Container, pavimenti ghiacciati e qualcuno che si nasconde proprio dove fa più freddo.', p: [
    [14, 'consiglio', 'Vanillite vive nell’erba esterna: un tipo Ghiaccio ti sarà utilissimo per l’ottava palestra.'],
    [14, 'oggetto', 'MT55 Idrovampata è tra i container.'] ] },
  { id: 'route-6', n: 'Percorso 6', k: 'percorso', x: 25, y: 49, m: 15, d: 'Un ruscello, un centro di ricerca sulle stagioni e Deerling che cambiano colore.', p: [
    [15, 'persona', 'Al laboratorio delle stagioni mostra i Deerling di ogni stagione: ne studiano le forme.'],
    [15, 'consiglio', 'Quella Poké Ball a terra potrebbe avere le spore. Foongus si finge uno strumento.'] ] },
  { id: 'mistralton-cave', n: 'Cava Ponentopoli', k: 'grotta', x: 17, y: 44, m: 19, d: 'Buia, silenziosa, con in cima una stanza che sembra aspettare qualcuno.', p: [
    [19, 'oggetto', 'MT80 Frana è qui dentro.'],
    [19, 'consiglio', 'Axew, il drago dalle zanne: si trova solo qui.'],
    [19, 'leggenda', 'Nella Sala della Guida, in alto, Cobalion (Lv. 42). Incontrarlo libera anche i suoi compagni.'] ] },
  { id: 'chargestone-cave', n: 'Cava Pietrelettrica', k: 'grotta', x: 28, y: 40, m: 15, d: 'Pietre blu sospese in aria e fili di luce lungo le pareti.', p: [
    [15, 'oggetto', 'La Professoressa Aralia ti regala un Fortunuovo: assegnalo subito, aumenta l’esperienza guadagnata.'],
    [15, 'consiglio', 'Joltik e Ferroseed sono qui. Ferroseed, evoluto, regge quasi ogni drago.'],
    [15, 'segreto', 'Il campo magnetico della cava fa evolvere Nosepass e Magneton.'] ] },
  { id: 'mistralton-city', n: 'Ponentopoli', k: 'citta', x: 23, y: 31, m: 16, d: 'Una pista, hangar pieni di cassette di frutta e il vento sempre a favore.', p: [
    [17, 'oggetto', 'MT40 Aeroassalto e MT58 Cadutalibera si trovano in città.'],
    [16, 'persona', 'I coltivatori dietro la pista parlano di una torre dove si va a ricordare.'] ] },
  { id: 'route-7', n: 'Percorso 7', k: 'percorso', x: 32, y: 27, m: 16, d: 'Si cammina su passerelle sospese, sopra un mare d’erba altissima.', p: [
    [16, 'persona', 'In una casa scambiano un Emolga per il tuo Boldore.'],
    [27, 'leggenda', 'Durante un temporale l’anziana della casa ti invita dentro: da quel momento Thundurus (Lv. 40) vaga per la regione.'] ] },
  { id: 'celestial-tower', n: 'Torre Cielo', k: 'edificio', x: 41, y: 31, m: 16, d: 'Il luogo in cui Unima ricorda i Pokémon che non ci sono più.', p: [
    [16, 'consiglio', 'Litwick vive solo qui. È lento a crescere ma diventa un attaccante speciale spaventoso.'],
    [16, 'oggetto', 'MT65 Ombrartigli è lungo la salita.'],
    [17, 'segreto', 'Puoi risuonare la campana quando vuoi. Il timbro cambia con le ore del giorno.'] ] },
  { id: 'twist-mountain', n: 'Monte Vite', k: 'grotta', x: 37, y: 19, m: 18, d: 'Una montagna scavata a spirale. D’inverno la neve apre passaggi che in estate non esistono.', p: [
    [18, 'oggetto', 'Nardo ti consegna la MN03 Surf all’ingresso.'],
    [18, 'evento', 'In inverno la neve accumulata permette di raggiungere altri livelli della cava.'],
    [18, 'oggetto', 'MT91 Cannonflash è qui.'],
    [27, 'oggetto', 'Un minatore ti regala ogni giorno un fossile delle vecchie regioni.'] ] },
  { id: 'icirrus-city', n: 'Mistralopoli', k: 'citta', x: 50, y: 18, m: 18, d: 'Città di acquitrini e nebbia. In inverno scompare sotto la neve.', p: [
    [19, 'persona', 'Il fan club Pokémon misura l’amicizia e regala strumenti.'],
    [19, 'oggetto', 'Il negozio vende le mosse speciali più potenti e meno precise: Bora, Fuocobomba, Tuono.'] ] },
  { id: 'dragonspiral-tower', n: 'Torre Dragospira', k: 'rovina', x: 53, y: 8, m: 20, d: 'L’edificio più antico della regione. Nessuno sa chi l’abbia costruita, né perché sia intera.', p: [
    [20, 'consiglio', 'In inverno la neve crea sentieri alternativi nel cortile, dove si nasconde Druddigon.'],
    [20, 'segreto', 'All’interno vive Golett, un automa di argilla che sembra parte dell’arredamento.'],
    [26, 'leggenda', 'Se non riesci a catturare Zekrom al momento giusto, più avanti lo ritrovi in cima a questa torre.'] ] },
  { id: 'route-8', n: 'Percorso 8', k: 'percorso', x: 62, y: 19, m: 20, d: 'Pioggia, pozze e un’erba che non asciuga mai. In inverno l’acqua si ghiaccia.', p: [
    [20, 'consiglio', 'Karrablast e Shelmet evolvono solo se scambiati l’uno con l’altro.'],
    [22, 'evento', 'Belle ti sfida prima del ponte.'],
    [20, 'segreto', 'Una roccia sempre ghiacciata, vicino al Monte Vite, fa evolvere Eevee nella sua forma più fredda.'] ] },
  { id: 'moor-of-icirrus', n: 'Palude Mistralopoli', k: 'acqua', x: 63, y: 10, m: 20, d: 'Fango fino alle ginocchia e Stunfisk sotto ogni passo.', p: [
    [20, 'segreto', 'In inverno l’acquitrino gela e alcuni strumenti diventano raggiungibili a piedi.'] ] },
  { id: 'tubeline-bridge', n: 'Ponte Propulsione', k: 'ponte', x: 71, y: 21, m: 22, d: 'Un tubo d’acciaio in cui sfrecciano i vagoni della metropolitana.', p: [
    [22, 'evento', 'Il venerdì sera si raduna una banda di motociclisti: il capo è un avversario tosto.'] ] },
  { id: 'route-9', n: 'Percorso 9', k: 'percorso', x: 79, y: 23, m: 22, d: 'Il centro commerciale della regione, con un parcheggio pieno di centauri.', p: [
    [22, 'oggetto', 'Ai Magazzini trovi quasi tutto, compresi vitamine e strumenti da lotta.'],
    [22, 'consiglio', 'Pawniard è nei paraggi: attento, evolve solo a livello 52.'] ] },
  { id: 'challengers-cave', n: 'Caverna Ascesi', k: 'grotta', x: 82, y: 15, m: 22, d: 'Una grotta completamente buia in cui la gente viene ad allenarsi di proposito.', p: [
    [22, 'consiglio', 'Porta Flash e un Surf: senza, vedrai metà della grotta.'] ] },
  { id: 'opelucid-city', n: 'Boreduopoli', k: 'citta', x: 89, y: 24, m: 22, d: 'In Bianco è una città di pietra e legno, fedele alle tradizioni. In Nero è tutta luci e pavimenti animati.', p: [
    [23, 'persona', 'Aristide e Iris raccontano la storia dei due eroi. Ascoltala tutta.'],
    [23, 'segreto', 'In Pokémon Nero la capopalestra di questa città è un’altra persona: il tuo sfidante è esclusivo di Bianco.'] ] },
  { id: 'route-10', n: 'Percorso 10', k: 'percorso', x: 90, y: 15, m: 24, d: 'L’ultimo tratto all’aperto, con il fiume da una parte e la montagna davanti.', p: [
    [24, 'evento', 'Gli amici ti salutano a modo loro: cura la squadra prima di avanzare.'],
    [24, 'consiglio', 'Rufflet, esclusivo di Bianco, vive qui. Evolve tardi (Lv. 54) ma ripaga.'] ] },
  { id: 'victory-road', n: 'Via Vittoria', k: 'grotta', x: 98, y: 11, m: 24, d: 'Terrazze di roccia collegate da scivoli. Se cadi, hai solo scoperto un’altra strada.', p: [
    [24, 'oggetto', 'MT02 Dragartigli e MT93 Sprizzalampo sono lungo la salita.'],
    [24, 'leggenda', 'Nella Sala del Cimento, Terrakion (Lv. 42): compare dopo aver incontrato Cobalion.'],
    [24, 'consiglio', 'Deino vive qui. Servono livello 50 e poi 64, ma alla fine hai un drago a tre teste.'] ] },
  { id: 'pokemon-league', n: 'Lega Pokémon', k: 'edificio', x: 100, y: 4, m: 25, d: 'Quattro scale, quattro stanze, una statua al centro.', p: [
    [25, 'consiglio', 'Puoi affrontare i Superquattro in qualsiasi ordine: comincia da chi ti preoccupa di più, finché hai tutte le cure.'],
    [29, 'consiglio', 'Alla rivincita i livelli superano quota 70.'] ] },
  { id: 'ns-castle', n: 'Palazzo di N', k: 'edificio', x: 105, y: 7, m: 26, d: 'Una reggia che non era sulle mappe. Alcune stanze raccontano più di chi le abita.', p: [
    [26, 'consiglio', 'Prima della sala del trono due persone curano la tua squadra. Parla con loro.'],
    [26, 'segreto', 'C’è una cameretta piena di giochi. Fermati a guardarla davvero.'],
    [26, 'leggenda', 'Zekrom (Lv. 50) lotta al tuo fianco: catturarlo è quasi garantito e può entrare subito in squadra.'] ] },
  { id: 'route-17', n: 'Percorso 17', k: 'acqua', x: 118, y: 98, m: 19, d: 'Correnti fortissime che decidono la rotta al posto tuo.', p: [
    [19, 'consiglio', 'Prova più punti di partenza: ogni corrente porta a uno scoglio diverso.'] ] },
  { id: 'route-18', n: 'Percorso 18', k: 'percorso', x: 104, y: 98, m: 19, d: 'Una spiaggia sperduta con una casetta e un dono fuori dal comune.', p: [
    [19, 'oggetto', 'Un uomo nella casa ti affida un uovo: ne nasce Larvesta. Evolve solo al livello 59: allevarla è un atto di fede.'],
    [19, 'oggetto', 'MN05 Cascata è sulla parte occidentale.'] ] },
  { id: 'p2-laboratory', n: 'Laboratorio P&P', k: 'edificio', x: 94, y: 104, m: 19, d: 'Un laboratorio abbandonato su un’isola che nessuno nomina volentieri.', p: [
    [19, 'oggetto', 'MT24 Fulmine è qui fuori.'],
    [19, 'evento', 'Con Genesect in squadra lo scienziato consegna i moduli che cambiano il tipo della sua mossa.'] ] },
  { id: 'entralink', n: 'Intramondo', k: 'bosco', x: 76, y: 37, m: 4, d: 'Al centro della regione c’è un luogo che si raggiunge solo dal C-Gear, a metà strada con i mondi degli altri.', p: [
    [4, 'consiglio', 'Dal C-Gear puoi visitarlo in ogni momento. Un tempo ci arrivavano i Pokémon incontrati nel sogno.'] ] },
  { id: 'marvelous-bridge', n: 'Ponte Meraviglie', k: 'ponte', x: 101, y: 54, m: 27, d: 'Il ponte più alto e più silenzioso, sull’acqua che divide in due la regione.', p: [
    [27, 'segreto', 'Certe volte, a metà ponte, c’è una bambina. Poi non c’è più.'],
    [27, 'persona', 'Un tale vende un Magikarp «straordinario» per 500 Pokédollari. È un Magikarp.'] ] },
  { id: 'route-15', n: 'Percorso 15', k: 'percorso', x: 115, y: 52, m: 27, d: 'Dirupi, ponticelli e un camper che è un laboratorio di trasporti.', p: [
    [27, 'oggetto', 'Il Centro Pokétrasporto porta qui i tuoi Pokémon dai giochi per DS precedenti. Serve un secondo DS.'],
    [27, 'persona', 'Scambiano un Rotom per il tuo Ditto.'] ] },
  { id: 'white-forest', n: 'Foresta Bianca', k: 'bosco', x: 128, y: 51, m: 27, d: 'Esclusiva di Bianco: cresce o svuota a seconda delle persone che ci vivono. In Nero, al suo posto, c’è una metropoli.', p: [
    [27, 'segreto', 'Ogni abitante attira nell’erba Pokémon che altrove a Unima non esistono.'],
    [27, 'consiglio', 'Parla spesso con gli abitanti: se li trascuri, se ne vanno.'] ] },
  { id: 'route-14', n: 'Percorso 14', k: 'percorso', x: 137, y: 43, m: 27, d: 'Nebbia, cascate e gradoni di roccia.', p: [
    [27, 'consiglio', 'Con Cascata raggiungi il sentiero per il Tempio Abbondanza.'] ] },
  { id: 'abundant-shrine', n: 'Tempio Abbondanza', k: 'rovina', x: 127, y: 41, m: 27, d: 'Un piccolo tempio tra le risaie, dedicato a chi fa crescere i raccolti.', p: [
    [27, 'leggenda', 'Porta insieme Tornadus e Thundurus: Landorus (Lv. 70) arriva per separarli. Tornadus va ottenuto da Pokémon Nero.'] ] },
  { id: 'undella-town', n: 'Spiraria', k: 'citta', x: 143, y: 29, m: 27, d: 'Villeggiatura sul mare: piena d’estate, deserta nelle altre stagioni.', p: [
    [27, 'persona', 'In una villa soggiorna Camilla, Campionessa di un’altra regione. Il suo Garchomp è a livello 77.'],
    [27, 'oggetto', 'MN06 Sub: te la dà una ragazza davanti alla villa.'],
    [27, 'persona', 'Scambiano un Munchlax per il tuo Cinccino.'] ] },
  { id: 'undella-bay', n: 'Baia Spiraria', k: 'acqua', x: 152, y: 33, m: 27, d: 'Acque basse e azzurre, con quattro macchie scure sul fondo.', p: [
    [27, 'evento', 'La fauna cambia molto con la stagione: controlla la tabella prima di pescare.'] ] },
  { id: 'abyssal-ruins', n: 'Rovine degli Abissi', k: 'rovina', x: 154, y: 42, m: 27, d: 'Quattro piani sommersi, ognuno più piccolo del precedente. Le pareti sono scritte.', p: [
    [27, 'oggetto', 'Tesori antichi che un collezionista paga a peso d’oro, e quasi tutte le Lastre.'],
    [27, 'consiglio', 'La corrente ti caccia dopo un certo numero di passi: pianifica il giro prima di entrare.'] ] },
  { id: 'route-13', n: 'Percorso 13', k: 'percorso', x: 133, y: 22, m: 27, d: 'Spiaggia e scogliere battute dal vento.', p: [
    [27, 'oggetto', 'MT29 Psichico è qui.'],
    [27, 'persona', 'Un uomo cerca strumenti sulla spiaggia: passa ogni giorno, regala quello che trova.'] ] },
  { id: 'lacunosa-town', n: 'Fortebrezza', k: 'citta', x: 122, y: 24, m: 27, d: 'Un paese circondato da mura, dove di notte nessuno esce di casa.', p: [
    [27, 'leggenda', 'Entra nelle case e chiedi perché. Gli anziani se lo ricordano.'] ] },
  { id: 'giant-chasm', n: 'Fossa Gigante', k: 'grotta', x: 118, y: 12, m: 28, d: 'Un cratere con un bosco dentro. Qui un tempo cadde qualcosa.', p: [
    [28, 'leggenda', 'Kyurem (Lv. 75) è in fondo alla grotta interna. Salva prima di avvicinarti.'],
    [28, 'oggetto', 'MT13 Geloraggio e MT03 Psicoshock sono nella zona.'],
    [28, 'consiglio', 'Qui vivono Clefairy, Piloswine e altri Pokémon di vecchie generazioni.'] ] },
  { id: 'route-12', n: 'Percorso 12', k: 'percorso', x: 113, y: 28, m: 27, d: 'Colline, fiori, coleotteri.', p: [ [27, 'consiglio', 'Qui trovi Pokémon Coleottero di altre regioni, come Heracross o Pinsir: controlla quali compaiono in Bianco.'] ] },
  { id: 'village-bridge', n: 'Ponte Villaggio', k: 'ponte', x: 106, y: 30, m: 27, d: 'Un ponte su cui la gente ha costruito case duecento anni fa e non se n’è più andata.', p: [
    [27, 'segreto', 'Qui si suona: trova i musicisti sparsi per il ponte e la melodia si completa.'] ] },
  { id: 'route-11', n: 'Percorso 11', k: 'percorso', x: 98, y: 28, m: 27, d: 'Una cascata, un camper, acqua limpida.', p: [ [27, 'consiglio', 'Zona ricca di Pokémon di altre regioni: ideale per il Pokédex Nazionale.'] ] },
]
export const luogo = (id: string) => LUOGHI.find(l => l.id === id)!
// Strade del plastico: si disegnano solo quando entrambi i capi sono raggiungibili.
export const STRADE: [string, string][] = [
  ['nuvema-town', 'route-1'], ['route-1', 'accumula-town'], ['accumula-town', 'route-2'], ['route-2', 'striaton-city'], ['striaton-city', 'dreamyard'],
  ['striaton-city', 'route-3'], ['route-3', 'wellspring-cave'], ['route-3', 'nacrene-city'], ['nacrene-city', 'pinwheel-forest'], ['pinwheel-forest', 'rumination-field'],
  ['pinwheel-forest', 'skyarrow-bridge'], ['skyarrow-bridge', 'castelia-city'], ['castelia-city', 'liberty-garden'], ['castelia-city', 'route-4'], ['route-4', 'desert-resort'],
  ['desert-resort', 'relic-castle'], ['route-4', 'nimbasa-city'], ['nimbasa-city', 'route-16'], ['route-16', 'lostlorn-forest'], ['nimbasa-city', 'route-5'],
  ['route-5', 'driftveil-drawbridge'], ['driftveil-drawbridge', 'driftveil-city'], ['driftveil-city', 'cold-storage'], ['driftveil-city', 'route-6'], ['route-6', 'mistralton-cave'],
  ['route-6', 'chargestone-cave'], ['chargestone-cave', 'mistralton-city'], ['mistralton-city', 'route-7'], ['route-7', 'celestial-tower'], ['route-7', 'twist-mountain'],
  ['twist-mountain', 'icirrus-city'], ['icirrus-city', 'dragonspiral-tower'], ['icirrus-city', 'route-8'], ['route-8', 'moor-of-icirrus'], ['route-8', 'tubeline-bridge'],
  ['tubeline-bridge', 'route-9'], ['route-9', 'challengers-cave'], ['route-9', 'opelucid-city'], ['opelucid-city', 'route-10'], ['route-10', 'victory-road'], ['victory-road', 'pokemon-league'],
  ['pokemon-league', 'ns-castle'], ['opelucid-city', 'route-11'], ['route-11', 'village-bridge'], ['village-bridge', 'route-12'], ['route-12', 'lacunosa-town'], ['lacunosa-town', 'giant-chasm'],
  ['lacunosa-town', 'route-13'], ['route-13', 'undella-town'], ['undella-town', 'undella-bay'], ['undella-bay', 'abyssal-ruins'], ['undella-town', 'route-14'], ['route-14', 'abundant-shrine'],
  ['route-14', 'white-forest'], ['white-forest', 'route-15'], ['route-15', 'marvelous-bridge'], ['marvelous-bridge', 'route-16'], ['route-1', 'route-17'], ['route-17', 'route-18'], ['route-18', 'p2-laboratory'],
]
