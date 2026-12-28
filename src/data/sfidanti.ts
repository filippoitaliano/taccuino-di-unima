// Come si presentano gli sfidanti, coi pupazzi del taccuino: colori e tagli nostri, giusto per riconoscerli.
import { GENTE, type Aspetto } from '../world/gente'

const L: Record<string, Aspetto> = {
  n: { pelle: '#f9dcc4', capelli: '#7fb069', taglio: 'lungo', maglia: '#ffffff', sotto: '#c9b48a', cappello: '#33353f' },
  'trio-erba': { pelle: '#f7cda8', capelli: '#6fae52', taglio: 'corto', maglia: '#ffffff', sotto: '#26262e', camice: '#2b2f38' }, 'trio-fuoco': { pelle: '#f7cda8', capelli: '#d8432c', taglio: 'corto', maglia: '#ffffff', sotto: '#26262e', camice: '#2b2f38' }, 'trio-acqua': { pelle: '#f7cda8', capelli: '#3f7fc4', taglio: 'corto', maglia: '#ffffff', sotto: '#26262e', camice: '#2b2f38' },
  aloe: { pelle: '#8d5a3c', capelli: '#2f8f86', taglio: 'ricci', maglia: '#fff2da', sotto: '#4f8a7c', camice: '#f2e4c8' }, artemisio: { pelle: '#f3c39b', capelli: '#6b4a32', taglio: 'corto', maglia: '#5f9a4a', sotto: '#c2543a' },
  camelia: { pelle: '#fbdcc4', capelli: '#f2d65a', taglio: 'corto', maglia: '#f2c230', sotto: '#24242c' }, rafan: { pelle: '#c98a5c', capelli: '#7a4a2e', taglio: 'corto', maglia: '#d8a45a', sotto: '#6b4632', cappello: '#8a5a3c' },
  anemone: { pelle: '#d79c70', capelli: '#c23f5a', taglio: 'lungo', maglia: '#5fb0dc', sotto: '#3f86b8' }, silvestro: { pelle: '#f3c39b', capelli: '#a9c6d8', taglio: 'corto', maglia: '#5a8fb8', sotto: '#5b4636', camice: '#8a6a4e' },
  iris: { pelle: '#9a6242', capelli: '#5b3f8f', taglio: 'lungo', maglia: '#f7d9e4', sotto: '#fff2f6', gonna: true }, antemia: { pelle: '#f9dcc4', capelli: '#5b4a86', taglio: 'corto', maglia: '#6a4f94', sotto: '#4b3a6a', occhiali: true }, mirton: { pelle: '#f3c39b', capelli: '#2b2b33', taglio: 'corto', maglia: '#b8323a', sotto: '#24242c', camice: '#3a3a46' },
  catlina: { pelle: '#fbe0cc', capelli: '#f0d890', taglio: 'lungo', maglia: '#fff4f8', sotto: '#f2c6d4', gonna: true }, marzio: { pelle: '#c98a5c', capelli: '#8a5a3c', taglio: 'corto', maglia: '#c98a5c', sotto: '#e8e2d4' },
  ghecis: { pelle: '#f3d3b8', capelli: '#9cc28a', taglio: 'lungo', maglia: '#4b3a6a', sotto: '#2b2440', camice: '#6a5434' }, camilla: { pelle: '#fbe0cc', capelli: '#f2d98a', taglio: 'lungo', maglia: '#2b2b33', sotto: '#24242c' }, nardo: { pelle: '#d79c70', capelli: '#d8582c', taglio: 'ricci', maglia: '#f2ead9', sotto: '#c2543a', camice: '#d8a03c' },
}
/** Chi non ha un nome prende sempre lo stesso aspetto, a parità di squadra. */
export const aspettoDi = (sfida: string | null, seme: number): Aspetto => (sfida ? L[sfida] ?? L[sfida.split('-')[0]] : null) ?? GENTE[Math.abs(Math.round(seme)) % GENTE.length]
