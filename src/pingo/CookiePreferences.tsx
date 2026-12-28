import { useEffect, useRef, useState } from 'react'
import { CookieRain } from './CookieRain'
import { hasGreeted, markGreeted } from './greeting'
import './cookies.css'

type Props = {
  choice?: string | null
  choose?: (value: 'yes' | 'no') => void
}

export default function CookiePreferences({ choice, choose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [custom, setCustom] = useState(false)
  const [enabled, setEnabled] = useState(choice === 'yes')
  const [opened, setOpened] = useState(false)
  const [blocked, setBlocked] = useState(false)

  function open() {
    setCustom(false)
    setBlocked(false)
    setEnabled(choose ? choice === 'yes' : !hasGreeted())
    setOpened(true)
    dialog.current?.showModal()
    title.current?.focus()
  }

  useEffect(() => {
    if (!import.meta.env.DEV) return
    const url = new URL(location.href)
    if (url.searchParams.get('cookies') !== '1') return
    open()
    // A reload after revoking consent should return to the site.
    url.searchParams.delete('cookies')
    history.replaceState(history.state, '', url)
  }, [])

  function save(value: boolean) {
    dialog.current?.close()
    choose?.(value ? 'yes' : 'no')
  }

  function customize(value: boolean) {
    setCustom(value)
    title.current?.focus()
  }

  return (
    <>
      <button type="button" className="pingo-cookie-open" aria-haspopup="dialog" onClick={open}>
        Preferências de cookies
      </button>
      <dialog ref={dialog} className="pingo-cookies" aria-labelledby="cookie-title" aria-describedby="cookie-info"
        onClose={() => setOpened(false)}>
        <button type="button" className="cookie-close" aria-label="Fechar sem alterar preferências"
          onClick={() => dialog.current?.close()}>
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" stroke="currentColor" strokeWidth="1.8">
            <path d="M6 6l12 12M6 18 18 6"/>
          </svg>
        </button>
        <CookieRain open={opened} />
        <h2 id="cookie-title" tabIndex={-1} ref={title}>{custom ? 'Preferências de cookies' : 'Alguém falou em cookies?'}</h2>
        {import.meta.env.DEV && choose ? <>
        <p id="cookie-info">Com sua permissão, o Google Analytics usa cookies para medir visitas e cliques nos botões de contato.</p>
        {custom ? (
          <>
            <label className="cookie-setting">
              <span>Google Analytics <small>Métricas opcionais</small></span>
              <input type="checkbox" role="switch" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
            </label>
            <div className="cookie-actions">
              <button type="button" onClick={() => customize(false)}>Voltar</button>
              <button type="button" onClick={() => save(enabled)}>Salvar</button>
            </div>
          </>
        ) : (
          <>
            <p className="cookie-note">Métricas {choice === 'yes' ? 'ativadas' : 'desativadas'}. Você pode mudar sua escolha no rodapé.</p>
            <div className="cookie-actions">
              <button type="button" onClick={() => save(false)}>{choice === 'yes' ? 'Revogar' : 'Recusar'}</button>
              <button type="button" onClick={() => save(true)}>Aceitar</button>
            </div>
            <button type="button" className="cookie-custom" onClick={() => customize(true)}>Personalizar</button>
          </>
        )}
        </> : <>
          <p id="cookie-info">O Pingo guarda neste navegador se já deu boas-vindas. As respostas só vão para o WhatsApp se você abrir a mensagem por lá.</p>
          <label className="cookie-setting">
            <span>Mostrar o balão de boas-vindas<small>Na próxima visita</small></span>
            <input type="checkbox" role="switch" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
          </label>
          <p className="cookie-note">O Google Analytics está desativado.</p>
          {blocked && <p role="alert">O navegador bloqueou o armazenamento da preferência.</p>}
          <div className="cookie-actions">
            <button type="button" onClick={() => dialog.current?.close()}>Cancelar</button>
            <button type="button" onClick={() => {
              if (markGreeted(!enabled)) dialog.current?.close()
              else setBlocked(true)
            }}>Salvar</button>
          </div>
        </>}
      </dialog>
    </>
  )
}
