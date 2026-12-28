import { useEffect, useRef, useState, type RefObject } from 'react'
import type { useIdleMotion } from './idleMotion'
import './loadingHop.css'

const preview = import.meta.env.DEV && new URLSearchParams(location.search).get('pulinho') === '1'
const waitMs = 700
const cooldown = 10_000

export function useLoadingHop(
  mascot: RefObject<SVGSVGElement | null>,
  available: boolean,
  idle: ReturnType<typeof useIdleMotion>,
  pose: RefObject<SVGImageElement | null>,
  breathing: boolean,
) {
  const [hopping, setHopping] = useState(false)
  const [loaded, setLoaded] = useState<SVGImageElement | null>(null)
  const last = useRef(-Infinity)

  // The first SVG image may already be cached before React attaches a load listener.
  useEffect(() => {
    const image = pose.current!
    let cancelled = false
    function ready() {
      if (!cancelled) setLoaded(image)
    }
    if ('decode' in image && typeof image.decode === 'function') {
      image.decode().then(ready).catch(() => { /* Leave the gesture off if decoding fails. */ })
    } else {
      image.addEventListener('load', ready, { once: true })
    }
    return () => {
      cancelled = true
      image.removeEventListener('load', ready)
    }
  }, [pose, breathing])

  useEffect(() => {
    const svg = mascot.current!
    const motion = matchMedia('(prefers-reduced-motion: no-preference)')
    if (!available || loaded !== pose.current) return

    function hop() {
      if (document.hidden || !motion.matches || svg.dataset.pointing ||
        svg.closest('[data-greeting="true"]') || document.querySelector('dialog[open], .menu-toggle.is-open')) return
      last.current = performance.now()
      // Spread the arms during takeoff, then ease back into the breathing pose.
      idle.current?.settle(() => idle.current?.resume())
      setHopping(true)
    }

    // Replay just the gesture for local review without changing any request timing.
    if (preview) {
      if (last.current !== -Infinity) return
      const timer = window.setTimeout(hop, 1100)
      return () => clearTimeout(timer)
    }

    // A lazy image may have no intrinsic size yet. Observe its reserved space.
    if (!('IntersectionObserver' in window)) return
    const targets = new Map<Element, HTMLImageElement>()
    for (const frame of document.querySelectorAll('.hero-browser, .project-window')) {
      const image = frame.querySelector('img')
      if (image && !image.complete) targets.set(frame, image)
    }
    if (!targets.size) return

    const timers = new Map<Element, number>()
    function cancel(frame: Element) {
      clearTimeout(timers.get(frame))
      timers.delete(frame)
    }
    const observer = new IntersectionObserver(entries => {
      for (const { target, intersectionRatio } of entries) {
        cancel(target)
        const image = targets.get(target)!
        if (intersectionRatio < .15 || image.complete) continue
        timers.set(target, window.setTimeout(() => {
          timers.delete(target)
          if (!image.complete && performance.now() - last.current >= cooldown) hop()
        }, waitMs))
      }
    }, { threshold: .15, rootMargin: '-72px 0px 0px' })
    targets.forEach((_, frame) => observer.observe(frame))
    return () => {
      observer.disconnect()
      timers.forEach(timer => clearTimeout(timer))
    }
  }, [available, idle, mascot, loaded, pose, breathing])

  useEffect(() => {
    if (!hopping) return
    const motion = matchMedia('(prefers-reduced-motion: no-preference)')
    function stop() { setHopping(false) }
    if (!available || !motion.matches || document.hidden) return stop()
    motion.addEventListener('change', stop)
    document.addEventListener('visibilitychange', stop)
    return () => {
      motion.removeEventListener('change', stop)
      document.removeEventListener('visibilitychange', stop)
    }
  }, [available, hopping])

  return { hopping: hopping && available, finishHop: () => setHopping(false) }
}
