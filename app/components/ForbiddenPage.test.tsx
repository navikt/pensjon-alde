import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import ForbiddenPage from './ForbiddenPage'

describe('ForbiddenPage', () => {
  it('viser årsaken fra backend når den finnes', () => {
    const html = renderToStaticMarkup(
      <ForbiddenPage dato={0} traceId={undefined} melding="Mangler rolle Spesial PGI" />,
    )

    expect(html).toContain('Årsak')
    expect(html).toContain('Mangler rolle Spesial PGI')
  })

  it('viser ikke årsak uten melding', () => {
    const html = renderToStaticMarkup(<ForbiddenPage dato={0} traceId={undefined} />)

    expect(html).toContain('Ikke tilgang')
    expect(html).not.toContain('Årsak')
  })
})
