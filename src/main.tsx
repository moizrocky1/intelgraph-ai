import { createRoot } from 'react-dom/client'
import { library } from './adapters/browser'
import { App } from './ui/App'
import './ui/style.css'
createRoot(document.getElementById('root')!).render(<App store={library()} />)
