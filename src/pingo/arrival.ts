import arrival from './arrival.webp'

const entranceMotion = '(prefers-reduced-motion: no-preference)'
export const motionQuery = '(min-width: 641px) and (any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)'

export function shouldArrive() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('cookies') === '1') return false
  if (document.querySelector('.pingo-cookies[open]')) return false
  return matchMedia(entranceMotion).matches
}

function ease(t: number) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}

function createScene(canvas: HTMLCanvasElement, logo: HTMLImageElement, end: DOMRect) {
  // Prefer software rasterization for this tiny canvas. On a cold Chrome launch
  // the GPU path stalled while scaling the first few frames of the large sheet.
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const box = logo.getBoundingClientRect()
  // Center of the dot in the 421 × 181 PNG, allowing for object-fit: contain.
  const ratio = Math.min(box.width / 421, box.height / 181)
  const x0 = box.left + box.width / 2 - 137 * ratio
  const y0 = box.top + box.height / 2 - 23 * ratio
  const x1 = x0 + Math.min(155, innerWidth * 0.14)
  const y1 = box.bottom + (innerWidth <= 980 ? 43 : 54)
  const x2 = end.left + end.width / 2
  const y2 = end.top + end.height / 2
  const small = Math.min(end.width * 0.65, innerWidth <= 980 ? 72 : 91)
  const side = end.width * 2
  canvas.width = canvas.height = Math.ceil(side * 2)
  canvas.style.width = side + 'px'
  ctx.scale(canvas.width / side, canvas.width / side)
  ctx.translate(side / 2, side / 2)

  // Curl out beneath the logo before the arms appear.
  function release(ms: number) {
    const t = ease((ms - 160) / 500)
    const u = 1 - t
    return {
      x: x0 - 145 * u * t + (x1 - x0) * t ** 3,
      y: y0 - 40 * t * u * u + (y1 - y0) * t * t * (3 - 2 * t),
    }
  }

  return (sheet: HTMLImageElement, ms: number) => {
    const dot = release(ms)
    // The launch, impact and recovery frames are 26, 64 and 79.
    const jump = Math.min(1, Math.max(0, (ms - 920) / 760))
    const travel = jump + jump * (1 - jump) * (jump - 0.18)
    const arc = Math.min(245, Math.sqrt(Math.max(0, y2 - y1)) * 10)
    const x = dot.x + (x2 - x1) * travel
    const y = dot.y + (y2 - y1) * jump ** 2 - arc * jump * (1 - jump)
    const seed = 25 * ratio
    const size = seed + (21 - seed) * ease(ms / 380)
      + (small - 21) * ease((ms - 380) / 320) + (end.width - small) * ease(jump)
    canvas.style.transform = `translate3d(${x - side / 2}px,${y - side / 2}px,0)`
    ctx.clearRect(-side / 2, -side / 2, side, side)

    if (ms < 760) {
      const light = 1 - ease((ms - 440) / 320)
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 14 + size * 0.7)
      glow.addColorStop(0, 'rgba(208,248,255,0.98)')
      glow.addColorStop(0.35, 'rgba(85,191,255,0.45)')
      glow.addColorStop(1, 'rgba(57,149,255,0)')
      ctx.globalAlpha = light * ease(ms / 170)
      ctx.fillStyle = glow
      ctx.fillRect(-100, -100, 200, 200)
      for (let i = 1; i <= 3; i++) {
        const tail = release(ms - i * 36)
        ctx.fillStyle = '#c6efff'
        ctx.beginPath()
        ctx.arc(tail.x - x, tail.y - y, 3 - i * 0.66, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const pose = Math.min(79, Math.max(0, Math.round((ms - 400) / 20)))
    // The 8px gutters keep adjacent frames out of the small, downsampled poses.
    ctx.drawImage(sheet, pose % 10 * 256 + 8, Math.floor(pose / 10) * 256 + 8, 240, 240,
      -size / 2, -size / 2, size, size)

    if (ms < 480) {
      ctx.fillStyle = 'white'
      ctx.globalAlpha = 1 - ease((ms - 225) / 255)
      ctx.beginPath()
      ctx.arc(0, 0, size * 0.335, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
  }
}

export function startArrival(canvas: HTMLCanvasElement, mascot: SVGSVGElement, finish: (wave: boolean) => void) {
  const logo = document.querySelector<HTMLImageElement>('.site-header .brand img')
  const enabled = matchMedia(entranceMotion)
  if (document.hidden) {
    // A background tab gets its entrance when the visitor actually sees it.
    let cleanup: (() => void) | undefined
    function reveal() {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', reveal)
      cleanup = startArrival(canvas, mascot, finish)
    }
    document.addEventListener('visibilitychange', reveal)
    return () => {
      document.removeEventListener('visibilitychange', reveal)
      cleanup?.()
    }
  }
  const sheet = new Image()
  let frame = 0
  let stopped = false
  // Allow a cold mobile cache time to load the sheet on a slower connection.
  const timeout = window.setTimeout(cancel, 4200)

  function stop() {
    stopped = true
    clearTimeout(timeout)
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', cancel)
    document.removeEventListener('visibilitychange', cancel)
    enabled.removeEventListener('change', cancel)
  }

  function cancel() {
    if (stopped) return
    stop()
    finish(false)
  }

  async function play() {
    if (!logo || !enabled.matches || document.hidden) return cancel()
    sheet.src = arrival
    await Promise.all([sheet.decode(), logo.decode()])
    if (stopped) return
    clearTimeout(timeout)
    const draw = createScene(canvas, logo, mascot.getBoundingClientRect())
    // Start the clock on the first painted frame, after both images are ready.
    draw(sheet, 0)
    let last: number | undefined
    let elapsed = 0
    function tick(now: number) {
      const delta = now - (last ?? now)
      last = now
      elapsed += Math.min(40, delta)
      draw(sheet, elapsed)
      if (elapsed < 1980) {
        frame = requestAnimationFrame(tick)
        return
      }
      stop()
      finish(true)
    }
    frame = requestAnimationFrame(tick)
  }

  window.addEventListener('resize', cancel)
  document.addEventListener('visibilitychange', cancel)
  enabled.addEventListener('change', cancel)
  play().catch(cancel)
  return stop
}
