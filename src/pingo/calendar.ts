export const themes = ['normal', 'natal', 'ano-novo', 'aniversario', 'carnaval', 'pascoa', 'black-friday', 'manutencao'] as const
export type Theme = typeof themes[number]
export type Costume = { theme: Theme; year: number }
export const founding = { year: 2022, month: 1, day: 4 }
export const calendar = {
  timeZone: 'America/Sao_Paulo',
  maintenance: false,
  disabled: [] as Theme[],
}

const dayMs = 86_400_000

// Gregorian Easter (Meeus/Jones/Butcher). UTC here represents a calendar date, not local midnight.
function easter(year: number) {
  const cycle = year % 19
  const century = Math.floor(year / 100)
  const correction = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3)
  const moon = (19 * cycle + century - Math.floor(century / 4) - correction + 15) % 30
  const weekday = (32 + 2 * (century % 4) + 2 * Math.floor(year % 100 / 4) - moon - year % 4) % 7
  const exception = Math.floor((cycle + 11 * moon + 22 * weekday) / 451)
  return Date.UTC(year, 2, 22 + moon + weekday - 7 * exception)
}

function automaticTheme(year: number, month: number, day: number): Theme {
  if (year > founding.year && month === founding.month && day === founding.day) return 'aniversario'
  if (month === 12 && day <= 26) return 'natal'
  if ((month === 12 && day === 31) || (month === 1 && day <= 2)) return 'ano-novo'
  if (month === 11) {
    const first = new Date(Date.UTC(year, 10, 1)).getUTCDay()
    const fourthThursday = 22 + (4 - first + 7) % 7
    if (day === fourthThursday + 1) return 'black-friday'
  }
  if (month >= 2 && month <= 4) {
    const untilEaster = (easter(year) - Date.UTC(year, month - 1, day)) / dayMs
    if (untilEaster >= 47 && untilEaster <= 50) return 'carnaval'
    if (untilEaster >= 0 && untilEaster <= 2) return 'pascoa'
  }
  return 'normal'
}

export function costumeAt(now: Date, preview: string | null = null, config = calendar): Costume {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: config.timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
    }).formatToParts(now)
    const get = (kind: string) => Number(parts.find(part => part.type === kind)?.value)
    const year = get('year')
    const month = get('month')
    const day = get('day')
    const theme = config.maintenance ? 'manutencao'
      : preview ? themes.find(name => name === preview) ?? 'normal'
      : automaticTheme(year, month, day)
    // A forced preview shows the next celebration when this year's has passed.
    const nextBirthday = theme === 'aniversario' &&
      (month > founding.month || (month === founding.month && day > founding.day))
    const nextNewYear = theme === 'ano-novo' && (month !== 1 || day > 2)
    return {
      theme: config.disabled.includes(theme) ? 'normal' : theme,
      year: nextNewYear || nextBirthday ? year + 1 : year,
    }
  } catch {
    return { theme: 'normal', year: 0 }
  }
}
