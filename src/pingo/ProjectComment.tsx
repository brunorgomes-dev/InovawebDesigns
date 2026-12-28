import { useEffect, useRef, useState } from 'react'
import { projects } from '../projects'
import './projectComment.css'

const comments: Record<string, string> = {
  mindelo: 'As famílias conseguem fazer a pré-inscrição online.',
  mio: 'Vai viajar? Aqui dá pra pedir ajuda com as passagens e o roteiro.',
  salve: 'Aqui dá pra pedir um orçamento e agendar a limpeza pelo celular.',
  machu: 'Antes de reservar, dá pra ver o roteiro dos sete dias no Peru.',
  segredos: 'A gente colocou o botão de compra bem ao lado da capa do e-book.',
  luxinhos: 'Spa em casa ou festa do pijama? Dá pra conhecer as duas opções aqui.',
}

type Note = { name: string; text: string; keyboard: boolean; visible: boolean }

export function ProjectComment({ enabled }: { enabled: boolean }) {
  const bubble = useRef<HTMLDivElement>(null)
  const [note, setNote] = useState<Note | null>(null)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const { signal } = controller
    const balloon = bubble.current!
    let active: HTMLElement | null = null
    let keyboard = false
    let timer: number

    function dismiss() {
      clearTimeout(timer)
      active = null
      // Keep the last sentence in place during the short fade out.
      setNote(current => current?.visible ? { ...current, visible: false } : current)
    }
    function outsideView() {
      if (!active) return
      const rect = active.getBoundingClientRect()
      if (rect.bottom < 72 || rect.top >= innerHeight) dismiss()
    }
    function show(card: HTMLElement, fromKeyboard: boolean) {
      if (active === card && keyboard === fromKeyboard) return
      dismiss()
      active = card
      keyboard = fromKeyboard
      if (keyboard) balloon.removeAttribute('data-above')
      timer = window.setTimeout(() => {
        const id = card.dataset.project
        const project = projects.find(item => item.id === id)
        if (!id || !project || !comments[id] || document.hidden ||
          document.querySelector('dialog[open], .menu-toggle.is-open')) return
        outsideView()
        if (active !== card) return
        setNote({ name: project.name, text: comments[id], keyboard, visible: true })
      }, fromKeyboard ? 260 : 450)
    }

    function avoidPointer(event: PointerEvent) {
      if (keyboard || !active || event.pointerType !== 'mouse') return
      // The bubble is click-through. Move it above Pingo if it would hide the pointer.
      const nearCorner = innerWidth - event.clientX < 450 && innerHeight - event.clientY < 158
      balloon.toggleAttribute('data-above', nearCorner)
    }

    for (const card of document.querySelectorAll<HTMLElement>('#projetos .project-card[data-project]')) {
      card.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse' || event.buttons) return
        show(card, false)
        avoidPointer(event)
      }, { signal })
      card.addEventListener('pointermove', avoidPointer, { signal })
      card.addEventListener('pointerleave', () => {
        if (active === card && !keyboard) dismiss()
      }, { signal })
      card.addEventListener('focusin', event => {
        if (event.target instanceof Element && event.target.matches('.project-image:focus-visible')) show(card, true)
      }, { signal })
      card.addEventListener('focusout', () => {
        if (active === card && keyboard) dismiss()
      }, { signal })
    }

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' || event.key === 'Enter') dismiss()
    }, { signal })
    document.addEventListener('pointerdown', dismiss, { signal, capture: true })
    document.addEventListener('visibilitychange', dismiss, { signal })
    window.addEventListener('blur', dismiss, { signal })
    window.addEventListener('resize', dismiss, { signal })
    window.addEventListener('scroll', outsideView, { signal, passive: true })
    return () => {
      controller.abort()
      dismiss()
    }
  }, [enabled])

  return (
    <>
      <div ref={bubble} className="pingo-bubble pingo-project-note" hidden={!note?.visible || !enabled}
        aria-hidden="true">
        <strong>{note?.name}</strong>
        {note?.text}
      </div>
      <span className="sr-only" role="status" aria-atomic="true">
        {enabled && note?.visible && note.keyboard ? note.text : ''}
      </span>
    </>
  )
}
