import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { AktivitetDTO, BehandlingDTO } from '~/types/behandling'
import type { OppdaterInntektGrunnlag, OppdaterInntektVurdering } from './Inntekt/inntekt.types'
import type { ActionErrors } from './Inntekt/opptjening.types'
import { OppdaterInntekt } from './OppdaterInntekt'

const grunnlag: OppdaterInntektGrunnlag = {
  inntektsoversikt: {
    fnr: '12345678901',
    inntekterPerAr: [
      {
        inntektAr: 2019,
        inntekterPgi: [{ inntektsType: 'FastlandPgi', belopLoennsinntekt: 490000 }],
      },
      {
        inntektAr: 2020,
        inntekterPgi: [{ inntektsType: 'FastlandPgi', belopLoennsinntekt: 500000 }],
        inntekterFilformat: [{ inntektsType: 'Innenlandsinntekt', belopLoenn: 480000 }],
        inntekterAnnet: [
          { inntektsType: 'Utenlandsinntekt', belop: 12000 },
          { inntektsType: 'SumPensjonsgivendeInntekt', belop: 480000 },
        ],
      },
      {
        inntektAr: 2021,
        inntekterPgi: [{ inntektsType: 'FastlandPgi', belopLoennsinntekt: 520000 }],
      },
    ],
  },
  inntektstyper: {
    pensjonsgivendeInntekt: [{ type: 'FastlandPgi', beskrivelse: 'Fastland' }],
    inntektFraFil: [{ type: 'Innenlandsinntekt', beskrivelse: 'Innenlandsinntekt' }],
    annenInntekt: [{ type: 'Utenlandsinntekt', beskrivelse: 'Utenlandsinntekt' }],
  },
}

const vurdering: OppdaterInntektVurdering = {
  inntekterPerAr: [
    {
      inntektAr: 2020,
      inntekterPgi: [{ inntektsType: 'FastlandPgi', belopLoennsinntekt: 510000 }],
      inntekterFilformat: [],
    },
  ],
}

function render(readOnly: boolean, vurderingTilVisning: OppdaterInntektVurdering | null, errors?: ActionErrors) {
  const router = createMemoryRouter([
    {
      path: '*',
      element: (
        <OppdaterInntekt
          readOnly={readOnly}
          grunnlag={grunnlag}
          vurdering={
            vurderingTilVisning && {
              vurdering: vurderingTilVisning,
              begrunnelse: 'Feil lønn fra arbeidsgiver',
              validering: null,
              vurdertTidspunkt: null,
              vurdertAvBrukerId: null,
              vurdertAvBrukerNavn: null,
            }
          }
          errors={errors}
          aktivitet={{} as AktivitetDTO}
          behandling={{} as BehandlingDTO}
          visNotat
        />
      ),
    },
  ])
  return renderToStaticMarkup(<RouterProvider router={router} />).replace(/\s/g, ' ')
}

