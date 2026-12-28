// In lotta il taccuino non suggerisce niente da solo: chi vuole una mano la chiede alla Professoressa.
import { suona } from '../lib/suoni'
import { Busto } from './Aralia'

export const ChiediAralia = ({ fai, testo = 'Chiedi ad Aralia' }: { fai: () => void; testo?: string }) => <button className="chiedi-ar" onClick={() => { suona.apri(); fai() }}><span className="tondo"><Busto u="felice" /></span>{testo}</button>
