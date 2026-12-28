// Run after pnpm build. These checks read the actual files destined for hosting.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

const root = new URL('../dist/', import.meta.url)
const file = name => readFileSync(new URL(name, root), 'utf8')
const origin = 'https://inovawebdesigns.com/'
const html = file('index.html')
const scripts = readdirSync(new URL('assets/', root))
  .filter(name => name.endsWith('.js'))
  .map(name => file('assets/' + name)).join('\n')

test('Pingo, atendimento e preferências disponíveis sem ativar a coleta da prévia', () => {
  for (const marker of ['pingo-arrival', 'pingo-launch', 'pingo-project-note', 'pingo-cookie-open', 'wa.me/5516994639336']) {
    assert.ok(scripts.includes(marker), marker)
  }
  assert.ok(!/googletagmanager|G-30C7C6YT0N|analytics-preview|contact_click|127\.0\.0\.1|localhost/.test(scripts))
  assert.match(html, /Content-Security-Policy/)
  assert.ok(!scripts.includes('data:image/'), 'Imagens incorporadas são bloqueadas pela política de segurança')
})

test('404 independente de JavaScript e com destinos públicos', () => {
  const lost = file('404.html')
  assert.match(file('.htaccess'), /^ErrorDocument 404 \/404\.html/m)
  assert.match(lost, /name="robots" content="noindex"/)
  assert.match(lost, /href="\/#projetos"/)
  assert.match(lost, /href="\/"/)
  assert.match(lost, /prefers-reduced-motion/)
  assert.doesNotMatch(lost, /<script|\/src\/|pingo=1/)
  for (const [, path] of (html + lost).matchAll(/(?:href|src|srcset)="\/([^"?#]+)/g)) {
    assert.ok(existsSync(new URL(path, root)), path)
  }
})

test('busca, compartilhamento e atalhos usam o domínio e arquivos definitivos', () => {
  assert.match(html, /lang="pt-BR"/)
  assert.match(html, /name="robots" content="index, follow"/)
  assert.ok(html.includes('rel="canonical" href="' + origin + '"'))
  assert.ok(html.includes('property="og:url" content="' + origin + '"'))
  assert.ok(html.includes('property="og:image" content="' + origin + 'inovaweb-social.jpg"'))
  assert.ok(existsSync(new URL('inovaweb-social.jpg', root)))
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  assert.deepEqual(data['@graph'].map(entry => entry.url), [origin, origin])
  assert.ok(file('sitemap.xml').includes('<loc>' + origin + '</loc>'))
  assert.ok(file('robots.txt').includes('Sitemap: ' + origin + 'sitemap.xml'))
  assert.doesNotMatch(file('robots.txt'), /Disallow:\s*\//i)
  for (const icon of JSON.parse(file('site.webmanifest')).icons) {
    assert.ok(existsSync(new URL(icon.src.slice(1), root)), icon.src)
  }
})
