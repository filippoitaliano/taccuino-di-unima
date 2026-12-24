// Leggende di Unima raccontate con parole nostre. Ogni passo può spostare la camera su un luogo del plastico.
export interface Leggenda { id: string; m: number; titolo: string; sotto: string; nascosta?: boolean; passi: { l: string; t: string }[] }
export const LEGGENDE: Leggenda[] = [
  { id: 'venti', m: 0, titolo: 'Una regione fatta di vento', sotto: 'Perché le città si chiamano così', passi: [
    { l: 'nuvema-town', t: 'Soffiolieve. Un soffio lieve: il vento quando non ha ancora deciso dove andare. Chi ha tradotto la mappa in italiano ha dato a ogni città la forza di un vento.' },
    { l: 'accumula-town', t: 'Più avanti il vento si alza. I nomi delle città nascondono Levante, Zefiro, Austro, Scirocco, Libeccio, Ponente, Maestrale, Borea.' },
    { l: 'accumula-town', t: 'Tienili a mente mentre viaggi. Sulla rosa dei venti stai facendo un giro completo, e l’ultima città porta il nome del vento del nord: il più freddo, quello che arriva quando si fa sul serio.' } ] },
  { id: 'ascolta', m: 1, titolo: 'Il ragazzo che ascolta', sotto: 'Primo incontro in piazza', passi: [
    { l: 'accumula-town', t: 'In piazza un uomo in tunica chiede alla folla di liberare i Pokémon. Parla bene. È proprio questo il problema.' },
    { l: 'accumula-town', t: 'Poi un ragazzo si avvicina e dice di sentire la voce del tuo compagno. Non lo dice per stupirti: sembra stupito che tu non la senta.' },
    { l: 'accumula-town', t: 'Unima è la prima regione che fa la domanda ad alta voce: e se catturare fosse sbagliato? Il gioco non ti risponderà subito. Tieni d’occhio chi pone la domanda, e chi la usa.' } ] },
  { id: 'fumo', m: 4, titolo: 'Il fumo dei sogni', sotto: 'Munna, Musharna e una scienziata ostinata', passi: [
    { l: 'dreamyard', t: 'Il Cantiere dei Sogni era un laboratorio. Qualcuno cercava energia, poi un incidente, poi più nulla. Restano muri a metà e Pokémon che si nutrono di sogni.' },
    { l: 'dreamyard', t: 'Musharna sbuffa una nebbia che prende la forma dei sogni. Per questo chi aveva qualcosa da nascondere, qui, ha visto proprio la persona di cui aveva più paura.' },
    { l: 'entralink', t: 'Zania voleva trasformare quel fumo in un ponte: addormentare un Pokémon in un mondo e svegliarne un altro nel tuo. Per qualche anno, attraverso internet, è successo davvero.' } ] },
  { id: 'newyork', m: 9, titolo: 'La città vera sotto la città', sotto: 'Da dove viene Unima', passi: [
    { l: 'skyarrow-bridge', t: 'Le regioni precedenti guardavano al Giappone. Unima guarda a New York e ai suoi dintorni: ponti sospesi, moli, metropolitana, grattacieli.' },
    { l: 'castelia-city', t: 'Austropoli è la punta di Manhattan, vista da chi ci arriva a piedi la prima volta. Le persone non ti guardano: vanno di fretta. È una scelta precisa, e fa sentire piccoli.' },
    { l: 'liberty-garden', t: 'Al largo un isolotto con un faro. A nord un quartiere di luci e palcoscenici. Un ponte mobile, un mercato, un aeroporto. E nel mezzo un deserto, che a New York non c’è: Unima è un sogno di quella città, non la sua fotografia.' } ] },
  { id: 'vittoria', m: 9, titolo: 'Il faro e la vittoria', sotto: 'Il Pokémon numero zero', nascosta: true, passi: [
    { l: 'liberty-garden', t: 'Nel Pokédex di Unima la numerazione non parte da uno. Parte da zero, e lo zero è Victini.' },
    { l: 'liberty-garden', t: 'Si racconta che due secoli fa un uomo molto ricco comprò l’intera isola e nascose Victini nel sotterraneo del faro. Non per crudeltà: aveva paura di ciò che altri avrebbero fatto con un Pokémon che regala la vittoria.' },
    { l: 'liberty-garden', t: 'È lo stesso dilemma di tutta la regione, in miniatura: proteggere qualcuno chiudendolo a chiave è ancora proteggerlo?' } ] },
  { id: 'reggia', m: 10, titolo: 'Una reggia sotto la sabbia', sotto: 'Maschere, guardiani, sarcofagi', passi: [
    { l: 'relic-castle', t: 'Dove ora c’è sabbia c’era una civiltà. Lo dicono i muri, e lo dicono i Pokémon che sono rimasti.' },
    { l: 'relic-castle', t: 'Yamask porta con sé una maschera: era il suo volto quando era una persona. A volte la guarda e piange. È una delle idee più malinconiche mai nascoste in un Pokédex.' },
    { l: 'desert-resort', t: 'Sigilyph sorvola ancora la stessa rotta, ripetendo la ronda per proteggere una città che non esiste più. Nessuno gli ha detto che può smettere.' } ] },
  { id: 'ruota', m: 12, titolo: 'La ruota panoramica', sotto: 'Una confessione a trenta metri d’altezza', passi: [
    { l: 'nimbasa-city', t: 'N adora la ruota: il movimento, la meccanica, la perfezione del cerchio. Ti invita a salire per cercare insieme chi stai inseguendo.' },
    { l: 'nimbasa-city', t: 'In cima, dove non puoi scendere, ti dice chi è: il re del Team Plasma. Lo dice con dolcezza, come se fosse una buona notizia.' },
    { l: 'nimbasa-city', t: 'Nota una cosa: non ti minaccia mai. Vuole convincerti. È un avversario che spera di avere torto, o almeno di trovare qualcuno capace di dimostrarglielo.' } ] },
  { id: 'campana', m: 17, titolo: 'La torre che ricorda', sotto: 'Campane, candele, commiati', passi: [
    { l: 'celestial-tower', t: 'Si sale tra file di lapidi. Qualcuno porta fiori, qualcuno si allena, qualcuno resta seduto. La morte, a Unima, ha un indirizzo.' },
    { l: 'celestial-tower', t: 'La fiammella di Litwick sembra fare strada ai viandanti. In realtà si nutre della forza vitale di chi la segue. Eppure è adorabile: è questa la trappola.' },
    { l: 'celestial-tower', t: 'In cima, la campana. Si dice che il suono riveli il carattere di chi la suona e che calmi gli spiriti. Suonala di notte, e poi torna di giorno. Non è lo stesso suono.' } ] },
  { id: 'spade', m: 19, titolo: 'Tre contro un esercito', sotto: 'I moschettieri di Unima', passi: [
    { l: 'mistralton-cave', t: 'Una guerra tra esseri umani incendiò una foresta. I Pokémon che la abitavano rimasero intrappolati nel fuoco.' },
    { l: 'twist-mountain', t: 'Arrivarono in tre. Uno guidò la fuga con la sola presenza, uno sfondò i muri che bloccavano la strada, una deviò le fiamme rapida come il vento.' },
    { l: 'pinwheel-forest', t: 'Da allora evitano le persone. Per questo devi trovare Cobalion per primo: solo quando lui ti accetta anche gli altri si lasciano avvicinare.' },
    { l: 'pinwheel-forest', t: 'Si mormora di un quarto, un puledro rimasto orfano in quell’incendio e cresciuto da loro. Nel tuo gioco esiste, ma nessuna strada porta fin da lui.' } ] },
  { id: 'fossile', m: 19, titolo: 'L’isola senza cartelli', sotto: 'Laboratorio P&P', nascosta: true, passi: [
    { l: 'p2-laboratory', t: 'Lontano da tutto, il Team Plasma aveva un laboratorio. Uno scienziato riportò in vita un predatore vecchio di trecento milioni di anni e gli montò un cannone sulla schiena.' },
    { l: 'p2-laboratory', t: 'N scoprì il progetto e ne ordinò la chiusura: per lui quella non era liberazione, era il contrario. Lo scienziato è rimasto lì, a finire il lavoro da solo.' },
    { l: 'p2-laboratory', t: 'È uno dei pochi luoghi in cui vedi N dire di no ai suoi. Tienilo a mente, più avanti peserà.' } ] },
  { id: 'eroi', m: 23, titolo: 'Due eroi, un solo drago', sotto: 'Verità e ideali', passi: [
    { l: 'opelucid-city', t: 'All’inizio il drago era uno, e gli eroi due: fratelli gemelli. Insieme fondarono Unima.' },
    { l: 'dragonspiral-tower', t: 'Poi litigarono. Il maggiore cercava la verità, il minore gli ideali. Il drago, che voleva bene a entrambi, si divise: Reshiram, bianco, seguì la verità; Zekrom, nero, seguì gli ideali.' },
    { l: 'relic-castle', t: 'Nessuno dei due poteva vincere, perché nessuno dei due aveva torto. Smisero. Ma i figli ricominciarono, e i due draghi ridussero la regione in cenere prima di addormentarsi in due pietre.' },
    { l: 'opelucid-city', t: 'Ora hai la Scurolite. Il drago degli ideali non sceglie chi ha ragione: sceglie chi è disposto a costruire un mondo che ancora non c’è.' } ] },
  { id: 'nero', m: 27, titolo: 'Perché nella Bianca il drago è nero', sotto: 'L’inversione su cui poggia tutto', passi: [
    { l: 'ns-castle', t: 'Giochi alla Versione Bianca e il tuo compagno è un drago nero. Non è uno scherzo da copertina: la storia parla di opposti che si contengono.' },
    { l: 'ns-castle', t: 'I nomi lo sussurrano: in giapponese shiro è bianco, kuro è nero. Li senti dentro Reshiram e Zekrom.' },
    { l: 'ns-castle', t: 'N porta la verità: i Pokémon soffrono, l’ha visto con i suoi occhi. Tu porti un ideale: che persone e Pokémon insieme siano migliori. Alla fine non vinci perché lui mente. Vinci perché la sua verità è incompleta.' } ] },
  { id: 'cameretta', m: 27, titolo: 'La cameretta', sotto: 'La stanza più triste del castello', nascosta: true, passi: [
    { l: 'ns-castle', t: 'Un trenino, un canestro, uno skateboard. Una stanza da bambino con la musica di un carillon che si inceppa. Alcuni giochi hanno segni di unghie.' },
    { l: 'ns-castle', t: 'Qui è cresciuto N. Ghecis lo circondò solo di Pokémon feriti dalle persone, perché non ne conoscesse mai altri. Gli costruì attorno una verità su misura, poi gli mise una corona.' },
    { l: 'ns-castle', t: 'Antea e Concordia, le due donne che ti curano nel castello, gli hanno voluto bene davvero. Lo sapevano. È il motivo per cui non ti chiedono di fermarti.' },
    { l: 'ns-castle', t: 'Rileggi da qui tutto il gioco: ogni volta che N ti ha chiesto di ascoltare il tuo Pokémon, stava scoprendo che il mondo non era come glielo avevano raccontato.' } ] },
  { id: 'saggi', m: 27, titolo: 'Dopo il castello', sotto: 'I Sette Saggi e il Trio Oscuro', passi: [
    { l: 'nuvema-town', t: 'Bellocchio, della Polizia Internazionale, ti chiede di trovare i Saggi ancora in fuga. Sono sparsi nei luoghi che hai già visitato: rivederli adesso fa un altro effetto.' },
    { l: 'cold-storage', t: 'Alcuni erano convinti della causa, altri volevano solo comandare. Ascoltali prima di farli arrestare: sono la confessione che Ghecis non farà mai.' },
    { l: 'nimbasa-city', t: 'Il Trio Oscuro invece non risponde a nessuna legge. Devono la vita a Ghecis e la spendono per lui. Ti porteranno anche le sfere dei draghi: non per amicizia, per saldare un conto.' } ] },
  { id: 'tempesta', m: 27, titolo: 'Vento, tuono, terra', sotto: 'Il tempio tra le risaie', passi: [
    { l: 'route-7', t: 'Due spiriti dispettosi correvano nel cielo: uno portava uragani, l’altro fulmini. Dove passavano, i raccolti finivano a terra.' },
    { l: 'abundant-shrine', t: 'Landorus scese a fermarli. Dove cammina, il terreno torna fertile: per questo i contadini gli hanno costruito un tempio e non una statua.' },
    { l: 'abundant-shrine', t: 'Nella tua versione vaga solo Thundurus. Per vedere Landorus servono entrambi i litiganti, e quindi l’aiuto di chi gioca a Nero. Anche questa leggenda, a modo suo, parla di fare pace.' } ] },
  { id: 'bianconero', m: 27, titolo: 'La città che non hai', sotto: 'Foresta Bianca e Città Nera', passi: [
    { l: 'white-forest', t: 'Nella tua cartuccia, a est, c’è una foresta. In quella di un amico, nello stesso punto, una metropoli di mercanti e neon.' },
    { l: 'white-forest', t: 'Lì si compra, qui si coltiva. Entrambe vivono di persone: se le trascuri si svuotano. Nessuna delle due è quella giusta.' },
    { l: 'opelucid-city', t: 'Anche Boreduopoli cambia: pietra e legno per te, luce e metallo per loro. E a proposito di opposti: la palestra non ha lo stesso capo.' } ] },
  { id: 'bambina', m: 27, titolo: 'La bambina sul ponte', sotto: 'Ponte Meraviglie', nascosta: true, passi: [
    { l: 'marvelous-bridge', t: 'Attraversi il ponte e per un istante, a metà, c’è una bambina. Non parla. Al passo successivo non c’è più.' },
    { l: 'marvelous-bridge', t: 'Chi vive nei dintorni ricorda una bambina che giocava lì con il suo Abra. Il gioco non spiega altro, e non mette nessuna freccia.' },
    { l: 'marvelous-bridge', t: 'Fan e curiosi hanno unito i puntini in modi diversi. La cosa certa è che qualcuno ha programmato un fantasma, e non l’ha scritto da nessuna parte.' } ] },
  { id: 'notte', m: 28, titolo: 'La notte di Fortebrezza', sotto: 'Le mura non servono contro le persone', passi: [
    { l: 'lacunosa-town', t: 'A Fortebrezza, quando fa buio, si rientra. Il muro intorno al paese è antico e gli anziani non scherzano quando lo spiegano.' },
    { l: 'giant-chasm', t: 'Qualcosa cadde dal cielo e aprì un cratere. Dentro viveva una creatura che di notte arrivava con il vento gelido e portava via persone e Pokémon.' },
    { l: 'giant-chasm', t: 'Kyurem è Drago e Ghiaccio, ed è asimmetrico, come se gli mancasse qualcosa. In molti pensano che sia ciò che è rimasto del drago originale dopo che verità e ideali se ne sono andati.' },
    { l: 'giant-chasm', t: 'Il gioco non lo conferma. Ma prova a pensarci mentre lo guardi: un corpo vuoto, che aspetta. Né bianco né nero.' } ] },
  { id: 'abissi', m: 28, titolo: 'Quattro piani sott’acqua', sotto: 'Le iscrizioni delle Rovine degli Abissi', nascosta: true, passi: [
    { l: 'abyssal-ruins', t: 'Sotto la baia c’è un edificio a gradoni, più stretto a ogni piano. Le pareti sono coperte da una scrittura che nessuno nel gioco sa leggere.' },
    { l: 'abyssal-ruins', t: 'I giocatori l’hanno decifrata simbolo per simbolo. Alcuni testi sono al contrario, altri parlano di numeri primi. Quello che dicono non è una maledizione: è gratitudine verso un re e verso i Pokémon.' },
    { l: 'abyssal-ruins', t: 'Ogni volta che fai troppi passi l’acqua ti riporta fuori. Il luogo ti lascia guardare, non restare.' } ] },
  { id: 'resta', m: 30, titolo: 'Che cosa resta', sotto: 'L’ultima pagina', passi: [
    { l: 'nuvema-town', t: 'Tre amici partono insieme. Uno vuole diventare forte e scopre di non sapere perché. Una scopre di non essere forte, e trova comunque la sua strada. L’altro sei tu.' },
    { l: 'pokemon-league', t: 'Nardo aveva perso il suo primo compagno e aveva smesso di prendersi sul serio. N aveva avuto tutto tranne qualcuno con cui parlare. Il viaggio li ha cambiati almeno quanto ha cambiato te.' },
    { l: 'nuvema-town', t: 'Verità o ideali? La risposta della regione è: prima ascolta. Poi parti lo stesso.' } ] },
]

