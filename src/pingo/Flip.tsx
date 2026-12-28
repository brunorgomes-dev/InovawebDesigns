import { useLayoutEffect, useRef } from 'react'
import { Accessories, Headpiece } from './Costume'
import type { Costume } from './calendar'
import sheet from './flip.webp'

const motion = '(prefers-reduced-motion: no-preference)'

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => .5 - .5 * Math.cos(Math.PI * clamp(v))

export function Flip({ costume, setFlipping }: { costume: Costume; setFlipping: (active: boolean) => void }) {
  const actor = useRef<SVGGElement>(null)
  const sprite = useRef<SVGImageElement>(null)
  const shadow = useRef<SVGEllipseElement>(null)

  useLayoutEffect(() => {
    const body = actor.current!
    const [rearHat, hat] = body.querySelectorAll<SVGGElement>('.pingo-hat')
    const eyes = body.querySelector<SVGGElement>('.pingo-glasses')!
    const decoration = body.querySelector<SVGGElement>('.pingo-decoration')!
    const enabled = matchMedia(motion)
    const finish = () => setFlipping(false)
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') finish() }
    let elapsed = 0
    let last = performance.now()
    let request: number

    function draw(now: number) {
      elapsed += Math.min(36, Math.max(0, now - last))
      last = now
      const n = elapsed / 20
      if (n >= 71 || !enabled.matches) return finish()
      const frame = Math.round(n)
      // The atlas has eight columns with an eight-pixel transparent gutter on every side.
      sprite.current!.setAttribute('x', String(-256 * (frame % 8)))
      sprite.current!.setAttribute('y', String(-256 * Math.floor(frame / 8)))
      const t = clamp((n - 13) / 42)
      const arc = 4 * t * (1 - t)
      const scale = 1 - .21 * ease(n / 8) + .27 * ease((n - 8) / 5) - .14 * arc
        - .28 * ease((n - 55) / 4) + .26 * ease((n - 59) / 6) - .04 * ease((n - 65) / 6)
      body.setAttribute('transform', `translate(${500 - 145 * arc} ${930 - 1080 * arc}) scale(${1 / Math.sqrt(scale)} ${scale}) translate(-500 -930)`)
      shadow.current!.setAttribute('rx', String(235 - 120 * arc))
      shadow.current!.setAttribute('opacity', String(.19 * (1 - .75 * arc) * ease(n / 5) * ease((71 - n) / 6)))

      // Match the forward rotation in Estudio/cambalhota.cjs. Hide pieces on the far side.
      const angle = 2 * Math.PI * ease((frame - 13) / 42)
      const c = Math.cos(angle), s = Math.sin(angle)
      function project(piece: SVGGElement, y: number, z: number, visibility: number) {
        piece.setAttribute('transform', `translate(0 ${500 + (y - 500) * c + z * s}) scale(1 ${c}) translate(0 ${-y})`)
        piece.setAttribute('opacity', String(clamp(visibility)))
      }
      const front = s >= 0 ? 1 : clamp((c - .42) * 3)
      project(hat, 216, 80 * Math.max(c, 0), front)
      project(rearHat, 216, 80 * Math.max(c, 0), 1 - front)
      project(eyes, 458, 235, (42 * s + 235 * c) / 85)
      project(decoration, 675, 196, (-175 * s + 196 * c) / 90)
      request = requestAnimationFrame(draw)
    }
    draw(last)
    document.addEventListener('keydown', escape)
    function pause() {
      cancelAnimationFrame(request)
      if (!document.hidden) {
        last = performance.now()
        request = requestAnimationFrame(draw)
      }
    }
    document.addEventListener('visibilitychange', pause)
    enabled.addEventListener('change', finish)
    return () => {
      cancelAnimationFrame(request)
      document.removeEventListener('keydown', escape)
      document.removeEventListener('visibilitychange', pause)
      enabled.removeEventListener('change', finish)
    }
  }, [setFlipping])

  return (
    <g pointerEvents="none">
      <ellipse ref={shadow} cx="500" cy="935" ry="32" fill="#07152e" />
      <g ref={actor}>
        <Headpiece theme={costume.theme} />
        <svg viewBox="8 8 240 240" width="1000" height="1000" overflow="hidden">
          <image ref={sprite} href={sheet} width="2048" height="2304" />
        </svg>
        <Accessories {...costume} />
      </g>
    </g>
  )
}
