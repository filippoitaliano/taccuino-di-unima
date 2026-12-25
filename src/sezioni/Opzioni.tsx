import { useState } from 'react'
import { useStato, useVista } from '../lib/stato'
import { scatta } from '../lib/salvataggi'
import { musica } from '../lib/suoni'
import { provaRete } from '../lib/immagini'
import { useAuto } from '../lib/auto'
import { STAGIONI, NOMI_METEO, NOMI_MOMENTO, type Meteo, type Momento } from '../lib/tempo'
import { Titolo } from '../ui/base'
import { ScegliEroe } from '../ui/Eroe'

export function Opzioni() {
  const s = useStato(), auto = useAuto(), vai = useVista(v => v.vai), [msg, setMsg] = useState(''), [img, setImg] = useState(''), [sic, setSic] = useState(false)
  const Int = ({ id, t, d, v, f }: { id: string; t: string; d: string; v: boolean; f: (x: boolean) => void }) => <label key={id} className="interruttore" htmlFor={id}><span><b>{t}</b>{d}</span><input id={id} type="checkbox" role="switch" checked={v} onChange={e => f(e.target.checked)} /></label>
  return <section className="sez"><Titolo>Opzioni</Titolo>
    {Int({ id: 'o-mus', t: 'Musica e suoni', d: 'Una colonna sonora originale che cambia con stagione, ora e tempo.', v: s.audio, f: x => { s.set({ audio: x }); musica(x) } })}
    {Int({ id: 'o-img', t: 'Sprite in diretta da PokeAPI', d: 'Il tuo browser li carica dalla rete. L’app non ne contiene copie.', v: s.immagini, f: async x => { setImg(''); if (!x) { s.set({ immagini: false }); return } setImg('Controllo la connessione…'); if (await provaRete()) { s.set({ immagini: true }); setImg('') } else setImg('Da qui l’archivio non si raggiunge. Succede dentro le anteprime protette: prova dall’app installata sul tuo sito.') } })}{img && <p role="status">{img}</p>}
    {Int({ id: 'o-lib', t: 'Togli tutte le nuvole', d: 'Mostra ogni luogo, leggenda e sfida, finale compreso.', v: s.libero, f: x => s.set({ libero: x }) })}
    {Int({ id: 'o-auto', t: 'Il taccuino si muove da solo', d: 'Mentre giochi sul 3DS apre le lotte, mostra quello che trovi e segue i tuoi passi. Spento, aggiorna i dati in silenzio e aspetta te.', v: auto.acceso, f: x => useAuto.setState({ acceso: x }) })}
    <div className={'automatismi' + (auto.acceso ? '' : ' fermi')} inert={!auto.acceso}>{Int({ id: 'o-auto-s', t: 'Entra nelle lotte e nell’erba', d: 'Appena sbuca un Pokémon si apre la scena, e anche le evoluzioni si guardano dal vivo.', v: auto.scene, f: x => useAuto.setState({ scene: x }) })}{Int({ id: 'o-auto-a', t: 'Mostra quello che succede', d: 'Oggetti trovati, catture, livelli, mosse nuove, medaglie.', v: auto.annunci, f: x => useAuto.setState({ annunci: x }) })}{Int({ id: 'o-auto-m', t: 'La mappa mi segue', d: 'Quando cambi zona si avvicina con calma e si ferma lì. Il nord resta in alto, come nel gioco.', v: auto.mappa, f: x => useAuto.setState({ mappa: x }) })}</div>
    <h2>Chi cammina sulla mappa</h2><p>Se segui la partita sul 3DS lo capisco da solo. Qui puoi cambiarlo.</p><ScegliEroe v={s.eroe} f={e => s.set({ eroe: e })} />
    {Int({ id: 'o-eff', t: 'Effetti da modellino', d: 'Sfocature, bagliori e colori da pellicola. Spegnili se il plastico va a scatti.', v: s.effetti, f: x => s.set({ effetti: x }) })}
    {Int({ id: 'o-cal', t: 'Meno movimento', d: 'Niente voli di camera, particelle e animazioni.', v: s.calmo, f: x => s.set({ calmo: x }) })}
    <div className="modulo"><label>Pagine<select id="o-tema" value={s.tema} onChange={e => s.set({ tema: e.target.value as 'auto' })}><option value="auto">Seguono il cielo</option><option value="chiaro">Sempre chiaro</option><option value="scuro">Sempre scuro</option></select></label>
      <label>Stagione<select id="o-st" value={s.stagione ?? ''} onChange={e => s.set({ stagione: e.target.value === '' ? null : +e.target.value })}><option value="">Quella vera</option>{STAGIONI.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label>
      <label>Ora<select id="o-mo" value={s.momento ?? ''} onChange={e => s.set({ momento: (e.target.value || null) as Momento | null })}><option value="">Quella vera</option>{Object.entries(NOMI_MOMENTO).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <label>Tempo<select id="o-me" value={s.meteo ?? ''} onChange={e => s.set({ meteo: (e.target.value || null) as Meteo | null })}><option value="">Cambia da solo</option>{Object.entries(NOMI_METEO).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div>
    <h2>La tua partita</h2><p>Salvare, caricare e portare tutto su un altro dispositivo si fa dalla pagina Salvataggi.</p>
    <div className="scelte"><button onClick={() => vai({ sez: 'salvataggi' })}>Apri i salvataggi</button></div>
    {sic ? <div className="conferma"><p>Si riparte dalla copertina, con un taccuino vuoto. Prima metto al sicuro la partita di adesso: la ritrovi nei salvataggi.</p><div className="scelte"><button className="pericolo" onClick={() => { if (!scatta('prima', 'Prima di ricominciare')) { setMsg('Il browser non mi lascia salvare la partita di adesso, quindi non cancello niente. Scarica prima un file dalla pagina Salvataggi.'); setSic(false); return } s.azzera(); vai({ sez: 'viaggio', luogo: null, pkmn: null, sfida: null }) }}>Ricomincia</button><button onClick={() => setSic(false)}>Resta qui</button></div></div> : <button className="testo" onClick={() => { setMsg(''); setSic(true) }}>Ricomincia da capo</button>}{msg && <p role="status">{msg}</p>}
    <h2>Di chi è cosa</h2><p>Taccuino di Unima è un progetto amatoriale e gratuito, per uso personale. Pokémon, i nomi delle creature, dei luoghi e dei personaggi appartengono a Nintendo, Creatures Inc. e GAME FREAK inc. Questo progetto non è affiliato né approvato da loro.</p>
    <p>Plastico, sigilli, timbri, musica e testi sono originali di questo progetto. Statistiche, mosse e incontri vengono dalle tabelle aperte di <a href="https://github.com/PokeAPI/pokeapi" target="_blank" rel="noreferrer">PokeAPI</a>. Gli sprite, se li accendi, sono serviti da <a href="https://github.com/PokeAPI/sprites" target="_blank" rel="noreferrer">PokeAPI/sprites</a> e restano dei rispettivi proprietari. Caratteri: Archivo e Alegreya, licenza SIL Open Font. Il 3D usa three.js, gli sprite animati gifuct-js, entrambi con licenza MIT.</p></section>
}
