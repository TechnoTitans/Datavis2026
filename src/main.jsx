import { useTheme } from './hooks/useTheme.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { Toaster } from 'sonner'
import { initializeTheme } from './utils/frontend/theme'

initializeTheme()

export function Root() {
  const theme = useTheme()

  return (
    <>
      <App />
      <Toaster richColors theme={theme} position="top-right" />
    </>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