describe('OppdaterInntekt', () => {
  it('viser bare inntektsår som er valgt i comboboxen', () => {
    const html = render(false, null)
    expect(html).toContain('Inntektsår')
    expect(html).toContain('Skriv et nytt år og trykk Enter for å legge det til.')
    expect(html).not.toMatch(/<input[^>]*readonly/i)
    expect(html).not.toContain('Inntektsår 2019')
    expect(html).not.toContain('Inntektsår 2020')
    expect(html).not.toContain('Inntektsår 2021')
    expect(html).not.toContain('Legg til pensjonsgivende inntekt')
    expect(html).not.toContain('Uten inntektsår')
  })

  it('tilbyr ikke å legge til annen inntekt og navngir handlingene per linje', () => {
    const html = render(false, vurdering)
    expect(html).toContain('Legg til pensjonsgivende inntekt')
    expect(html).not.toContain('Legg til annen inntekt')
    expect(html).toContain('aria-label="Endre 2020 Fastland"')
    expect(html).toContain('aria-label="Slett 2020 Fastland"')
  })

  it('viser POPP-feilen sammen med de innsendte endringene og muligheten til å rette dem', () => {
    const melding = 'Inntektene ble avvist: Ugyldig beløp'
    const html = render(false, vurdering, { _server: [melding] })

    expect(html).toContain('Sjekk følgende feil')
    expect(html).toContain(melding)
    expect(html).toContain('Endrede linjer (1)')
    expect(html).toContain('510000')
    expect(html).toContain('Feil lønn fra arbeidsgiver')
    expect(html).toContain('Lagre og gå videre')
  })

  it('viser bare inntektsår fra vurderingen read-only i attestering og oppsummering', () => {
    const html = render(true, vurdering)
    expect(html).not.toContain('Inntektsår 2019')
    expect(html).toContain('Inntektsår 2020')
    expect(html).not.toContain('Inntektsår 2021')
    expect(html).not.toContain('490 000 kr')
    expect(html).not.toContain('520 000 kr')
    expect(html).not.toContain('Velg årene du vil se.')
    expect(html).toMatch(/<input(?=[^>]*role="combobox")(?=[^>]*readonly="")[^>]*>/i)
    expect(html).not.toContain('Skriv et nytt år')
    expect(html).toContain('Endrede linjer (1)')
    expect(html).toContain('Lønn: 500 000 kr → 510 000 kr')
    expect(html).toContain('Tidligere: 500 000 kr')
    expect(html).toContain('Slettede linjer (1)')
    expect(html).toMatch(/<span style="text-decoration:line-through">480 000 kr<\/span>/)
    expect(html).toContain('Innenlandsinntekt (2020) – Lønn: 480 000 kr')
    expect(html).toContain('Feil lønn fra arbeidsgiver')
    expect(html).not.toContain('Lagre og gå videre')
    expect(html).not.toContain('Legg til')
    expect(html).not.toContain('<form')
  })

  it('viser ingen inntektsår read-only når det ikke finnes en vurdering', () => {
    const html = render(true, null)
    expect(html).not.toContain('Inntektsår 2019')
    expect(html).not.toContain('Inntektsår 2020')
    expect(html).not.toContain('Inntektsår 2021')
    expect(html).not.toContain('490 000 kr')
    expect(html).not.toContain('500 000 kr')
    expect(html).not.toContain('520 000 kr')
    expect(html).not.toContain('Legg til')
    expect(html).not.toContain('<form')
  })

  it('viser vurderte år i skrivebeskyttet visning selv når de er uendret eller uten linjer', () => {
    const html = render(true, {
      inntekterPerAr: [
        {
          inntektAr: 2020,
          inntekterPgi: [{ inntektsType: 'FastlandPgi', belopLoennsinntekt: 500000 }],
          inntekterFilformat: [{ inntektsType: 'Innenlandsinntekt', belopLoenn: 480000 }],
        },
        { inntektAr: 2022, inntekterPgi: [], inntekterFilformat: [] },
      ],
    })

    expect(html).toContain('Inntektsår 2020')
    expect(html).toContain('500 000 kr')
    expect(html).toContain('Inntektsår 2022')
    expect(html).toContain('Ingen inntekter registrert for året.')
    expect(html).not.toContain('Inntektsår 2019')
    expect(html).not.toContain('Inntektsår 2021')
    expect(html).not.toContain('Oppsummering av endringer')
  })

  it('viser lagrede endringer i read-only selv om de ikke ville bestått utkastvalideringen', () => {
    const html = render(true, {
      ...vurdering,
      inntekterPerAr: [
        {
          inntektAr: 2020,
          inntekterPgi: [{ inntektsType: 'SvalbardPgi', belopLoennsinntekt: 0 }],
          inntekterFilformat: [{ inntektsType: 'Innenlandsinntekt', belopLoenn: 480000 }],
        },
      ],
    })
    expect(html).toContain('Nye linjer (1)')
    expect(html).toContain('SvalbardPgi (2020) – Lønn: 0 kr')
  })
})
