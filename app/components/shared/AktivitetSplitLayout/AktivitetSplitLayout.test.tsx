import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AktivitetSplitLayout } from './AktivitetSplitLayout'

function render(props: Partial<Parameters<typeof AktivitetSplitLayout>[0]> = {}) {
  return renderToStaticMarkup(
    <AktivitetSplitLayout
      venstre={<p>Venstre innhold</p>}
      hoyre={<p>Høyre innhold</p>}
      venstreLabel="Vurdering"
      hoyreLabel="Grunnlag"
      {...props}
    />,
  )
}

describe('AktivitetSplitLayout', () => {
  it('viser begge panelene som navngitte områder som kan nås med tastatur', () => {
    const html = render()
    expect(html).toMatch(/<section[^>]*aria-label="Vurdering"[^>]*tabindex="0"/)
    expect(html).toMatch(/<section[^>]*aria-label="Grunnlag"[^>]*tabindex="0"/)
    expect(html.indexOf('Venstre innhold')).toBeLessThan(html.indexOf('Høyre innhold'))
  })

  it('har en skillelinje mellom panelene', () => {
    const html = render()
    expect(html).toContain('role="separator"')
    expect(html).toContain('aria-orientation="vertical"')
    expect(html).toContain('aria-label="Endre bredden på vurdering og grunnlag"')
  })

  it('bruker startbredden som er gitt', () => {
    const html = render({ standardAndel: 60 })
    expect(html).toContain('grid-template-columns:minmax(0, 60fr) auto minmax(0, 40fr)')
  })

  it('har ingen fast høyde før hydrering, så alt innhold vises i PDF', () => {
    expect(render()).not.toContain('--split-hoyde')
  })
})
