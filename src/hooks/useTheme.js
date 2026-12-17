import { useEffect, useState } from 'react'
import { getCurrentTheme, initializeTheme } from '../utils/frontend/theme.js'

export function useTheme() {
  const [theme, setTheme] = useState(getCurrentTheme)
  useEffect(() => {
    const syncTheme = () => setTheme(getCurrentTheme())
    const syncStoredTheme = event => {
      if (event.key === 'datavisTheme' || event.key === null) {
        setTheme(initializeTheme())
      }
    }
    window.addEventListener('themechange', syncTheme)
    window.addEventListener('storage', syncStoredTheme)
    return () => {
      window.removeEventListener('themechange', syncTheme)
      window.removeEventListener('storage', syncStoredTheme)
    }
  }, [])
  return theme
}
