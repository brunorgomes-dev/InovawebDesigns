import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type MouseEvent } from 'react'
import sheet from './flip.webp'

const motion = '(prefers-reduced-motion: no-preference)'
const holdMs = 600
const cooldown = 4000

export function usePingoPress(flip: () => void, toggle: (pointer: boolean) => void, wink: () => void) {
  const press = useRef<{ id: number; x: number; y: number; timer: number } | null>(null)
  const hover = useRef<number | undefined>(undefined)
  const suppress = useRef(false)
  const last = useRef(-Infinity)
  const pending = useRef<HTMLImageElement | null>(null)

  function release() {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
  }

  function leave() {
    clearTimeout(hover.current)
  }

  function cancel() {
    leave()
    release()
    pending.current = null
  }

  useEffect(() => {
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') cancel()
    }
    window.addEventListener('blur', cancel)
    document.addEventListener('visibilitychange', cancel)
    document.addEventListener('keydown', escape)
    return () => {
      cancel()
      window.removeEventListener('blur', cancel)
      document.removeEventListener('visibilitychange', cancel)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  async function start() {
    if (performance.now() - last.current < cooldown || !matchMedia(motion).matches) return
    const image = new Image()
    pending.current = image
    image.src = sheet
    try {
      await image.decode()
      if (pending.current !== image || document.hidden || !matchMedia(motion).matches) return
      last.current = performance.now()
      flip()
    } catch {
      // Leave the original character and help button available if the sheet is unavailable.
    } finally {
      if (pending.current === image) pending.current = null
    }
  }

  return {
    onPointerEnter(event: PointerEvent) {
      // Give the wave time to finish. Hovering again requires leaving first.
      if (event.pointerType === 'mouse' && !event.buttons) {
        leave()
        hover.current = window.setTimeout(wink, 2200)
      }
    },
    onPointerLeave: leave,
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (!event.isPrimary || event.button !== 0) return
      cancel()
      suppress.current = false
      if (!matchMedia(motion).matches) return
      event.currentTarget.setPointerCapture(event.pointerId)
      const timer = window.setTimeout(() => {
        suppress.current = true
        void start()
      }, holdMs)
      press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, timer }
    },
    onPointerMove(event: PointerEvent) {
      const down = press.current
      if (down?.id !== event.pointerId) return
      const dx = Math.abs(event.clientX - down.x)
      const dy = Math.abs(event.clientY - down.y)
      if (Math.hypot(dx, dy) <= 12) return
      clearTimeout(down.timer)
      const held = suppress.current
      suppress.current = true
      if (held || event.pointerType !== 'touch' || dy > dx / 2) return release()
      wink()
      release()
    },
    onPointerUp: release,
    onPointerCancel: cancel,
    onLostPointerCapture: release,
    onContextMenu(event: MouseEvent) {
      if (press.current) event.preventDefault()
    },
    onKeyDown(event: KeyboardEvent) {
      if (!event.shiftKey || (event.key !== 'Enter' && event.key !== ' ')) return
      leave()
      event.preventDefault()
      if (event.repeat) return
      if (event.key === ' ') wink()
      else void start()
    },
    onClick(event: MouseEvent) {
      if (event.detail && suppress.current) return
      cancel()
      toggle(event.detail > 0)
    },
  }
}
