import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/alegreya/index.css'
import './stile.css'
import './cielo.css'
import './vivo.css'
import './salvataggi.css'
import './diretta.css'
import { App } from './App'
createRoot(document.getElementById('app')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
