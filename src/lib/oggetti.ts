// Gli oggetti che arrivano dalla cartuccia: che faccia hanno e a che cosa servono. Parole nostre.
import slug from '../data/gen/itemslug.json'
import { STRUMENTI_TESTI } from '../data/strumenti'
import { macchina, OGGETTI } from './borsa'
import { MOSSE, MT, TIPI } from './dati'

const ARCHIVIO = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/', TIPO_EN = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']
/** Il nome per esteso: di una MT si dice anche la mossa. */
export const nomeOggetto = (id: number) => { const k = macchina(id), m = k && MOSSE[MT[k]]; return m ? `${OGGETTI[id]} ${m[0]}` : OGGETTI[id] ?? 'Uno strumento' }
/** L'immagine di un oggetto, caricata dalla rete come gli sprite dei Pokémon. */
export function urlOggetto(id: number): string | null {
  const k = macchina(id); if (k) { const m = MOSSE[MT[k]]; return m ? `${ARCHIVIO}${k > 100 ? 'hm' : 'tm'}-${k > 100 && !['normal', 'flying', 'water', 'fighting'].includes(TIPO_EN[m[1]]) ? 'normal' : TIPO_EN[m[1]]}.png` : null }
  const s = (slug as Record<string, string>)[id]; return s ? ARCHIVIO + s + '.png' : null
}
/** Il tipo della mossa, se è una MT o una MN. */
export const tipoMacchina = (id: number) => { const k = macchina(id); return k && MOSSE[MT[k]] ? MOSSE[MT[k]][1] : null }

