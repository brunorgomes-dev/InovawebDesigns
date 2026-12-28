import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { contactClick, whatsappUrl } from '../contact'
import type { useDizzy } from './Dizzy'
import { usePingoPress } from './usePingoPress'
import { ProjectComment } from './ProjectComment'
import './help.css'
import { ServiceGuide, firstStep, guideContact, guideTitle, type GuideFlow } from './ServiceGuide'
import { hasGreeted, markGreeted } from './greeting'

const params = import.meta.env.DEV ? new URLSearchParams(location.search) : null
const replay = params?.get('ola') === '1'


const services = [
  {
    icon: 'site', name: 'Quero criar um site',
  },
  {
    icon: 'system', name: 'Preciso de um sistema',
  },
  {
    icon: 'automation', name: 'Quero automatizar meu atendimento',
  },
] as const

const icons = {
  site: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM2 9h20M6 6.5h.1M9 6.5h.1',
  system: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  automation: 'M12 3H6a3 3 0 0 0-3 3v15l5-4h4m6-14-5 7h4l-1 6 6-8h-5z',
  projects: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  next: 'm9 6 6 6-6 6', back: 'm14 6-6 6 6 6', down: 'M12 4v15m-6-6 6 6 6-6',
  external: 'M5 19 19 5M6 5h13v13', close: 'M6 6l12 12M6 18 18 6', minimize: 'M5 12h14',
  whatsapp: 'M21.5 12a9.5 9.5 0 0 1-14 8.4L2.5 22l1.4-5A9.5 9.5 0 1 1 21.5 12ZM8.5 7.5c-.8.4-1.3 1.6-.6 3.2 1.2 3 4.4 5.7 7.2 5.7 1 0 1.6-.8 1.8-1.9l-2.8-1.4-1.1 1a8 8 0 0 1-3.4-3.4l1-1.1-1.2-2.3z',
}

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>
}

type Props = {
  onWink: () => void
  setFlipping: (active: boolean) => void
  dizzy: ReturnType<typeof useDizzy>
  children: ReactNode
  arriving: boolean
  open: boolean
  setOpen: (value: boolean) => void
  onGesture: (gesture: 'ask' | 'nod' | 'finish') => void
}

