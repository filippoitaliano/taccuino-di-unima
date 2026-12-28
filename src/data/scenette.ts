// Le piccole cose che succedono negli edifici mentre si gioca. {a} e {b} sono due compagni della squadra. Testi nostri.
import type { Posto } from '../lib/edifici'

export const SCENETTE: Record<Posto, string[]> = {
  centro: ['{a} saluta tutti quelli in fila, uno per uno.', '{a} ha trovato il divano più morbido e non intende muoversi.', '{a} e {b} guardano il cuore sullo schermo battere a tempo.', '{a} prova a leggere un depliant. Al contrario.', 'L’infermiera fa una carezza a {a}. {b} si mette in fila per averla.', '{a} si specchia nel pavimento lucidissimo.'],
  palestra: ['Dagli spalti qualcuno grida il nome di {a}!', '{a} si scalda saltellando sul posto.', '{a} e {b} si scambiano uno sguardo: ci siamo.', 'Parte la ola. {a} prova a seguirla.', '{a} studia il campo come se dovesse impararlo a memoria.'],
  museo: ['{a} fissa lo scheletro. Lo scheletro, forse, fissa {a}.', '{b} giura di aver visto muoversi una costola.', '{a} appiccica il naso alla teca. Resta l’impronta.', 'Silenzio, si legge. {a} sfoglia un libro senza figure con grande serietà.', '{a} si mette in posa accanto alle ossa: potrebbe finire in catalogo.'],
  metro: ['{a} ha capito perché c’è la riga gialla. {b} non ancora.', 'Un soffio d’aria dalla galleria: sta arrivando qualcosa.', '{a} saluta i finestrini. Da dentro qualcuno risponde.', '{b} conta le fermate sul cartello, poi ricomincia.', '{a} ascolta le rotaie cantare.'],
  musical: ['{a} ha il ritmo nel sangue. {b} ha più che altro entusiasmo.', 'Il riflettore cerca {a} e {a} cerca il riflettore.', 'Applausi! {a} fa l’inchino, poi un altro, poi un altro.', '{a} improvvisa un passo nuovo: da oggi si chiama così.', 'In prima fila qualcuno batte il tempo con i piedi.'],
  laboratorio: ['{a} si specchia in una provetta e si trova molto interessante.', 'La macchina fa «bip». {a} risponde.', '{b} cammina sui fogli sparsi. Adesso sono dati con le impronte.', '{a} segue l’elica di luce con gli occhi finché gira la testa.'],
  scuola: ['{a} alza la zampa. Non sa la risposta, ma la alza lo stesso.', '{a} e {b} si passano un bigliettino. C’è disegnata una bacca.', 'Qualcuno in fondo all’aula applaude {a} solo perché è lì.', '{b} ha assaggiato un gesso: bocciato.', '{a} legge la lavagna con aria molto, molto competente.', 'Suona la campanella! {a} è già alla porta.'],
  negozio: ['{a} ha già scelto. Ha scelto tutto.', '{b} fa la guardia al cesto delle Ball.', '{a} annusa una scatola, poi un’altra, poi di nuovo la prima.', 'Alla cassa sorridono a {a}: cliente dell’anno.'],
  ufficio: ['{a} preme un tasto a caso. Nessuno se ne è accorto.', '{b} guarda la città dall’alto e si sente in cima al mondo.', 'Qualcuno corre con dei fogli in mano. {a} corre insieme, per solidarietà.', '{a} si addormenta sulla sedia con le ruote. La sedia va.'],
  casa: ['{a} annusa il tappeto, ci gira sopra tre volte e si accomoda.', 'La teiera fischia. {a} fischia più forte.', '{b} guarda la televisione da così vicino che la annusa.', '{a} ha trovato una briciola. È la giornata migliore di sempre.', 'Fuori fa il tempo che fa: {a} e {b} si godono la finestra.'],
}
/** Le lezioni sulla lavagna: i problemi di stato, come funzionano in questa edizione. `s`: gli appunti col gesso. */
export const LEZIONI: { n: string; s: [string, string]; t: string }[] = [
  { n: 'Veleno', s: ['−1/8 PS a turno', 'cura: Antidoto'], t: 'Chi è avvelenato perde un ottavo dei PS a ogni turno. Fuori dalla lotta, per fortuna, il veleno non fa più danni.' },
  { n: 'Scottatura', s: ['Attacco dimezzato', 'cura: Antiscottatura'], t: 'Una scottatura toglie un ottavo dei PS a turno e dimezza i danni delle mosse fisiche. Contro chi picchia forte vale quanto uno scudo.' },
  { n: 'Paralisi', s: ['Velocità ridotta', 'cura: Antiparalisi'], t: 'La paralisi riduce la Velocità a un quarto e una volta su quattro blocca il turno. È anche un ottimo aiuto quando vuoi catturare qualcuno.' },
  { n: 'Sonno', s: ['1–3 turni a dormire', 'cura: Sveglia'], t: 'Chi dorme salta da uno a tre turni. Un Pokémon addormentato è molto più facile da catturare: prima il sonno, poi la Ball.' },
  { n: 'Gelo', s: ['si scioglie per caso', 'cura: Antigelo'], t: 'Chi è congelato non si muove, ma a ogni turno ha una possibilità su cinque di liberarsi. Una mossa di tipo Fuoco lo scongela subito.' },
]
/** Quello che si può guardare da vicino al museo. */
export const TECHE: { n: string; t: string }[] = [
  { n: 'Lo scheletro', t: 'Un grande Pokémon alato, montato osso per osso. Le ali erano enormi rispetto al corpo: chi lo ha studiato pensa a un viaggiatore, di quelli che attraversano gli oceani.' },
  { n: 'I fossili', t: 'Una spirale di pietra e un dente. Un fossile non è l’osso: è la forma che l’osso ha lasciato, riempita dalla roccia in milioni di anni.' },
  { n: 'Il meteorite', t: 'Viene dallo spazio e sembra una pietra qualunque. Di notte, però, i custodi dicono che si illumina un poco. Qui ho esagerato, ma di poco.' },
]