// Fogli nascosti nel plastico: si trovano esplorando la mappa.
export interface Foglio { id: string; l: string; dx: number; dy: number; t: string }
export const FOGLI: Foglio[] = [
  { id: 'f1', l: 'nuvema-town', dx: 4, dy: 1, t: 'Le stagioni cambiano ogni mese vero. In un anno Unima vive tre primavere, tre estati, tre autunni e tre inverni.' },
  { id: 'f2', l: 'accumula-town', dx: -5, dy: 1, t: 'Fino ai titoli di coda incontrerai solo Pokémon mai visti prima: 156 specie nuove, nessuna vecchia conoscenza. È successo solo a Unima.' },
  { id: 'f3', l: 'striaton-city', dx: -5, dy: -3, t: 'Nei percorsi la musica ha uno strumento in più quando cammini. Fermati un attimo: la batteria si ferma con te.' },
  { id: 'f4', l: 'wellspring-cave', dx: 3, dy: -3, t: 'Quando un tuo Pokémon sta per cedere, il classico allarme diventa un vero brano musicale. Qui la paura ha il ritmo.' },
  { id: 'f5', l: 'pinwheel-forest', dx: -4, dy: 4, t: 'Da questa regione in poi le MT non si consumano più. Prima di Unima ogni disco si usava una volta sola.' },
  { id: 'f6', l: 'castelia-city', dx: 5, dy: 4, t: 'Tre ballerini si allenano in giro per Austropoli. Rimettili insieme: ti ringrazieranno con qualcosa di concreto.' },
  { id: 'f7', l: 'desert-resort', dx: -4, dy: 5, t: 'Cinquant’anni fa qualcosa si schiantò nel deserto. Dicono che un Pokémon sia arrivato così. Nessuno ha mai detto quale.' },
  { id: 'f8', l: 'nimbasa-city', dx: 5, dy: 2, t: 'Quando a un capopalestra resta un solo Pokémon, la musica cambia. Non è agitazione: è il tema della tua vittoria, che comincia prima.' },
  { id: 'f9', l: 'driftveil-city', dx: -6, dy: 1, t: 'Bianco privilegia le lotte a rotazione, Nero le triple. Stessa regione, due modi diversi di stare in campo.' },
  { id: 'f10', l: 'chargestone-cave', dx: 4, dy: -2, t: 'Klink comparve in questa cava all’improvviso, circa un secolo fa. Prima, nei registri, non c’è una riga.' },
  { id: 'f11', l: 'celestial-tower', dx: 4, dy: 2, t: 'Certi giganti d’argilla portano un sigillo sul petto. Chi li ha studiati consiglia di non toglierlo.' },
  { id: 'f12', l: 'icirrus-city', dx: -5, dy: 2, t: 'D’inverno la neve copre porte e recinti e apre strade nuove. Se il tuo DS segna aprile, agosto o dicembre, torna qui.' },
  { id: 'f13', l: 'opelucid-city', dx: 5, dy: 1, t: 'Nel cuore di ogni vecchio dojo c’è una frase su chi cade. Qui la frase è una sola: chiedi al tuo drago.' },
  { id: 'f14', l: 'route-18', dx: -4, dy: -3, t: 'Quando la cenere oscurò il cielo, si dice che un insetto di fuoco abbia preso il posto del sole.' },
  { id: 'f15', l: 'ns-castle', dx: 4, dy: 3, t: 'N è solo l’iniziale. Il nome completo richiama un’armonia naturale: qualcuno l’ha scelto come si sceglie un titolo, non un nome.' },
  { id: 'f16', l: 'undella-town', dx: -4, dy: -4, t: 'D’estate le ville si riempiono di allenatori ricchi e fortissimi. Nelle altre stagioni restano solo le onde.' },
  { id: 'f17', l: 'white-forest', dx: 4, dy: 4, t: 'La foresta cresce con le persone. Un bosco che ha bisogno di vicini di casa: in quale altra regione l’hai visto?' },
  { id: 'f18', l: 'giant-chasm', dx: 5, dy: -1, t: 'Bianco, nero, e in mezzo il ghiaccio. Tre draghi, un solo posto vuoto.' },
]
