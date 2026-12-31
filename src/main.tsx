import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/alegreya/index.css'
import './style.css'
import './sky.css'
import './stage.css'
import './buildings.css'
import './growth.css'
import './anime.css'
import './events.css'
import './juniper.css'
import './saves.css'
import './live.css'
import './bag.css'
import './cartridge.css'
import './encyclopedia.css'
import { chosenLang, loadLang, tr } from './i18n'
// After a release, whoever had the notebook open may ask for a piece that no longer exists: reload, at most once a minute.
addEventListener('vite:preloadError', e => { const k = 'taccuino-ricaricato'; if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(k)) < 60000) return; sessionStorage.setItem(k, String(Date.now())); e.preventDefault(); location.reload() })
const l = chosenLang(), page = document.documentElement; page.lang = l
if (l === 'it') { document.querySelector('.loadingPage')!.textContent = 'Apro il taccuino…'; document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href = './manifest.it.webmanifest' }
await loadLang(l); document.title = tr('Unova Notebook')
const { App } = await import('./App') // only now: its texts are looked up as the modules load
createRoot(document.getElementById('app')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
