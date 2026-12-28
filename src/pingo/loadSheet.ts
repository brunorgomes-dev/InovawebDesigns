// Bind each sprite only when the corresponding gesture is needed. Register the
// listeners before setting href so a cached SVG image cannot race the listener.
const pending = new WeakMap<SVGImageElement, Promise<boolean>>()

export function loadSheet(image: SVGImageElement, src: string) {
  const current = pending.get(image)
  if (current) return current
  const request = new Promise<boolean>(resolve => {
    function done(event: Event) {
      image.removeEventListener('load', done)
      image.removeEventListener('error', done)
      if (event.type === 'error') {
        pending.delete(image)
        image.removeAttribute('href')
        resolve(false)
        return
      }
      resolve(true)
    }
    image.addEventListener('load', done)
    image.addEventListener('error', done)
    image.setAttribute('href', src)
  })
  pending.set(image, request)
  return request
}
