import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import body from './pingo.webp'
import breath from './breath.webp'
import wave from './wave.webp'
import { loadSheet } from './loadSheet'
import sleep from './sleep.webp'
import blink from './blink.webp'
import iris from './iris.webp'
import { createSleepMotion, type SleepPhase } from './sleepMotion'
import { useContactMotion } from './contactMotion'
import { useIdleMotion } from './idleMotion'
import { useLoadingHop } from './useLoadingHop'
import { motionQuery, shouldArrive, startArrival } from './arrival'
import { PingoHelp } from './PingoHelp'
import { Accessories, useCostume } from './Costume'
import { Stars, useDizzy } from './Dizzy'
import { Flip } from './Flip'
import { Wink, useWink } from './Wink'
import './preview.css'

const idleDelay = 30_000
const wakeDistance = 6
const previewSleep = import.meta.env.DEV && new URLSearchParams(location.search).get('sono') === '1'

export default function PingoPreview() {
  const costume = useCostume()
  const dizzy = useDizzy()
  const mascot = useRef<SVGSVGElement>(null)
  const eyes = useRef<SVGGElement>(null)
  const sleepLayer = useRef<SVGGElement>(null)
  const sleepSheet = useRef<SVGImageElement>(null)
  const waveSheet = useRef<SVGImageElement>(null)
  const [waveReady, setWaveReady] = useState(false)
  const entrance = useRef<HTMLCanvasElement>(null)
  const [open, setOpen] = useState(false)
  const [flipping, setFlipping] = useState(false)
  const [arriving, setArriving] = useState(() => !previewSleep && shouldArrive())
  const [motionEnabled, setMotionEnabled] = useState(false)
  const [breathReady, setBreathReady] = useState(false)
  const breathing = motionEnabled && breathReady
  const pose = useRef<SVGImageElement>(null)
  const [waving, setWaving] = useState<false | 'hover' | 'arrival' | 'finish'>(false)
  const [phase, setPhase] = useState<SleepPhase>('awake')
  const sleeping = phase !== 'awake'
  const free = !sleeping && !waving && !arriving && !flipping
  const ready = breathing && free
  const { wink, winking, finishWink } = useWink(mascot, open || arriving || sleeping || dizzy.active || flipping)
  const idle = useIdleMotion(mascot, ready)
  const available = free && !open && !dizzy.active && !winking
  const { hopping, finishHop } = useLoadingHop(mascot, available, idle, pose, breathing)
  useContactMotion(mascot, breathing && available && !hopping, idle)

  // Keep the small, static pose visible until all idle frames are decoded.
  useEffect(() => {
    if (!motionEnabled || breathReady) return
    let active = true
    const image = new Image()
    image.fetchPriority = 'low'
    image.src = breath
    image.decode().then(() => {
      if (active) setBreathReady(true)
    }).catch(() => { /* The static pose and chat remain usable. */ })
    return () => { active = false }
  }, [motionEnabled, breathReady])

  useEffect(() => {
    if (waveReady || (!arriving && !waving)) return
    let active = true
    loadSheet(waveSheet.current!, wave).then(ok => {
      if (!active) return
      if (ok) setWaveReady(true)
      else setWaving(false)
    })
    return () => { active = false }
  }, [waving, arriving, waveReady])

  useLayoutEffect(() => {
    if (!arriving) return
    return startArrival(entrance.current!, mascot.current!, wave => {
      setArriving(false)
      if (wave) setWaving('arrival')
    })
  }, [arriving])

  useEffect(() => {
    const svg = mascot.current!
    const pupils = eyes.current!
    const motion = createSleepMotion(sleepSheet.current!, sleepLayer.current!, next => {
      setPhase(next)
      if (next === 'awake') {
        recordActivity()
        // Wait for the awake pose to commit before acknowledging a hovering visitor.
        if (waveAfterWake) wakeTimer = window.setTimeout(greet, 90)
        waveAfterWake = false
      }
    })
    const silhouette = svg.querySelector<SVGPathElement>('#pingo-silhouette')!
    let overPingo = false
    let waveAfterWake = false
    let wakeTimer: number
    const busy = '[data-pointing], [data-arriving], [data-help], [data-dizzy], [data-flipping], [data-winking], [data-hopping]'
    let pointer: { x: number; y: number } | undefined
    let touchScrollY: number | undefined
    let scrollDirection = 0
    let glanceTimer: number
    const enabled = matchMedia(motionQuery)
    const lids = svg.querySelectorAll<SVGPathElement>('#pingo-lids path')
    let blinkTimer: number
    let idleTimer: number | undefined
    let lastActivity = 0
    let delay = previewSleep ? 4000 : idleDelay
    let animations: Animation[] = []

    function scheduleBlink() {
      blinkTimer = window.setTimeout(() => {
        if (svg.dataset.winking) return scheduleBlink()
        const iterations = Math.random() < 0.15 ? 2 : 1
        // The lids overlap slightly at full closure to avoid a seam.
        animations = Array.from(lids, (lid, i) => {
          const closed = i === 0 ? 'translateY(120px)' : 'translateY(-90px)'
          return lid.animate([
            { transform: 'none', offset: 0, easing: 'ease-in' },
            { transform: closed, offset: 0.25 },
            { transform: closed, offset: 0.36, easing: 'ease-out' },
            { transform: 'none', offset: 0.76 },
            { transform: 'none', offset: 1 },
          ], { duration: 340, iterations })
        })
        scheduleBlink()
      }, 3000 + Math.random() * 4000)
    }

    function stopBlinking() {
      clearTimeout(blinkTimer)
      animations.forEach(animation => animation.cancel())
    }

    async function checkIdle() {
      if (svg.matches(busy) || !idle.current) lastActivity = performance.now()
      const remaining = delay - (performance.now() - lastActivity)
      if (remaining > 0) {
        idleTimer = window.setTimeout(checkIdle, remaining)
        return
      }
      const timer = idleTimer
      const loaded = await loadSheet(sleepSheet.current!, sleep)
      if (timer !== idleTimer || document.hidden || !enabled.matches) return
      // A visitor can move or open the menu while the sheet is in transit.
      if (!loaded || performance.now() - lastActivity < delay || !idle.current || svg.matches(busy)) {
        idleTimer = window.setTimeout(checkIdle, loaded ? 300 : idleDelay)
        return
      }
      idleTimer = undefined
      stopBlinking()
      idle.current?.settle(() => {
        if (idleTimer !== undefined) {
          idle.current?.resume()
          return
        }
        delay = idleDelay
        motion.yawn()
      })
    }

    function recordActivity(event?: Event) {
      if (!enabled.matches || document.hidden) return
      // Layout changes and browser scroll restoration are not wake-up gestures.
      if (event && (!event.isTrusted || (event.type === 'scroll' && motion.active))) return
      if (event instanceof WheelEvent && !event.deltaX && !event.deltaY) return
      if (event?.type === 'pointerdown' || event?.type === 'keydown') {
        waveAfterWake = false
        clearTimeout(wakeTimer)
        if (event.target instanceof Element && event.target.closest('.pingo-launch')) lowerArm()
      }
      if (event?.type === 'scroll' && event.target === document) followScroll()
      lastActivity = performance.now()
      // Wait for the last wake pose before restarting idle and blink timers.
      if (idleTimer !== undefined) return
      if (motion.active) {
        motion.wake()
        return
      }
      scheduleBlink()
      idleTimer = window.setTimeout(checkIdle, delay)
    }

    function stopMotion() {
      motion.stop()
      clearTimeout(idleTimer)
      idleTimer = undefined
      stopBlinking()
    }

    function syncMotion() {
      svg.toggleAttribute('data-paused', document.hidden)
      // Returning to a sleeping mascot should not count as an interaction.
      if (enabled.matches && motion.active) {
        motion.pause(document.hidden)
        return
      }
      stopMotion()
      reset()
      setWaving(false)
      setPhase('awake')
      const active = enabled.matches && !document.hidden
      setMotionEnabled(active)
      if (active) recordActivity()
    }

    function reset() {
      clearTimeout(glanceTimer)
      touchScrollY = undefined
      overPingo = false
      waveAfterWake = false
      clearTimeout(wakeTimer)
      pointer = undefined
      pupils.style.transform = ''
      svg.style.removeProperty('--pingo-brow-offset')
    }

    function holdGlance() {
      touchScrollY = window.scrollY
      clearTimeout(glanceTimer)
      glanceTimer = window.setTimeout(reset, 1250)
    }

    // Native panning cancels pointermove. Follow the content during the swipe and inertia.
    function followScroll() {
      if (touchScrollY === undefined) return
      const delta = window.scrollY - touchScrollY
      if (Math.abs(delta) < 3) return
      const direction = Math.sign(delta)
      if (direction !== scrollDirection) {
        scrollDirection = direction
        pupils.style.transform = `translate(-8px, ${-21 * direction}px)`
        svg.style.removeProperty('--pingo-brow-offset')
      }
      holdGlance()
    }

    function leave(event: PointerEvent) {
      // Touch pointers leave the document on release, before the eyes can turn.
      if (event.pointerType === 'mouse') reset()
    }

    function greet() {
      if (!overPingo || motion.active || svg.matches(busy)) return
      idle.current?.settle(() => {
        // The visitor may have entered the chat or left during the wind-up.
        if (!overPingo || svg.matches(busy) || svg.closest('button:active')) idle.current?.resume()
        else setWaving('hover')
      })
    }

    function lowerArm() {
      const arm = svg.querySelector<SVGImageElement>('.is-waving .pingo-wave')
      if (!arm) {
        // A slow sheet download should not replay the greeting over the chat.
        setWaving(current => current === 'hover' ? false : current)
        return
      }
      const animation = arm.getAnimations()[0]
      const timing = animation?.effect?.getComputedTiming()
      if (!animation || !timing || (timing.progress ?? 1) >= .78) return
      // The final 22% returns linearly through all 21 poses. Join at the same
      // frame so opening the chat or holding for a flip never snaps the arm down.
      const transform = getComputedStyle(arm).transform
      if (transform === 'none') return
      const row = Math.round(-new DOMMatrixReadOnly(transform).m42 / 1000)
      animation.currentTime = Number(timing.duration) * (1 - .22 * Math.max(.5, row - .25) / 20)
    }

    function lookAt(event: PointerEvent) {
      const { left, top, width } = svg.getBoundingClientRect()
      if (!width) return

      // The model's eyes sit at y=458 in a 1000-unit square.
      const dx = event.clientX - left - width / 2
      const dy = event.clientY - top - width * 0.458
      const radius = Math.hypot(dx, dy)
      const distance = Math.hypot(radius, width * 0.75)
      pupils.style.transform = `translate(${dx * 23 / distance}px, ${dy * 24 / distance}px)`

      // Ease into the curious expression over one mascot width.
      const near = Math.min(1, Math.max(0, 1.45 - radius / width))
      const lift = near * near * (3 - 2 * near)
      svg.style.setProperty('--pingo-brow-offset', `${-24 * lift}px`)
      return { left, top, width, radius }
    }

    function follow(event: PointerEvent) {
      if (!event.isTrusted || !enabled.matches || document.hidden) return
      const down = event.type === 'pointerdown'
      if (down) recordActivity(event)
      if (!event.isPrimary) return
      if (event.pointerType !== 'mouse') {
        if (!event.buttons) return
        if (down) reset()
        else recordActivity(event)
        lookAt(event)
        scrollDirection = 0
        holdGlance()
        return
      }
      if (touchScrollY !== undefined) reset()
      if (down) return
      // Measure from the last accepted position so slow deliberate motion adds up.
      if (motion.active) {
        const dx = pointer ? event.clientX - pointer.x : event.movementX
        const dy = pointer ? event.clientY - pointer.y : event.movementY
        if (Math.hypot(dx, dy) < wakeDistance) {
          pointer ??= { x: event.clientX, y: event.clientY }
          return
        }
      }
      pointer = { x: event.clientX, y: event.clientY }
      recordActivity()
      const gaze = lookAt(event)
      if (!gaze) return
      const { left, top, width, radius } = gaze
      if (radius < width && waveSheet.current) void loadSheet(waveSheet.current, wave)

      // Use the resting silhouette so a moving arm can't trigger a second wave.
      const inside = radius < width * 0.5 && silhouette.isPointInFill({
        x: (event.clientX - left) * 1000 / width,
        y: (event.clientY - top) * 1000 / width,
      })
      if (inside === overPingo) return
      overPingo = inside
      if (!inside) {
        waveAfterWake = false
        clearTimeout(wakeTimer)
        if (!svg.querySelector('.is-waving')) setWaving(current => current === 'hover' ? false : current)
      } else if (!event.buttons) {
        if (motion.active) waveAfterWake = true
        else greet()
      }
    }

    const activityEvents = ['keydown', 'scroll', 'wheel']
    for (const event of activityEvents) {
      window.addEventListener(event, recordActivity, { passive: true, capture: true })
    }
    window.addEventListener('pointerdown', follow, { passive: true, capture: true })
    window.addEventListener('pointermove', follow, { passive: true })
    window.addEventListener('blur', reset)
    document.documentElement.addEventListener('pointerleave', leave)
    syncMotion()
    enabled.addEventListener('change', syncMotion)
    document.addEventListener('visibilitychange', syncMotion)
    return () => {
      stopMotion()
      reset()
      for (const event of activityEvents) {
        window.removeEventListener(event, recordActivity, true)
      }
      window.removeEventListener('pointerdown', follow, true)
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('blur', reset)
      document.documentElement.removeEventListener('pointerleave', leave)
      enabled.removeEventListener('change', syncMotion)
      document.removeEventListener('visibilitychange', syncMotion)
    }
  }, [idle])

  function gesture(kind: 'ask' | 'nod' | 'finish') {
    if (sleeping || !matchMedia(motionQuery).matches) return
    if (kind === 'finish' && ready) {
      idle.current?.settle(() => setWaving('finish'))
      return
    }

    // Leave the breathing pose and pointer tracking active under the short gesture.
    const asking = kind === 'ask'
    const timing = { duration: asking ? 780 : 410, easing: 'ease-in-out' }
    mascot.current?.animate(
      asking
        ? [{ transform: 'skewX(3deg)', offset: .42 }, { transform: 'skewX(3deg)', offset: .66 }]
        : [{ transform: 'scale(1.018,.943)', offset: .32 }, { transform: 'scale(.995,1.012)', offset: .72 }],
      timing,
    )
    eyes.current?.animate([
      { transform: 'translate(-10px,-23px)', offset: .24 },
      { transform: 'translate(-10px,-23px)', offset: .68 },
    ], timing)
  }

  return (<>
    {arriving && <canvas className="pingo-arrival" ref={entrance} aria-hidden="true" />}
    <PingoHelp arriving={arriving} open={open} setOpen={setOpen} onWink={wink}
      onGesture={gesture} dizzy={dizzy} setFlipping={active => {
        if (active) setWaving(false)
        setFlipping(active)
      }}>
      <svg ref={mascot} className="pingo-preview" data-sleeping={sleeping} data-phase={phase}
        data-dizzy={dizzy.active || undefined}
        data-flipping={flipping || undefined}
        data-winking={winking || undefined}
        data-hopping={hopping || undefined}
        data-theme={costume.theme}
        data-help={open || undefined}
        data-arriving={arriving || undefined}
        viewBox="0 0 1000 1000" aria-hidden="true" focusable="false">
        <defs>
          <path id="pingo-silhouette" d="M366 43 Q326 43 354 234 C315 320 247 384 229 479
            L140 665 C109 724 186 772 229 714 L258 666 Q288 726 344 759
            L353 867 C354 936 454 948 467 868 L481 815 H519 L533 868
            C546 948 646 936 647 867 L656 759 Q712 726 742 666 L781 708
            C826 764 903 710 868 657 L771 479 C750 384 695 320 644 229 Q536 43 366 43Z" />
        </defs>
        {dizzy.active && <Stars back />}
        {hopping && (
          <g className="pingo-hop-dots" pointerEvents="none">
            <ellipse cx="500" cy="939" rx="215" ry="30" fill="#07152e" />
            <circle cx="382" cy="889" r="39" fill="#3e8bff" />
            <circle cx="500" cy="889" r="39" fill="#73dbea" />
            <circle cx="618" cy="889" r="39" fill="#ffcb36" />
          </g>
        )}
        <g className="pingo-balance" onAnimationEnd={event => {
          if (event.animationName === 'pingo-wink-tilt') finishWink()
          if (event.animationName === 'pingo-loading-hop') finishHop()
        }}>
        <g className="pingo-posture">
            <svg className={waving && waveReady ? 'is-waving' : undefined} data-wave={(waveReady && waving) || undefined}
              width="1000" height="1000" overflow="hidden">
              <image key={breathing ? 'breath' : 'body'} ref={pose} className="pingo-breath" href={breathing ? breath : body}
                width={breathing ? 10000 : 1000} height={breathing ? 10000 : 1000} />
              <image className="pingo-point" width="8000" height="8000" />
              <image className="pingo-wave" ref={waveSheet} width="1000" height="21000"
                onAnimationEnd={() => setWaving(false)} />
              <linearGradient id="pingo-brow-color" x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#7c99a7" />
                <stop offset="0.5" stopColor="#345568" />
                <stop offset="1" stopColor="#152d43" />
              </linearGradient>
            </svg>
          <clipPath id="pingo-eyes">
            {[-1, 1].map(side => (
              <path key={side} transform={`translate(${500 + 86 * side} 458) scale(${side} 1)`}
                d="M-49 5 C-49 -27 -39 -67 -5 -67 C22 -68 49 -35 50 3 C51 42 31 58 3 57 C-22 56 -48 37 -49 5Z" />
            ))}
          </clipPath>
          <clipPath id="pingo-lids">
            <path d="M335 240 H665 V392 Q586 312 500 392 Q414 312 335 392 Z" />
            <path d="M335 524 Q414 594 500 524 Q586 594 665 524 V660 H335 Z" />
          </clipPath>
          <g className="pingo-face" visibility={sleeping ? 'hidden' : 'visible'}>
            {breathing && (
              <g className="pingo-brows" fill="url(#pingo-brow-color)">
                {[-1, 1].map(side => (
                  <path key={side} transform={`translate(${500 + 86 * side} ${348 - 2 * side}) scale(${side} 1)`}
                    d="M-21 4 C-31 -11 11 -18 30 16 Q32 22 26 17 Q8 1 -15 5Z" />
                ))}
              </g>
            )}
            <g className="pingo-eyes" clipPath="url(#pingo-eyes)">
              <g ref={eyes}>
                <image href={iris} x="388" y="422" width="69" height="85" />
                <image href={iris} x="543" y="422" width="69" height="85" />
              </g>
            </g>
            <image className="pingo-blink" href={blink}
              x="336" y="363" width="328" height="195" clipPath="url(#pingo-lids)" />
            {winking && <Wink />}
          </g>
          <g visibility={sleeping ? 'hidden' : 'visible'}>
            <Accessories {...costume} />
          </g>
        </g>
        <g ref={sleepLayer} className="pingo-sleep" visibility={sleeping ? 'visible' : 'hidden'}>
          <svg width="1000" height="1000" overflow="hidden">
            <image ref={sleepSheet} width="10000" height="9000" />
          </svg>
          <Accessories {...costume} />
        </g>
        </g>
        {dizzy.active && <Stars />}
        {flipping && <Flip costume={costume} setFlipping={setFlipping} />}
        <g className="pingo-dream">
          <text className="pingo-zzz" x="715" y="305">z</text>
        </g>
        <use href="#pingo-silhouette" className="pingo-hit" fill="transparent" />
      </svg>
    </PingoHelp>
  </>)
}
