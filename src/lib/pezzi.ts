// Le parti del salvataggio di Bianco/Nero che servono al taccuino: le stesse che il modulo del 3DS manda in rete (mod3ds/modulo/taccuino.c).
export const PEZZI = {
  borsa: { ini: 0x18400, lun: 0x9c0 }, squadra: { ini: 0x18e00, lun: 0x534 }, persona: { ini: 0x19400, lun: 0x68 }, posizione: { ini: 0x19500, lun: 0x9c }, eventi: { ini: 0x20100, lun: 0x3ec }, medaglie: { ini: 0x21200, lun: 0xec }, pokedex: { ini: 0x21600, lun: 0x4d4 },
} as const
/** Pezzi grossi o che cambiano di rado: arrivano a parte, senza fretta. */
export const LENTI = { scatole: { ini: 0x00000, lun: 0x18400 }, avventura: { ini: 0x1d900, lun: 0x5c }, pensione: { ini: 0x20e00, lun: 0x1cc } } as const
export type NomeLento = keyof typeof LENTI
export type Lente = Partial<Record<NomeLento, string>>
export type NomePezzo = keyof typeof PEZZI
/** cerco = nessun 3DS in rete; titolo = c'è, ma nessuna partita aperta; gioco = partita in corso; perso = c'era e ora tace. */
export type StatoOnda = 'cerco' | 'titolo' | 'gioco' | 'perso' | 'occupato'
/** Ciò che il ponte manda al browser. I dati del gioco viaggiano in base64, così come stanno nella memoria del DS. */
export interface Onda { stato: StatoOnda; gioco: string; pezzi: Record<NomePezzo, string> | null; viva: string | null; /** Di quanto l'orologio del 3DS è avanti rispetto a questo computer, in millisecondi. `null` se non si sa. */ scarto: number | null; indirizzi: string[] }
