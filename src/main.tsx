import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

const enablePingo = import.meta.env.PROD || (
  ['localhost', '127.0.0.1'].includes(location.hostname) &&
  new URLSearchParams(location.search).get('pingo') === '1'
)

const Pingo = React.lazy(() => import('./pingo/PingoPreview'))

function PingoSlot() {
  const [ready, setReady] = React.useState(import.meta.env.DEV)
  React.useEffect(() => {
    if (ready) return
    // Let the hero paint before requesting the animation sheets. A slow or
    // missing hero image should never block access to the guided menu.
    const hero = document.querySelector<HTMLImageElement>('.hero-browser-main img')
    const timer = window.setTimeout(() => setReady(true), 650)
    let frame = 0
    function start() {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setReady(true))
      })
    }
    if (!hero || hero.complete) start()
    else hero.addEventListener('load', start)
    return () => {
      hero?.removeEventListener('load', start)
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [ready])
  return ready ? <Pingo /> : null
}

// An expired chunk in a visitor's cache must not take the agency site down.
class PingoBoundary extends React.Component<React.PropsWithChildren> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    {enablePingo && (
      <PingoBoundary>
        <React.Suspense fallback={null}><PingoSlot /></React.Suspense>
      </PingoBoundary>
    )}
  </React.StrictMode>,
)
