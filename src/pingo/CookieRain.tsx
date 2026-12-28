import { useEffect, useRef, useState, type CSSProperties } from 'react'
import biscuit from './scenes/biscuit.webp'
import joy from './scenes/biscuit-joy.webp'
import cookie from './scenes/cookie.webp'
import './cookieRain.css'

// Horizontal position (%), delay (ms), diameter (px), lateral drift (px).
const drops = [
  [23, 0, 27, -9], [70, 135, 18, 10], [8, 245, 17, 8],
  [82, 365, 29, 13], [31, 495, 15, -10], [15, 635, 23, -9],
  [73, 750, 22, -5], [85, 925, 15, 9], [25, 1010, 28, 8],
  [8, 1160, 15, 13], [78, 1280, 26, 11], [17, 1390, 20, -10],
]
const cooldown = 6000

export function CookieRain({ open }: { open: boolean }) {
  const next = useRef(0)
  const stage = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'rain' | 'still'>('idle')

  useEffect(() => {
    if (!open) {
      setState('idle')
      return
    }
    if (state === 'idle') return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (state === 'loading') {
      let cancelled = false
      // Leave the static illustration visible while the animation decodes.
      const images = reduced.matches ? [cookie] : [cookie, joy]
      Promise.all(images.map(src => {
        const img = new Image()
        img.src = src
        return img.decode()
      })).then(() => {
        if (cancelled) return
        next.current = performance.now() + cooldown
        setState(reduced.matches || images.length === 1 ? 'still' : 'rain')
      }).catch(() => { if (!cancelled) setState('idle') })
      return () => { cancelled = true }
    }
    if (state === 'still') {
      const timer = window.setTimeout(() => setState('idle'), 2000)
      return () => clearTimeout(timer)
    }
    function pause() {
      stage.current?.toggleAttribute('data-paused', document.hidden)
    }
    function stop() { setState('idle') }
    pause()
    document.addEventListener('visibilitychange', pause)
    reduced.addEventListener('change', stop)
    return () => {
      document.removeEventListener('visibilitychange', pause)
      reduced.removeEventListener('change', stop)
    }
  }, [open, state])

  if (!open) return null
  const playing = state === 'rain' || state === 'still'
  return (
    <div className="cookie-stage" ref={stage} data-show={state}>
      {playing && (
        <div aria-hidden="true" className="cookie-shower">
          {drops.map(([x, delay, size, drift]) => (
            <span key={delay} style={{
              left: x + '%', animationDelay: delay + 'ms', '--diameter': size + 'px',
              '--drift': drift + 'px', '--spin': (drift > 0 ? 240 : -215) + 'deg',
            } as CSSProperties} />
          ))}
          <i /><i /><i /><i />
        </div>
      )}
      <button type="button" className="cookie-pingo" aria-label="Fazer chover biscoitos com o Pingo"
        onClick={() => {
          if (state === 'idle' && performance.now() >= next.current) setState('loading')
        }}>
        <img src={biscuit} alt="Pingo segurando um biscoito" width="112" height="112" draggable="false" />
        {state === 'rain' && <span className="cookie-joy" aria-hidden="true"
          onAnimationEnd={event => {
            if (event.animationName === 'cookie-rows') setState('idle')
          }} />}
      </button>
    </div>
  )
}
