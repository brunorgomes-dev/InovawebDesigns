// The two paths in the sprite sheet share a relaxed, eyes-closed pose.
// 0 → 18 → 45: awake → relaxed → asleep. 46 → 89: arms stretching from relaxed.
const relaxed = 18
const asleep = 45
const stretch = 44

function ease(progress: number) {
  const t = Math.min(1, Math.max(0, progress))
  return t * t * (3 - 2 * t)
}

export type SleepPhase = 'awake' | 'yawn' | 'rest' | 'wake'

export function createSleepMotion(
  sheet: SVGImageElement,
  layer: SVGGElement,
  onPhase: (phase: SleepPhase) => void,
) {
  let phase: SleepPhase = 'awake'
  let pose = 0
  let frame = 0
  let paused = false
  let resumeFrames: (() => void) | undefined
  let breathing: Animation | undefined
  const costume = layer.querySelector<SVGGElement>('.pingo-costume')!

  function enter(next: SleepPhase) {
    phase = next
    onPhase(next)
  }

  function show(index: number) {
    const next = Math.round(index)
    if (next === pose) return
    pose = next
    sheet.setAttribute('x', String(-(pose % 10) * 1000))
    sheet.setAttribute('y', String(-Math.floor(pose / 10) * 1000))
    const nod = Math.max(0, pose - relaxed) / (asleep - relaxed)
    const reach = (pose - asleep) / stretch
    costume.setAttribute('transform', pose > asleep
      ? `translate(500 930) scale(${1 - .022 * reach} ${1 + .04 * reach}) translate(-500 -930)`
      : `translate(${-10 * nod} ${34 * nod}) rotate(${5.7 * nod} 500 456)`)
  }

  function showStretch(amount: number) {
    const offset = Math.round(amount)
    show(offset > 0 ? asleep + offset : relaxed)
  }

  function play(duration: number, draw: (ms: number) => void, finish: () => void) {
    cancelAnimationFrame(frame)
    let elapsed = 0
    let last = performance.now()
    function tick(now: number) {
      // Do not skip the whole gesture after a slow frame or a background tab.
      elapsed += Math.min(40, Math.max(0, now - last))
      last = now
      draw(Math.min(elapsed, duration))
      if (elapsed < duration) frame = requestAnimationFrame(tick)
      else {
        resumeFrames = undefined
        finish()
      }
    }
    resumeFrames = () => {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    if (!paused) resumeFrames()
  }

  function yawn() {
    enter('yawn')
    play(1620, ms => {
      if (ms < 300) show(relaxed * ease(ms / 300))
      else if (ms < 760) showStretch(stretch * ease((ms - 300) / 460))
      else if (ms < 1200) showStretch(stretch * (1 - ease((ms - 830) / 370)))
      else show(relaxed + (asleep - relaxed) * ease((ms - 1200) / 420))
    }, () => {
      enter('rest')
      // During sleep the browser interpolates the breath with no frame loop.
      breathing = layer.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.023, 1.027)' },
      ], { duration: 2200, easing: 'ease-in-out', iterations: Infinity, direction: 'alternate' })
    })
  }

  function wake() {
    if (phase === 'awake' || phase === 'wake') return
    enter('wake')
    // Continue from the displayed pose, even if the pointer interrupted a stretch.
    const from = pose
    const raised = Math.max(0, from - asleep)
    // A tiny interruption should not spend a full beat in the closed-eye pose.
    // Scale each segment by travel, keeping acceleration similar on short paths.
    const lowerArms = 230 * Math.sqrt(raised / stretch)
    const liftHead = raised ? 0 : 185 * Math.sqrt(Math.max(0, from - relaxed) / (asleep - relaxed))
    const eyesFrom = Math.min(relaxed, from)
    const openEyes = 255 * Math.sqrt(eyesFrom / relaxed)
    const duration = lowerArms + liftHead + openEyes
    if (!duration) {
      cancelAnimationFrame(frame)
      resumeFrames = undefined
      enter('awake')
      return
    }
    if (breathing) {
      const current = getComputedStyle(layer).transform
      breathing.cancel()
      breathing = layer.animate([{ transform: current }, { transform: 'none' }],
        { duration, easing: 'ease-out' })
    }
    play(duration, ms => {
      if (ms < lowerArms) showStretch(raised * (1 - ease(ms / lowerArms)))
      else if (ms < liftHead) show(from - (from - relaxed) * ease(ms / liftHead))
      else show(eyesFrom * (1 - ease((ms - lowerArms - liftHead) / openEyes)))
    }, () => {
      breathing?.cancel()
      breathing = undefined
      enter('awake')
    })
  }

  function pause(value: boolean) {
    if (paused === value) return
    paused = value
    if (paused) {
      cancelAnimationFrame(frame)
      breathing?.pause()
    } else {
      resumeFrames?.()
      breathing?.play()
    }
  }

  function stop() {
    cancelAnimationFrame(frame)
    resumeFrames = undefined
    paused = false
    breathing?.cancel()
    breathing = undefined
    show(0)
    phase = 'awake'
  }

  return { yawn, wake, stop, pause, get active() { return phase !== 'awake' } }
}
