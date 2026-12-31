// What the challengers look like, using the notebook's puppets: our own colours and haircuts, just enough to recognise them.
import { FOLK, type Look } from '../world/people'

const L: Record<string, Look> = {
  n: { skin: '#f9dcc4', hair: '#7fb069', cut: 'long', shirt: '#ffffff', below: '#c9b48a', hat: '#33353f' },
  'trio-erba': { skin: '#f7cda8', hair: '#6fae52', cut: 'corto', shirt: '#ffffff', below: '#26262e', labCoat: '#2b2f38' }, 'trio-fuoco': { skin: '#f7cda8', hair: '#d8432c', cut: 'corto', shirt: '#ffffff', below: '#26262e', labCoat: '#2b2f38' }, 'trio-acqua': { skin: '#f7cda8', hair: '#3f7fc4', cut: 'corto', shirt: '#ffffff', below: '#26262e', labCoat: '#2b2f38' },
  aloe: { skin: '#8d5a3c', hair: '#2f8f86', cut: 'ricci', shirt: '#fff2da', below: '#4f8a7c', labCoat: '#f2e4c8' }, artemisio: { skin: '#f3c39b', hair: '#6b4a32', cut: 'corto', shirt: '#5f9a4a', below: '#c2543a' },
  camelia: { skin: '#fbdcc4', hair: '#f2d65a', cut: 'corto', shirt: '#f2c230', below: '#24242c' }, rafan: { skin: '#c98a5c', hair: '#7a4a2e', cut: 'corto', shirt: '#d8a45a', below: '#6b4632', hat: '#8a5a3c' },
  anemone: { skin: '#d79c70', hair: '#c23f5a', cut: 'long', shirt: '#5fb0dc', below: '#3f86b8' }, silvestro: { skin: '#f3c39b', hair: '#a9c6d8', cut: 'corto', shirt: '#5a8fb8', below: '#5b4636', labCoat: '#8a6a4e' },
  iris: { skin: '#9a6242', hair: '#5b3f8f', cut: 'long', shirt: '#f7d9e4', below: '#fff2f6', skirt: true }, antemia: { skin: '#f9dcc4', hair: '#5b4a86', cut: 'corto', shirt: '#6a4f94', below: '#4b3a6a', glasses: true }, mirton: { skin: '#f3c39b', hair: '#2b2b33', cut: 'corto', shirt: '#b8323a', below: '#24242c', labCoat: '#3a3a46' },
  catlina: { skin: '#fbe0cc', hair: '#f0d890', cut: 'long', shirt: '#fff4f8', below: '#f2c6d4', skirt: true }, marzio: { skin: '#c98a5c', hair: '#8a5a3c', cut: 'corto', shirt: '#c98a5c', below: '#e8e2d4' },
  ghecis: { skin: '#f3d3b8', hair: '#9cc28a', cut: 'long', shirt: '#4b3a6a', below: '#2b2440', labCoat: '#6a5434' }, camilla: { skin: '#fbe0cc', hair: '#f2d98a', cut: 'long', shirt: '#2b2b33', below: '#24242c' }, nardo: { skin: '#d79c70', hair: '#d8582c', cut: 'ricci', shirt: '#f2ead9', below: '#c2543a', labCoat: '#d8a03c' },
}
/** Someone without a name always gets the same looks for the same team. */
export const lookOf = (challenge: string | null, seed: number): Look => (challenge ? L[challenge] ?? L[challenge.split('-')[0]] : null) ?? FOLK[Math.abs(Math.round(seed)) % FOLK.length]
