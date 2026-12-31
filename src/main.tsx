import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/alegreya/index.css'
import './stile.css'
import './cielo.css'
import './vivo.css'
import './edifici.css'
import './crescita.css'
import './anime.css'
import './eventi.css'
import './aralia.css'
import './salvataggi.css'
import './diretta.css'
import './borsa.css'
import './cartuccia.css'
import './enciclopedia.css'
import { chosenLang, loadLang, tr } from './i18n'
// Dopo un rilascio, chi aveva il taccuino aperto può chiedere un pezzo che non c'è più: si ricarica, al massimo una volta al minuto.
addEventListener('vite:preloadError', e => { const k = 'taccuino-ricaricato'; if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(k)) < 60000) return; sessionStorage.setItem(k, String(Date.now())); e.preventDefault(); location.reload() })
const l = chosenLang(), page = document.documentElement; page.lang = l
if (l === 'it') { document.querySelector('.apertura')!.textContent = 'Apro il taccuino…'; document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href = './manifest.it.webmanifest' }
await loadLang(l); document.title = tr('Unova Notebook')
const { App } = await import('./App') // only now: its texts are looked up as the modules load
createRoot(document.getElementById('app')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
