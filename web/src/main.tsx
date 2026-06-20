import { createRoot } from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
import './index.css'
import App from './App.tsx'

// StrictMode removed — prevents Leaflet double-mount in dev
createRoot(document.getElementById('root')!).render(<App />)
