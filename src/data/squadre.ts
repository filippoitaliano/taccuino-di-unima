// Squadre consigliate per finire la storia. Tutte catturabili in Bianco senza scambi né eventi.
// [specie finale, fermata da cui prenderlo, dove, perché]
export interface Consiglio { nome: string; idea: string; membri: [number, number, string, string][] }
export const CONSIGLI: Record<'erba' | 'fuoco' | 'acqua', Consiglio[]> = {
  erba: [
    { nome: 'Radici e lame', idea: 'Serperior regge e logora, gli altri colpiscono dove lui non arriva.', membri: [
      [497, 0, 'Iniziale', 'Lento a fare danni, durissimo da abbattere. Con Parassiseme decide le lotte lunghe.'],
      [508, 0, 'Percorso 1, da Lillipup', 'Il più affidabile dei primi: Prepotenza e colpi Normali fino alla Lega.'],
      [523, 3, 'Percorso 3, da Blitzle', 'Risolve la sesta palestra e corre più di quasi tutti.'],
      [553, 10, 'Deserto della Quiete, da Sandile', 'Blocca la quarta palestra e spazza Antemia e Catlina.'],
      [555, 10, 'Deserto della Quiete, da Darumaka', 'Il Fuoco che ti manca. Forzabruta fa paura.'],
      [614, 18, 'Monte Vite, da Cubchoo (d’inverno anche Percorso 7)', 'Ghiaccio fisico per Iris e per i draghi finali.'] ] },
    { nome: 'Passo felpato', idea: 'Velocità e colpi speciali. Fragile ma elettrizzante.', membri: [
      [497, 0, 'Iniziale', 'L’unico della squadra che sa incassare.'],
      [521, 3, 'Percorso 3 o Bosco Girandola, da Pidove', 'Volo sempre con te e buoni attacchi fisici.'],
      [579, 12, 'Percorso 5 o 16, da Solosis', 'Esclusivo di Bianco. Lento, ma il suo attacco speciale è enorme.'],
      [609, 16, 'Torre Cielo, da Litwick', 'Fuoco e Spettro: serve una Neropietra, vale ogni sforzo.'],
      [596, 15, 'Cava Pietrelettrica, da Joltik', 'Elettro per Anemone, Coleottero per Mirton e Catlina.'],
      [537, 6, 'Bosco Girandola, da Tympole', 'Acqua e Terra: una sola debolezza.'] ] },
  ],
  fuoco: [
    { nome: 'Fuoco e fatica', idea: 'Emboar apre le porte a spallate: nella prima metà del gioco quasi nessuno gli resiste.', membri: [
      [500, 0, 'Iniziale', 'Lotta dal livello 17: seconda e terza palestra diventano semplici.'],
      [537, 6, 'Bosco Girandola, da Tympole', 'Copre Terra, Acqua e Roccia, i tre problemi di Emboar.'],
      [521, 3, 'Percorso 3 o Bosco Girandola, da Pidove', 'Volo, e risposta a Marzio.'],
      [553, 10, 'Deserto della Quiete, da Sandile', 'Immune a Elettro e Psichico: due stanze gratuite.'],
      [598, 15, 'Cava Pietrelettrica, da Ferroseed', 'Un muro d’acciaio: guarda i draghi e non si muove.'],
      [604, 15, 'Cava Pietrelettrica, da Tynamo (raro)', 'Nessuna debolezza. Tynamo parte debolissimo: abbi pazienza.'] ] },
    { nome: 'Peso massimo', idea: 'Attacco fisico, colpi secchi, poche sottigliezze.', membri: [
      [500, 0, 'Iniziale', 'Il martello.'],
      [523, 3, 'Percorso 3, da Blitzle', 'La velocità che agli altri manca.'],
      [530, 4, 'Polvere nelle grotte, da Drilbur', 'Forse il miglior Pokémon dell’avventura: cercalo nella Falda Sotterranea.'],
      [569, 13, 'Percorso 5 o 16, da Trubbish', 'Assorbe colpi speciali e avvelena.'],
      [628, 24, 'Percorso 10, Rufflet', 'Esclusivo di Bianco. Evolve al 54: è un investimento per dopo la Lega.'],
      [612, 19, 'Cava Ponentopoli, da Axew', 'Il drago della squadra, con un Attacco spaventoso.'] ] },
  ],
  acqua: [
    { nome: 'Marea', idea: 'Samurott fa di tutto un po’; gli altri si specializzano.', membri: [
      [503, 0, 'Iniziale', 'Fisico o speciale: scegli le mosse che mancano agli altri.'],
      [508, 0, 'Percorso 1, da Lillipup', 'Compagno solido dall’inizio alla fine.'],
      [555, 10, 'Deserto della Quiete, da Darumaka', 'Brucia Artemisio in ritardo, Silvestro in orario.'],
      [530, 4, 'Polvere nelle grotte, da Drilbur', 'Annulla Invertivolt e regge la Lega.'],
      [549, 7, 'Bosco Girandola, da Petilil', 'In Bianco vive nell’erba del bosco. Con Eledanza diventa inarrestabile.'],
      [604, 15, 'Cava Pietrelettrica, da Tynamo (raro)', 'Elettro senza debolezze.'] ] },
    { nome: 'Correnti fredde', idea: 'Controllo e precisione: pensata per arrivare forte alle ultime tre sfide.', membri: [
      [503, 0, 'Iniziale', 'Con Geloraggio, dopo i titoli di coda, copre anche i draghi.'],
      [542, 7, 'Bosco Girandola, da Sewaddle', 'Veloce, evolve per amicizia: portalo sempre con te.'],
      [560, 10, 'Percorso 4 o deserto, da Scraggy', 'Buio e Lotta: perfetto contro Catlina e Mirton.'],
      [584, 14, 'Deposito Frigo, da Vanillite', 'Ghiaccio speciale già pronto per Iris.'],
      [609, 16, 'Torre Cielo, da Litwick', 'Il cannone speciale.'],
      [598, 15, 'Cava Pietrelettrica, da Ferroseed', 'L’ancora che tiene ferma la squadra.'] ] },
  ],
}
