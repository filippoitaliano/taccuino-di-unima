import { luogo } from '../data/luoghi'
import { abitanti } from '../lib/dati'
import { biomaDi } from '../lib/bioma'
const ACQUA = (z: string) => /^surf|rod|bridge/.test(z), TERRA = (z: string) => !/surf|rod|bridge/.test(z)
/** Chi può sbucare qui: a terra o in acqua, secondo il luogo. */
export function chiSbuca(loc: string, m: number, stagione: number) {
  const mare = biomaDi(luogo(loc)) === 'mare', a = abitanti(loc, m, stagione, mare ? ACQUA : TERRA); return a.length ? a : abitanti(loc, m, stagione)
}
