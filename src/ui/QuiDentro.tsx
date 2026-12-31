// Sulla mappa, quando chi gioca è dentro un edificio e la scena non è aperta: una targhetta per entrare, o per dire che posto è.
import { tr } from '../i18n'
import { useState } from 'react'
import { luogo } from '../data/luoghi'
import { NOMI_POSTO } from '../lib/edifici'
import { useStato, useVista } from '../lib/stato'
import { useDiretta } from '../lib/diretta'
import { suona } from '../lib/suoni'
import { Quale } from './Interno'
import { entraQui, useRegia } from './regista'

export function QuiDentro() {
  const q = useRegia(r => r.posto), zona = useRegia(r => !!r.zona), vivo = useVista(v => !!v.vivo || !!v.cinema || v.planetario), lotta = useDiretta(d => !!d.lotta), m = useStato(s => s.m), [chiedi, setChiedi] = useState(false); if (!q || vivo || lotta || zona || luogo(q.loc).m > m) return null
  return <div className="qui-dentro"><div><b>{q.tipo ? NOMI_POSTO[q.tipo] : q.dubbio ? tr('What place is this?') : tr('A new place')}</b>{(q.tipo || !q.dubbio) && <button className="primario" onClick={entraQui}>{tr('Enter')}</button>}{!q.tipo && <button onClick={() => { suona.tic(); setChiedi(!chiedi) }} aria-expanded={chiedi}>{tr('I’ll tell you')}</button>}</div>{chiedi && !q.tipo && <Quale mappa={q.mappa} loc={q.loc} dubbio={q.dubbio} fatto={() => setChiedi(false)} />}</div>
}
