import { useEffect, useRef, useState, type RefObject } from 'react'
import blink from './blink.webp'
import './wink.css'

const reduced = '(prefers-reduced-motion: reduce)'

export function useWink(mascot: RefObject<SVGSVGElement | null>, busy: boolean) {
  const [active, setActive] = useState(false)
  const last = useRef(-Infinity)
  const finishWink = () => setActive(false)

  function wink() {
    // A hover timer may have started before another gesture or the chat opened.
    const svg = mascot.current
    if (!svg || document.hidden || matchMedia(reduced).matches) return
    if (svg.matches('[data-help], [data-flipping], [data-dizzy], [data-pointing], [data-arriving], [data-sleeping="true"]')) return
    if (performance.now() - last.current < 8000) return
    last.current = performance.now()
    setActive(true)
  }

  useEffect(() => {
    if (!active) return
    if (busy) return finishWink()
    const preference = matchMedia(reduced)
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') finishWink()
    }
    preference.addEventListener('change', finishWink)
    document.addEventListener('keydown', escape)
    return () => {
      preference.removeEventListener('change', finishWink)
      document.removeEventListener('keydown', escape)
    }
  }, [active, busy])

  return { wink, winking: active && !busy, finishWink }
}

export function Wink() {
  // The same lid texture as a natural blink, cropped to one eye above the smile.
  return (
    <g pointerEvents="none">
      <clipPath id="pingo-wink-lids">
        <path className="wink-top" d="M338 210 H490 V390 Q414 310 338 390 Z" />
        <path className="wink-bottom" d="M338 524 Q414 594 490 524 V670 H338 Z" />
      </clipPath>
      <svg x="338" y="385" width="152" height="145" viewBox="338 385 152 145" overflow="hidden">
        <image href={blink} x="336" y="363" width="328" height="195" clipPath="url(#pingo-wink-lids)" />
      </svg>
      <g transform="translate(12 96)" fill="#ffcd37" stroke="#fff8d4" strokeWidth="9" strokeLinejoin="round">
        <path className="wink-star" d="M145 231 Q157 313 221 323 Q157 333 145 415 Q133 333 69 323 Q133 313 145 231Z" />
        <path className="wink-star wink-small" fill="#fff8d4" d="M53 193 Q59 233 90 239 Q59 245 53 285 Q47 245 16 239 Q47 233 53 193Z" />
      </g>
    </g>
  )
}
