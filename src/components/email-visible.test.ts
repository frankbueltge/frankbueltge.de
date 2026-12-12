// The house's own address has to reach every reader, a crawler without JavaScript included.
// Cloudflare's Email Address Obfuscation turns it into "[email protected]" unless the address
// stands between its two marker comments, which EmailVisible.astro writes (2026-12-12). This holds
// the markers in the component, and every page that prints the address to the component.
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const src = fileURLToPath(new URL('../', import.meta.url))
const read = (rel: string) => readFileSync(`${src}${rel}`, 'utf8')

const astroFiles = (readdirSync(src, { recursive: true }) as string[]).filter((f) => f.endsWith('.astro'))

describe('the house address stays readable without JavaScript', () => {
  it('writes the two comments Cloudflare leaves alone, around the slot', () => {
    expect(read('components/EmailVisible.astro')).toMatch(/<!--email_off--><slot \/><!--\/email_off-->/)
  })

  it('wraps the address wherever a page prints it', () => {
    // The template, not the frontmatter: Base.astro puts the address into the Person data, a
    // script block the obfuscation never touches.
    const template = (f: string) => read(f).split(/^---$/m).slice(2).join('---')
    const printing = astroFiles.filter((f) => template(f).includes('SITE.email'))
    expect(printing.length).toBeGreaterThan(0)
    for (const f of printing) {
      expect(read(f), `${f} prints SITE.email outside EmailVisible`).toContain('<EmailVisible>')
    }
  })

  it('keeps the legal texts, which name the address in their sentences, inside it', () => {
    expect(read('components/pages/LegalPage.astro')).toMatch(/<EmailVisible>[\s\S]*page\.sections\.map[\s\S]*<\/EmailVisible>/)
  })
})
