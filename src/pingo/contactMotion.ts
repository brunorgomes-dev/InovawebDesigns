import { useEffect, useRef } from 'react'
import type { useIdleMotion } from './idleMotion'
import { loadSheet } from './loadSheet'
import pointSheet from './point.webp'

// Frames 0–23 turn the face and extend the arm. Each subsequent pose raises it by 0.03 rad.
function poseForTarget(mascot: DOMRect, target: DOMRect) {
  const dx = mascot.left + mascot.width * 0.30 - (target.left + target.width / 2)
  const dy = mascot.top + mascot.height * 0.54 - (target.top + target.height / 2)
  return 23 + Math.min(40, Math.max(0, Math.atan2(dy, dx) / 0.03))
}

function ease(t: number) {
  return t * t * (3 - 2 * t)
}

function highlightContact(link: HTMLAnchorElement) {
  const frames = link.classList.contains('button')
    ? [
        { boxShadow: '0 0 0 0 rgb(255 207 54 / 0)' },
        { boxShadow: '0 0 0 4px rgb(255 207 54 / 55%)', offset: 0.32 },
        { boxShadow: '0 0 0 10px rgb(255 207 54 / 0)' },
      ]
    : [{ color: 'var(--accent)', offset: 0.3 }, { color: 'var(--accent)', offset: 0.65 }]
  return link.animate(frames, { duration: 900, easing: 'ease-out' })
}

export function useContactMotion(
  mascot: React.RefObject<SVGSVGElement | null>,
  ready: boolean,
  idle: ReturnType<typeof useIdleMotion>,
) {
  const shown = useRef(false)

  useEffect(() => {
    if (!ready || shown.current || !('IntersectionObserver' in window)) return
    const svg = mascot.current!
    const sheet = svg.querySelector<SVGImageElement>('.pingo-point')!
    const costume = svg.querySelector<SVGGElement>('.pingo-posture .pingo-costume')!
    const quote = document.querySelector<HTMLAnchorElement>('#contato .button')
    if (!quote) return
    const links = [quote, ...Array.from(document.querySelectorAll<HTMLAnchorElement>('.footer-solutions a'))
      .filter(link => link.href === quote.href)]
    const header = document.querySelector('.site-header')
    const headerHeight = () => header?.getBoundingClientRect().bottom ?? 0
    const visible = (box: DOMRect) => box.top >= headerHeight() && box.bottom <= innerHeight - 80
    let timer: number
    let revision = 0
    let frame: number
    let highlight: Animation | undefined

    function reset() {
      delete svg.dataset.pointing
      costume.removeAttribute('style')
      highlight?.cancel()
    }

    function stopWatching() {
      revision++
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      clearTimeout(timer)
    }

    function point(target: HTMLAnchorElement) {
      stopWatching()
      shown.current = true
      svg.dataset.pointing = 'true'
      const start = performance.now()
      let pose = 0
      let returnAt = 1380
      let returnFrom = 0
      let angle = poseForTarget(svg.getBoundingClientRect(), target.getBoundingClientRect())

      function tick(now: number) {
        const elapsed = Math.max(0, now - start)
        if (elapsed >= returnAt + 420) {
          reset()
          idle.current?.resume()
          return
        }
        if (elapsed < returnAt) {
          const box = target.getBoundingClientRect()
          if (visible(box)) {
            const aim = poseForTarget(svg.getBoundingClientRect(), box)
            angle += (aim - angle) * 0.24
            returnFrom = angle * ease(Math.min(1, elapsed / 500))
            if (elapsed >= 450 && !highlight) highlight = highlightContact(target)
          } else {
            // Scrolling past the link brings the arm back from its current pose.
            returnAt = elapsed
            highlight?.cancel()
          }
        }
        const next = Math.round(returnFrom * (1 - ease(Math.max(0, elapsed - returnAt) / 420)))
        if (next !== pose) {
          pose = next
          sheet.setAttribute('x', String(-(pose % 8) * 1000))
          sheet.setAttribute('y', String(-Math.floor(pose / 8) * 1000))
          const turn = Math.min(1, pose / 23)
          costume.style.setProperty('--point-head', `translate(${20 * turn}px,${-22 * turn}px)`)
          costume.style.setProperty('--point-eyes', `translate(${-44 * turn}px,${-23 * turn}px)`)
        }
        frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }

    // Wait until scrolling settles so fast navigation doesn't spend the gesture offscreen.
    function schedule() {
      clearTimeout(timer)
      const current = ++revision
      timer = window.setTimeout(async () => {
        const target = links.find(link => visible(link.getBoundingClientRect()))
        if (!target || document.hidden || !svg.clientWidth) return
        if (!await loadSheet(sheet, pointSheet) || current !== revision || document.hidden) return
        idle.current?.settle(() => {
          if (current === revision && visible(target.getBoundingClientRect())) point(target)
          else idle.current?.resume()
        })
      }, 190)
    }

    const observer = new IntersectionObserver(() => {
      revision++
      window.removeEventListener('scroll', schedule)
      clearTimeout(timer)
      if (links.some(link => visible(link.getBoundingClientRect()))) {
        window.addEventListener('scroll', schedule, { passive: true })
        schedule()
      }
    }, { rootMargin: `-${headerHeight()}px 0px -80px`, threshold: 1 })
    links.forEach(link => observer.observe(link))
    return () => {
      stopWatching()
      cancelAnimationFrame(frame)
      if (svg.dataset.pointing) idle.current?.resume()
      reset()
    }
  }, [mascot, ready, idle])
}
