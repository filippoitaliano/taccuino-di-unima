import type { Socket } from 'node:dgram'
type Monster = [species: number, hp: number, hpMax: number, level: number]
export function fakeDs(o?: { door?: number; bridge?: string; step?: number; site?: string }): { ram: Buffer; liveData: Buffer; sock: Socket; piece(i: number): void; sendLive(): void; title(x: boolean): void; hush(x: boolean): void; map(n: number): void; badges(n: number): void; item(id: number, n: number): void; clock(d?: Date, halves?: number): void; battle(l: Monster[][], isDouble?: number): void; close(): void }
