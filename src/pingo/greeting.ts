const key = 'inovaweb.pingo.greeting'

export function hasGreeted() {
  try { return localStorage.getItem(key) === '1' } catch { return false }
}

export function markGreeted(seen = true) {
  try {
    if (seen) localStorage.setItem(key, '1')
    else localStorage.removeItem(key)
    return true
  } catch { return false }
}
