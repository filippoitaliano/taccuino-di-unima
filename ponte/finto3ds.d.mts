import type { Socket } from 'node:dgram'
type Mostro = [specie: number, ps: number, psMax: number, livello: number]
export function fintoDs(o?: { porta?: number; ponte?: string; passo?: number; sito?: string }): { ram: Buffer; viva: Buffer; sock: Socket; pezzo(i: number): void; mandaViva(): void; titolo(x: boolean): void; zitto(x: boolean): void; mappa(n: number): void; medaglie(n: number): void; oggetto(id: number, n: number): void; orologio(d?: Date, mezzi?: number): void; lotta(l: Mostro[][], doppia?: number): void; chiudi(): void }