export function PingoHelp({ children, arriving, open, setOpen, onGesture, dizzy, setFlipping, onWink }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const launch = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)
  const previousHeight = useRef(0)
  const leaving = useRef<Animation[]>([])
  const title = useRef<HTMLHeadingElement>(null)
  const lastChoice = useRef<string | null>(null)
  const [choice, setChoice] = useState<typeof services[number]>()
  const minimized = useRef(false)
  const [guides, setGuides] = useState({ site: firstStep, system: firstStep, automation: firstStep })
  const service = choice?.icon
  const flow = service ? guides[service] : firstStep
  const contact = service ? guideContact(flow, service) : undefined
  const backwards = useRef(false)
  const insideGuide = useRef(false)
  const [greeting, setGreeting] = useState(false)
  const introduced = useRef(false)

  useEffect(() => {
    if (introduced.current || arriving || open || params?.has('sono') || params?.get('pulinho') === '1') return
    if (!replay && hasGreeted()) return
    const timer = window.setTimeout(() => {
      if (introduced.current || document.hidden || window.scrollY > 100 || document.querySelector('dialog[open], .menu-toggle.is-open')) return
      // On short screens the launcher stays available without covering the site's links.
      if (innerHeight <= 500 || (innerWidth <= 640 && innerHeight < 620)) return
      introduced.current = true
      if (!replay) markGreeted()
      setGreeting(true)
    }, 3600)
    return () => clearTimeout(timer)
  }, [arriving, open])

  useEffect(() => {
    if (!greeting) return
    function dismiss() { setGreeting(false) }
    const timer = window.setTimeout(() => {
      if (!root.current?.matches(':hover, :focus-within')) dismiss()
    }, 12000)
    window.addEventListener('scroll', dismiss, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', dismiss)
    }
  }, [greeting])

  function cancelExit() {
    leaving.current.forEach(animation => animation.cancel())
    leaving.current = []
  }

  function close(focus = true, minimize = false) {
    minimized.current = minimize
    cancelExit()
    previousHeight.current = 0
    setGreeting(false)
    setOpen(false)
    lastChoice.current = null
    if (focus) launch.current?.focus({ preventScroll: true })
  }

  function show() {
    introduced.current = true
    if (!replay) markGreeted()
    setGreeting(false)
    if (!minimized.current) setChoice(undefined)
    minimized.current = false
    setOpen(true)
  }

  function toggle(pointer: boolean) {
    setFlipping(false)
    const action = dizzy.tap(pointer)
    if (action === 'ignore') return
    if (action === 'play') return close(true, true)
    if (open) return close(true, action === 'repeat')
    if (action === 'repeat') minimized.current = true
    show()
  }

  const press = usePingoPress(() => {
    introduced.current = true
    dizzy.tap(false)
    close(false, open || minimized.current)
    setFlipping(true)
  }, toggle, onWink)

  function changeService(next?: typeof services[number], nextFlow?: GuideFlow, back = !next, finished = false) {
    const menu = panel.current!
    if (leaving.current.length) return
    backwards.current = back
    insideGuide.current = !!service && service === next?.icon
    if (next) lastChoice.current = next.icon
    function apply() {
      if (service && nextFlow) setGuides(previous => ({ ...previous, [service]: nextFlow }))
      setChoice(next)
      if (next && !back) {
        onGesture(finished ? 'finish' : insideGuide.current ? 'nod' : 'ask')
      }
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply()
      return
    }

    const content = menu.querySelector<HTMLElement>('.pingo-choices, .pingo-detail')!
    const timing = { duration: 90, easing: 'ease-in', fill: 'forwards' } as const
    const exit = content.animate(
      [{ opacity: 1 }, { opacity: 0, transform: `translateX(${back ? 8 : -8}px)` }],
      timing,
    )
    leaving.current = [exit]
    if (!insideGuide.current) menu.querySelectorAll('h2, .pingo-contact span').forEach(label => {
      leaving.current.push(label.animate([{ opacity: 1 }, { opacity: 0 }], timing))
    })
    exit.onfinish = () => {
      if (leaving.current[0] !== exit) return
      previousHeight.current = menu.offsetHeight
      apply()
    }
  }

  useLayoutEffect(() => {
    if (!open) return
    const menu = panel.current!
    const height = previousHeight.current
    previousHeight.current = 0
    if (height) {
      cancelExit()
      const timing = { duration: 210, easing: 'cubic-bezier(.22,.75,.25,1)' }
      menu.animate([{ height: height + 'px' }, { height: menu.offsetHeight + 'px' }], timing)
      const content = menu.querySelector<HTMLElement>('.pingo-choices, .pingo-detail')!
      content.animate([
        { opacity: 0, transform: `translateX(${backwards.current ? -12 : 12}px)` },
        { opacity: 1, transform: 'none' },
      ], timing)
      if (!insideGuide.current) menu.querySelectorAll('h2, .pingo-contact span').forEach(label => {
        label.animate([{ opacity: 0 }, { opacity: 1 }], timing)
      })
    }
    const previous = !choice && lastChoice.current
      ? root.current?.querySelector<HTMLButtonElement>(`[data-service="${lastChoice.current}"]`)
      : null
    const target = previous ?? menu.querySelector<HTMLElement>('.pingo-guide h3') ?? title.current
    target?.focus({ preventScroll: true })
  }, [open, choice, flow])

  useEffect(() => {
    if (!open && !greeting) return
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) close(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') close(open || !!root.current?.contains(document.activeElement))
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open, greeting])

  function navigate(id: string) {
    close(false)
    const section = document.querySelector<HTMLElement>(id)
    if (section) {
      section.tabIndex = -1
      section.focus({ preventScroll: true })
    }
  }

  return (
    <div ref={root} className="pingo-help" data-greeting={greeting}>
      <button type="button" ref={launch} className="pingo-launch" aria-label="Conversar com o Pingo"
        aria-expanded={open} aria-controls="pingo-panel" aria-haspopup="dialog"
        disabled={arriving} aria-keyshortcuts="Shift+Enter Shift+Space" {...press}>
        {children}
      </button>
      <ProjectComment enabled={!arriving && !open && !greeting && !dizzy.active} />
      <div className="pingo-bubble pingo-dizzy-message" hidden={!dizzy.active} role="status">
        <strong>Ei, devagarzinho!</strong>
        Ainda estou aprendendo a voar…
      </div>
      <div className="pingo-bubble pingo-greeting" hidden={!greeting} inert={!greeting}>
        <button type="button" className="pingo-invite" onClick={show}>
          <strong>Oi! Eu sou o Pingo! <span aria-hidden="true">👋</span></strong>
          <span>Que tal planejar seu projeto em 4 perguntas?</span>
          <span className="pingo-more">Ver opções <Icon name="next" /></span>
        </button>
        <button type="button" className="pingo-control" aria-label="Fechar apresentação" onClick={() => close()}>
          <Icon name="close" />
        </button>
      </div>
      <section ref={panel} id="pingo-panel" role="dialog" aria-labelledby="pingo-title"
        className="pingo-bubble pingo-panel" hidden={!open} inert={!open}>
        <div className="pingo-heading">
          {contact?.complete && <button type="button" className="pingo-control" aria-label="Voltar ao menu inicial"
            title="Menu inicial" onClick={() => changeService()}><Icon name="back" /></button>}
          <h2 ref={title} id="pingo-title" tabIndex={-1}>
            {service ? guideTitle(flow, service) : 'Como posso ajudar?'}
          </h2>
          <button type="button" className="pingo-control" aria-label="Minimizar conversa"
            onClick={() => close(true, true)}><Icon name="minimize" /></button>
          <button type="button" className="pingo-control" aria-label="Fechar menu do Pingo" onClick={() => close()}>
            <Icon name="close" />
          </button>
        </div>
        {choice && contact ? (
          <ServiceGuide key={flow.step} flow={flow} service={choice.icon} contact={contact} onMenu={() => changeService()}
            onMove={(next, back, finished) => changeService(choice, next, back, finished)} />
        ) : (
          <div key="menu" className="pingo-choices">
            {services.map(item => (
              <button key={item.icon} type="button" data-service={item.icon} onClick={() => changeService(item)}>
                <Icon name={item.icon} />{item.name}<Icon name="next" />
              </button>
            ))}
            <a href="#projetos" onClick={() => navigate('#projetos')}>
              <Icon name="projects" />Conhecer projetos<Icon name="down" />
            </a>
          </div>
        )}
        {(!contact || contact.complete) && (
          <a className="pingo-contact" target="_blank" rel="noreferrer" title="Abrir WhatsApp em nova aba"
            href={contact?.href ?? whatsappUrl}
            onClick={contactClick(contact?.placement ?? 'pingo_menu')}>
            <span><Icon name="whatsapp" />{contact?.requestQuote ? 'Pedir orçamento pelo WhatsApp'
              : contact ? 'Conversar pelo WhatsApp' : 'Falar com a equipe'}<Icon name="external" /></span>
          </a>
        )}
      </section>
    </div>
  )
}
