import { useEffect, useState } from 'react'
import { costumeAt, founding, type Theme, type Costume } from './calendar'
import hat from './accessories/gorro.webp'
import glasses from './accessories/festa.webp'
import confetti from './accessories/confetes.webp'
import party from './accessories/chapeu.webp'
import cake from './accessories/bolo.webp'
import mask from './accessories/mascara.webp'
import ears from './accessories/orelhas.webp'
import shades from './accessories/oculos.webp'
import helmet from './accessories/capacete.webp'
import tools from './accessories/ferramentas.webp'

type Pieces = { head?: string; eyes?: string; body?: string }
const outfits: Record<Theme, Pieces> = {
  normal: {},
  natal: { head: hat },
  'ano-novo': { eyes: glasses, body: confetti },
  aniversario: { head: party, body: cake },
  carnaval: { eyes: mask },
  pascoa: { head: ears },
  'black-friday': { eyes: shades },
  manutencao: { head: helmet, body: tools },
}

const preview = import.meta.env.DEV ? new URLSearchParams(location.search).get('tema') : null
const plain: Costume = { theme: 'normal', year: 0 }

export function useCostume() {
  const [costume, setCostume] = useState(plain)
  useEffect(() => {
    let timer: number
    let previous = ''
    function refresh() {
      clearTimeout(timer)
      if (document.hidden) return
      const now = new Date()
      const next = costumeAt(now, preview)
      const key = next.theme + next.year
      if (key !== previous) {
        previous = key
        setCostume(plain)
        // Only request the current accessories. Never show an incomplete outfit.
        Promise.all(Object.values(outfits[next.theme]).map(src => {
          const img = new Image()
          img.src = src
          return img.decode()
        })).then(() => {
          if (previous === key) setCostume(next)
        }).catch(() => { previous = '' })
      }
      timer = window.setTimeout(refresh, 60_000 - now.getTime() % 60_000)
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      previous = ''
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return costume
}

export function Headpiece({ theme }: Pick<Costume, 'theme'>) {
  const { head } = outfits[theme]
  return (
    <g className="pingo-hat">
      {head && <image href={head} y="-150" width="1000" height="1000" />}
    </g>
  )
}

// Keep the pivots in place even when the theme changes halfway through a pose.
export function Accessories({ theme, year }: Costume) {
  const { eyes, body } = outfits[theme]
  return (
    <g className="pingo-costume" pointerEvents="none">
      <Headpiece theme={theme} />
      <g className="pingo-glasses">
        {eyes && <image href={eyes} width="1000" height="1000" />}
        {theme === 'ano-novo' && (
          <text x="500" y="313" textAnchor="middle" fontSize="112" fill="#ffdb49" stroke="#122c5b"
            strokeWidth="19" paintOrder="stroke" fontWeight="900">{year}</text>
        )}
      </g>
      <g className="pingo-decoration">
        {body && <image href={body} y={theme === 'aniversario' ? 28 : 0} width="1000" height="1000" />}
        {theme === 'aniversario' && (
          <text x="500" y="780" textAnchor="middle" fontSize="98" fill="white" stroke="#9d2247"
            strokeWidth="15" paintOrder="stroke" fontWeight="900">{year - founding.year}</text>
        )}
      </g>
    </g>
  )
}
