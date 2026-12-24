import { useState } from 'react'
import { esporta, importa, useStato, useVista } from '../lib/stato'
import { musica } from '../lib/suoni'
import { provaRete } from '../lib/immagini'
import { STAGIONI, NOMI_METEO, NOMI_MOMENTO, type Meteo, type Momento } from '../lib/tempo'
import { Titolo } from '../ui/base'

export function Opzioni() {
  const s = useStato(), vai = useVista(v => v.vai), [msg, setMsg] = useState(''), [cod, setCod] = useState(''), [img, setImg] = useState(''), [sic, setSic] = useState(false)
  const Int = ({ id, t, d, v, f }: { id: string; t: string; d: string; v: boolean; f: (x: boolean) => void }) => <label key={id} className="interruttore" htmlFor={id}><span><b>{t}</b>{d}</span><input id={id} type="checkbox" role="switch" checked={v} onChange={e => f(e.target.checked)} /></label>
  return <section className="sez"><Titolo>Opzioni</Titolo>
    {Int({ id: 'o-mus', t: 'Musica e suoni', d: 'Una colonna sonora originale che cambia con stagione, ora e tempo.', v: s.audio, f: x => { s.set({ audio: x }); musica(x) } })}
    {Int({ id: 'o-img', t: 'Sprite in diretta da PokeAPI', d: 'Il tuo browser li carica dalla rete. L’app non ne contiene copie.', v: s.immagini, f: async x => { setImg(''); if (!x) { s.set({ immagini: false }); return } setImg('Controllo la connessione…'); if (await provaRete()) { s.set({ immagini: true }); setImg('') } else setImg('Da qui l’archivio non si raggiunge. Succede dentro le anteprime protette: prova dall’app installata sul tuo sito.') } })}{img && <p role="status">{img}</p>}
    {Int({ id: 'o-lib', t: 'Togli tutte le nuvole', d: 'Mostra ogni luogo, leggenda e sfida, finale compreso.', v: s.libero, f: x => s.set({ libero: x }) })}
    {Int({ id: 'o-eff', t: 'Effetti da modellino', d: 'Sfocature, bagliori e colori da pellicola. Spegnili se il plastico va a scatti.', v: s.effetti, f: x => s.set({ effetti: x }) })}
    {Int({ id: 'o-cal', t: 'Meno movimento', d: 'Niente voli di camera, particelle e animazioni.', v: s.calmo, f: x => s.set({ calmo: x }) })}
    <div className="modulo"><label>Pagine<select id="o-tema" value={s.tema} onChange={e => s.set({ tema: e.target.value as 'auto' })}><option value="auto">Seguono il cielo</option><option value="chiaro">Sempre chiaro</option><option value="scuro">Sempre scuro</option></select></label>
      <label>Stagione<select id="o-st" value={s.stagione ?? ''} onChange={e => s.set({ stagione: e.target.value === '' ? null : +e.target.value })}><option value="">Quella vera</option>{STAGIONI.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label>
      <label>Ora<select id="o-mo" value={s.momento ?? ''} onChange={e => s.set({ momento: (e.target.value || null) as Momento | null })}><option value="">Quella vera</option>{Object.entries(NOMI_MOMENTO).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <label>Tempo<select id="o-me" value={s.meteo ?? ''} onChange={e => s.set({ meteo: (e.target.value || null) as Meteo | null })}><option value="">Cambia da solo</option>{Object.entries(NOMI_METEO).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div>
    <h2>Il tuo salvataggio</h2><p>Vive solo in questo browser. Per portarlo altrove, copia il codice e incollalo sull’altro dispositivo. Le immagini tue non sono incluse.</p>
    <div className="scelte"><button onClick={async () => { const c = esporta(); try { await navigator.clipboard.writeText(c); setMsg('Codice copiato.') } catch { setCod(c); setMsg('Non posso copiarlo da solo: selezionalo qui sotto.') } }}>Copia il codice</button></div>
    <textarea id="o-cod" rows={3} placeholder="Incolla qui un codice" value={cod} onChange={e => setCod(e.target.value)} /><div className="scelte"><button disabled={!cod.trim()} onClick={() => { try { importa(cod); setCod(''); setMsg('Salvataggio caricato.') } catch { setMsg('Questo codice non è valido. Copialo di nuovo per intero.') } }}>Carica il codice</button></div>{msg && <p role="status">{msg}</p>}
    {sic ? <div className="conferma"><p>Cancello fermata, squadra, Pokédex e fogli. Non si può annullare.</p><div className="scelte"><button className="pericolo" onClick={() => { s.azzera(); vai({ sez: 'viaggio', luogo: null, pkmn: null, sfida: null }) }}>Cancella tutto</button><button onClick={() => setSic(false)}>Tieni tutto</button></div></div> : <button className="testo" onClick={() => setSic(true)}>Ricomincia da capo</button>}
    <h2>Di chi è cosa</h2><p>Taccuino di Unima è un progetto amatoriale e gratuito, per uso personale. Pokémon, i nomi delle creature, dei luoghi e dei personaggi appartengono a Nintendo, Creatures Inc. e GAME FREAK inc. Questo progetto non è affiliato né approvato da loro.</p>
    <p>Plastico, sigilli, timbri, musica e testi sono originali di questo progetto. Statistiche, mosse e incontri vengono dalle tabelle aperte di <a href="https://github.com/PokeAPI/pokeapi" target="_blank" rel="noreferrer">PokeAPI</a>. Gli sprite, se li accendi, sono serviti da <a href="https://github.com/PokeAPI/sprites" target="_blank" rel="noreferrer">PokeAPI/sprites</a> e restano dei rispettivi proprietari. Caratteri: Archivo e Alegreya, licenza SIL Open Font. Il 3D usa three.js, gli sprite animati gifuct-js, entrambi con licenza MIT.</p></section>
}
