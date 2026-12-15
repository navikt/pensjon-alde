import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { finnOppholdINorge } from '../opphold/opphold-i-norge'
import mocks from '../registrere-trygdetid.mock'
import { PeriodeBegrunnelseModal } from './PeriodeBegrunnelse'
import { lagPeriodeBegrunnelse } from './periode-begrunnelse'

describe('PeriodeBegrunnelseModal', () => {
  it('viser datoene, adressene, MEDL, søknaden og opptjeningen for perioden', () => {
    const { grunnlag } = mocks.mangeFlyttinger
    const begrunnelse = lagPeriodeBegrunnelse(
      { uuid: 'x', fomDato: '1974-07-11', tomDato: '1981-04-30', grunnlagKildeCode: 'PEN', lengde: null },
      grunnlag,
      finnOppholdINorge(grunnlag),
      kode => (kode === 'NLD' ? 'Nederland' : (kode ?? null)),
      '2026-05-01',
    )
    const html = renderToStaticMarkup(
      <PeriodeBegrunnelseModal
        begrunnelse={begrunnelse}
        lengde={{ ar: 6, mnd: 9, dager: 20 }}
        landnavn={kode => (kode === 'NLD' ? 'Nederland' : (kode ?? null))}
        medlKodeverk={{}}
        onClose={() => {}}
      />,
    )
    expect(html).toContain('11.07.1974 – 30.04.1981')
    expect(html).toContain('Opphold i Norge 1')
    expect(html).toContain('Fylte 16 år')
    expect(html).toContain('Øvre Holmegate 3')
    expect(html).toContain('Nederland')
    expect(html).toContain('data-opptjening="INNTEKT"')
    expect(html).toContain('data-plassering="ETTER"')
    expect(html).toContain('background:var(--ax-bg-neutral-soft)')
  })
})