const PS: Record<number, string> = { 17: '20', 26: '50', 25: '200', 30: '50', 31: '60', 32: '80', 33: '100', 34: '50', 35: '200', 43: '20', 134: '20', 155: '10' }
const TESTI: Record<number, string> = {
  1: 'Prende qualunque Pokémon, sempre. Ce n’è una sola: tienila per chi conta davvero.', 2: 'Prende il doppio meglio di una Poké Ball.', 3: 'Prende una volta e mezza meglio di una Poké Ball.', 4: 'Per prendere un Pokémon selvatico. Prima indeboliscilo.',
  6: 'Ottima con i Pokémon di tipo Acqua e Coleottero.', 7: 'Ottima quando si va sott’acqua.', 8: 'Più il Pokémon è di livello basso, meglio funziona.', 9: 'Ottima con una specie che hai già preso.', 10: 'Più la lotta dura, meglio funziona.', 11: 'Comoda: chi ci finisce dentro si affeziona prima.', 12: 'Come una Poké Ball, ma bianca. Arriva in regalo ogni dieci.', 13: 'Ottima di notte e nelle grotte.', 14: 'Rimette in forze chi cattura.', 15: 'Lanciala al primo turno: funziona cinque volte meglio.', 16: 'Rossa e rara: solo per le grandi occasioni.',
  18: 'Cura dal veleno.', 19: 'Cura le scottature.', 20: 'Scioglie il ghiaccio.', 21: 'Sveglia chi dorme.', 22: 'Cura dalla paralisi.', 27: 'Cura ogni problema di stato.', 36: 'Cura ogni problema di stato, ma è amarissima.', 591: 'Il gelato famoso di Austropoli: cura ogni problema di stato.',
  23: 'Restituisce tutti i PS e cura ogni problema di stato.', 24: 'Restituisce tutti i PS.', 28: 'Rianima chi è esausto, con metà dei PS.', 29: 'Rianima chi è esausto, con tutti i PS.', 37: 'Rianima chi è esausto, ma ha un sapore terribile.', 44: 'Rianima tutta la squadra. Una volta sola.', 38: 'Restituisce 10 PP a una mossa.', 39: 'Restituisce tutti i PP a una mossa.', 40: 'Restituisce 10 PP a tutte le mosse.', 41: 'Restituisce tutti i PP a tutte le mosse.',
  50: 'Fa salire di un livello, subito.', 51: 'Aumenta i PP massimi di una mossa.', 53: 'Porta al massimo i PP di una mossa.', 63: 'Permette di scappare da un Pokémon selvatico.', 64: 'Permette di scappare da un Pokémon selvatico.', 577: 'Permette di scappare da un Pokémon selvatico.', 76: 'Tiene lontani i Pokémon deboli per 200 passi.', 77: 'Tiene lontani i Pokémon deboli per 250 passi.', 79: 'Tiene lontani i Pokémon deboli per 100 passi.', 78: 'Riporta all’ingresso di una grotta, in un attimo.',
  72: 'Qualcuno a Unima li scambia.', 73: 'Qualcuno a Unima li scambia.', 74: 'Qualcuno a Unima li scambia.', 75: 'Qualcuno a Unima li scambia.', 94: 'Usalo nell’erba: attira i Pokémon selvatici.', 112: 'Una sfera che pesa più di quanto sembra.',
  428: 'Tutto quello che serve per esplorare i Sotterranei.', 442: 'La mappa di Unima. Quella di carta, però, ce l’hai già davanti.', 450: 'Si corre! La mappa scorrerà più in fretta anche qui.', 445: 'Con questo si pesca.', 446: 'Con questo si pesca meglio.', 447: 'Con questo si pescano i Pokémon più forti.', 448: 'Un annaffiatoio a forma di papera.', 471: 'Suona quando c’è uno strumento nascosto vicino.', 474: 'Il suo suono è limpidissimo.', 465: 'Registra le lotte da rivedere.', 578: 'Contiene tutto per travestire i Pokémon al Musical.', 621: 'Chiama la prof e gli amici, ovunque tu sia.', 638: 'Uno specchio che mostra la vera forma.', 532: 'Reagisce al drago del cielo.', 616: 'Dentro dorme il drago bianco.', 617: 'Dentro dorme il drago nero.', 574: 'Apre un passaggio per mare.', 626: 'Chiama la prof e gli amici, ovunque tu sia.', 630: 'Fa passare dove prima era vietato.', 631: 'Aiuta a trovare un uovo.', 632: 'Rende più facile incontrare un cromatico.',
}
const VENDI = new Set([86, 87, 88, 89, 90, 91, 92, 106, 571, 580, 581, 582, 583, 584, 585, 586, 587, 588, 589, 590]), FOSSILI = new Set([99, 100, 101, 102, 103, 104, 105, 572, 573])
const VITAMINE: Record<number, string> = { 45: 'i PS', 46: 'l’Attacco', 47: 'la Difesa', 48: 'la Velocità', 49: 'l’Attacco Speciale', 52: 'la Difesa Speciale', 565: 'i PS', 566: 'l’Attacco', 567: 'la Difesa', 568: 'l’Attacco Speciale', 569: 'la Difesa Speciale', 570: 'la Velocità' }
const BACCHE: Record<number, string> = { 149: 'Cura dalla paralisi.', 150: 'Sveglia chi dorme.', 151: 'Cura dal veleno.', 152: 'Cura le scottature.', 153: 'Scioglie il ghiaccio.', 154: 'Restituisce 10 PP a una mossa.', 156: 'Toglie la confusione.', 157: 'Cura ogni problema di stato.', 158: 'Restituisce un quarto dei PS.' }
/** Una riga sola: a che cosa serve. */
export function aCheServe(id: number): string {
  const k = macchina(id); if (k) { const m = MOSSE[MT[k]]; return m ? `Insegna ${m[0]}, di tipo ${TIPI[m[1]]}. ${k > 100 ? 'Serve anche fuori dalle lotte.' : 'Non si consuma: usala quanto vuoi.'}` : 'Insegna una mossa.' }
  if (TESTI[id]) return TESTI[id]; if (PS[id]) return `Restituisce ${PS[id]} PS.`; if (VITAMINE[id]) return `Fa crescere un po’ ${VITAMINE[id]}, per sempre.`; if (BACCHE[id]) return BACCHE[id] + ' Se un Pokémon la tiene, la usa da solo.'
  const nome = OGGETTI[id] ?? ''; if (STRUMENTI_TESTI[nome]) return STRUMENTI_TESTI[nome]
  if (VENDI.has(id)) return 'Non serve in lotta, ma si vende bene.'; if (FOSSILI.has(id)) return 'Un fossile: al museo di Zefiropoli possono riportarlo in vita.'
  if (id >= 548 && id <= 564) return 'Rinforza una sola volta le mosse del suo tipo, poi svanisce.'; if (id >= 149 && id <= 212) return 'Una bacca: falla tenere a un Pokémon.'; if (id >= 137 && id <= 148) return 'Carta da lettere: la porta un Pokémon.'
  if ([222, 233, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251].includes(id) || (id >= 298 && id <= 313)) return 'Rinforza di un quinto le mosse del suo tipo, se un Pokémon lo tiene.'
  if (id >= 55 && id <= 62) return 'Si usa in lotta: dà una spinta fino alla fine dello scontro.'; if ((id >= 80 && id <= 85) || (id >= 107 && id <= 109)) return 'Fa evolvere alcuni Pokémon.'
  return (id >= 428 && id <= 484) || (id >= 501 && id <= 536) || id >= 616 ? 'Uno strumento importante: tienilo caro.' : 'Un nuovo strumento in borsa.'
}
