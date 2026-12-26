import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import { workoutSaver } from './lib/workoutSaver.js'

/// <reference types="vite-plugin-pwa/client" />
import { registerSW } from 'virtual:pwa-register'

// A new version reloads the page, but never while the coach is typing, has a window open or a save is on its way.
const isBusy = () =>
  workoutSaver.isBusy() ||
  !!document.activeElement?.matches('input, textarea, select') ||
  [...document.querySelectorAll('.fixed.inset-0')].some((el) => !el.matches('.pf-ambient, .pointer-events-none'))
const reloadWhenFree = () => {
  if (isBusy()) window.setTimeout(reloadWhenFree, 3000)
  else window.location.reload()
}
registerSW({ onNeedReload: reloadWhenFree })

// After a release, a file of the old version may be gone: reload once to get the new one.
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('pf_preload_reload') || 0)
  if (!navigator.onLine || Date.now() - last < 60000) return // the error screen takes over
  sessionStorage.setItem('pf_preload_reload', String(Date.now()))
  window.location.reload()
})

// iOS ignores the viewport zoom lock in some cases; cancelling its pinch gesture closes the gap.
for (const type of ['gesturestart', 'gesturechange']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
