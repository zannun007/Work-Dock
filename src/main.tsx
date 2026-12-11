import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app'
import { ToastProvider } from '@/components/ui/toast'
import '@/styles/globals.css'

const container = document.getElementById('root')
if (!container) throw new Error('Root element not found')

createRoot(container).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
)

// The production build caches its own files, so the app opens offline.
// The desktop shell serves its own files and has no service worker, so it skips this.
const isDesktop = window.workdock?.desktop === true
if (import.meta.env.PROD && !isDesktop && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.warn('Offline caching is not available.', error)
    })
  })
}
