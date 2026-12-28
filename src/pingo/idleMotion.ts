import { useLayoutEffect, useRef } from 'react'

type IdleMotion = {
  resume(): void
  settle(then: () => void): void
}

// The first 20 poses lower the arms. The next two sets of 40 shift weight
// to either foot, with the face and shoulders moving together.
const relaxed = 19
const posesPerSide = 40

function ease(t: number) {
  return t * t * (3 - 2 * t)
}

export function useIdleMotion(mascot: React.RefObject<SVGSVGElement | null>, ready: boolean) {
  const idle = useRef<IdleMotion | null>(null)

  useLayoutEffect(() => {
    if (!ready) return
    const svg = mascot.current!
    const posture = svg.querySelector<SVGGElement>('.pingo-posture')!
    const sheet = svg.querySelector<SVGImageElement>('.pingo-breath')!
    const face = svg.querySelector<SVGGElement>('.pingo-face')!
    const hat = posture.querySelector<SVGGElement>('.pingo-hat')!
    const glasses = posture.querySelector<SVGGElement>('.pingo-glasses')!
    const body = posture.querySelector<SVGGElement>('.pingo-decoration')!
    let frame = 0
    let pose = 0
    let position = 0
    let side = -1
    let last = 0
    let elapsed = 0
    let breathTime = 0
    let paintedBreath = 0
    let duration = 0
    let from = 0
    let to = 0
    let after: (() => void) | undefined

    function draw(distance: number) {
      const next = Math.round(distance)
      if (next === pose) return
      pose = next
      const shift = Math.max(0, pose - relaxed)
      const index = shift && side > 0 ? pose + posesPerSide : pose
      sheet.setAttribute('x', String(-(index % 10) * 1000))
      sheet.setAttribute('y', String(-Math.floor(index / 10) * 1000))

      // Match the eye sockets in the rendered model, including the tilt of the head.
      const lean = side * shift / posesPerSide
      const tilt = `translate(${36 * lean} ${-12 * lean ** 2}) rotate(${4.64 * lean} 500 458)`
      face.setAttribute('transform', tilt)
      glasses.setAttribute('transform', tilt)
      // The tip moves ~100 units to either side while the brim moves just 65.
      hat.setAttribute('transform', `translate(${65 * lean} ${6 * lean}) rotate(${9 * lean} 500 235)`)
      body.setAttribute('transform', `translate(${16 * lean} 0) rotate(${4.64 * lean} 500 650)`)
    }

    function move(target: number, ms: number, done?: () => void) {
      cancelAnimationFrame(frame)
      // A new gesture can interrupt a shift between two rendered poses.
      from = position
      to = target
      after = done
      elapsed = 0
      duration = ms
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    function tick(now: number) {
      const delta = Math.min(40, Math.max(0, now - last))
      elapsed += delta
      breathTime += delta
      last = now
      const t = Math.min(1, elapsed / duration)
      // Carry momentum through the center and slow down near each foot.
      const progress = after || from === 0 ? ease(t)
        : to === relaxed ? 1 - Math.cos(t * Math.PI / 2) : Math.sin(t * Math.PI / 2)
      position = from + (to - from) * progress
      draw(position)
      // Breathe independently of the weight shifts, anchored at the feet.
      const breath = Math.sin(breathTime * 2 * Math.PI / 4400) * Math.min(1, position / relaxed)
      // Skip subpixel changes smaller than a tenth of a pixel at the largest size.
      if (Math.abs(breath - paintedBreath) >= .03 || position === 0) {
        paintedBreath = breath
        posture.setAttribute('transform',
          `translate(500 930) scale(${1 + breath * 0.012} ${1 + breath * 0.021}) translate(-500 -930)`)
      }
      if (t < 1) {
        frame = requestAnimationFrame(tick)
      } else if (after) {
        after()
      } else if (pose === relaxed) {
        side *= -1
        const distance = Math.round(posesPerSide * (0.65 + Math.random() * 0.35))
        // Match the speed on both sides of center even when the stride changes.
        move(relaxed + distance, distance * 43)
      } else {
        move(relaxed, (pose - relaxed) * 43)
      }
    }

    function resume() {
      move(relaxed, 620)
    }

    idle.current = {
      resume,
      settle(then) {
        // Every other gesture starts with the same neutral pose.
        move(0, 105 + 185 * position / (relaxed + posesPerSide), then)
      },
    }
    resume()
    return () => {
      cancelAnimationFrame(frame)
      idle.current = null
      posture.removeAttribute('transform')
      draw(0)
    }
  }, [mascot, ready])

  return idle
}
