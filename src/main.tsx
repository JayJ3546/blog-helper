import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nanum-myeongjo/400.css'
import '@fontsource/nanum-myeongjo/800.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
