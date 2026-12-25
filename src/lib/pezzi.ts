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
export interface Onda {
  stato: StatoOnda; gioco: string; pezzi: Record<NomePezzo, string> | null; viva: string | null
  /** L'ora del 3DS letta come se fosse UTC, meno quella di chi riceve. Il fuso lo sa solo il browser: vedi scartoDi. */
  orologio: { scarto: number; certo: boolean } | null; indirizzi: string[]
}
/** Solo i campi che cambiano da `a` a `b`; dei pezzi, solo quelli diversi. */
export function differenza(a: Onda, b: Onda): Partial<Onda> {
  const d: Record<string, unknown> = {}; for (const k of Object.keys(b) as (keyof Onda)[]) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) d[k] = b[k]
  if (a.pezzi && b.pezzi && d.pezzi) d.pezzi = Object.fromEntries(Object.entries(b.pezzi).filter(([k, x]) => a.pezzi![k as NomePezzo] !== x))
  return d as Partial<Onda>
}
export const unisci = (a: Onda, d: Partial<Onda>): Onda => ({ ...a, ...d, pezzi: d.pezzi === undefined ? a.pezzi : d.pezzi && { ...a.pezzi, ...d.pezzi } })
/** Di quanto l'orologio del 3DS è avanti rispetto a questo dispositivo, in millisecondi. Visto dall'accensione, o avanti, è giusto. Se invece è indietro forse ha solo dormito, e vale l'ora di qui. */
export function scartoDi(o: { scarto: number; certo: boolean }, fuso = new Date().getTimezoneOffset()): number {
  const s = o.scarto + fuso * 60000
  return Math.abs(s) < 90000 || (!o.certo && s < 0) ? 0 : Math.round(s / 1000) * 1000
}
