import { useEffect, useRef, useState } from 'react'
import './dizzy.css'

const duration = 3200
const cooldown = 15_000

export function useDizzy() {
  const [active, setActive] = useState(false)
  const burst = useRef({ last: -Infinity, count: 0 })
  const lastPlay = useRef(-Infinity)

  function tap(pointer: boolean) {
    const now = performance.now()
    if (!pointer) {
      burst.current.count = 0
      setActive(false)
      return 'toggle'
    }
    const sequence = burst.current
    if (now - sequence.last > 450) sequence.count = 0
    sequence.last = now
    sequence.count++
    if (sequence.count === 1) {
      setActive(false)
      return 'toggle'
    }
    if (sequence.count === 2) return 'repeat'
    // Once the visitor is tapping repeatedly, stop flickering the help panel.
    if (sequence.count !== 5 || now - lastPlay.current < cooldown) return 'ignore'
    lastPlay.current = now
    setActive(true)
    return 'play'
  }

  useEffect(() => {
    const reset = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('.pingo-launch')) return
      burst.current.count = 0
      setActive(false)
    }
    const escape = (event: KeyboardEvent) => {
      burst.current.count = 0
      if (event.key === 'Escape') setActive(false)
    }
    document.addEventListener('pointerdown', reset, true)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', reset, true)
      document.removeEventListener('keydown', escape, true)
    }
  }, [])

  useEffect(() => {
    if (!active) return
    let remaining = duration
    let started = performance.now()
    let timer: number
    function sync() {
      if (document.hidden) {
        clearTimeout(timer)
        remaining -= performance.now() - started
      } else {
        started = performance.now()
        timer = window.setTimeout(() => setActive(false), remaining)
      }
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [active])

  return { active, tap }
}

// Two passes around the actual silhouette keep the far side of the orbit behind the head.
export function Stars({ back = false }: { back?: boolean }) {
  return (
    <g className="pingo-stars" pointerEvents="none">
      {back && <defs>
        <linearGradient id="star-gold" x2=".25" y2="1">
          <stop stopColor="#fffac2" /><stop offset=".45" stopColor="#ffdf48"/><stop offset="1" stopColor="#ff9a10"/>
        </linearGradient>
        <g id="pingo-star">
          <path d="M-9-53Q0-72 9-53L23-25 55-20Q72-17 59-3L35 20 41 51Q43 68 27 60L0 45-27 60Q-43 68-41 51L-35 20-59-3Q-72-17-55-20L-23-25Z"
            fill="url(#star-gold)" stroke="#d68005" strokeWidth="5" strokeLinejoin="round" />
          <path d="M-42-10L-14-15 0-43" stroke="#fff9c4" strokeWidth="8" fill="none" strokeLinecap="round"/>
        </g>
        <path id="pingo-spark" d="M0-45 Q3-4 37 0 Q3 4 0 45 Q-3 4-37 0 Q-3-4 0-45" fill="#8eeaff" stroke="#238ad1" strokeWidth="4"/>
      </defs>}
      <g transform="translate(500 102) rotate(-8)">
        <path d={back ? 'M-375 0A375 108 0 0 1 375 0' : 'M-375 0A375 108 0 0 0 375 0'}
          fill="none" stroke="#ffdb56" strokeWidth="9" opacity=".66" />
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} className={back ? 'pingo-star-far' : 'pingo-star-near'}
            style={{ animationDelay: `-${i * 220}ms` }}>
            <use href={i % 2 ? '#pingo-spark' : '#pingo-star'} />
          </g>
        ))}
      </g>
    </g>
  )
}
