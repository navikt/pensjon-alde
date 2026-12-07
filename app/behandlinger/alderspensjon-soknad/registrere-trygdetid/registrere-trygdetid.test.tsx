import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { AktivitetDTO, BehandlingDTO } from '~/types/behandling'
import { Component as RegistrereTrygdetid } from './index'
import mocks from './registrere-trygdetid.mock'

const landkoder = { NOR: 'NORGE', SYR: 'SYRIA', POL: 'POLEN', USA: 'USA', SWE: 'SVERIGE', DEU: 'TYSKLAND' }

function render(scenario: keyof typeof mocks, valg: { readOnly?: boolean; landkoder?: typeof landkoder | null } = {}) {
  const { grunnlag, vurdering } = mocks[scenario]
  const router = createMemoryRouter([
    {
      path: '*',
      element: (
        <RegistrereTrygdetid
          readOnly={valg.readOnly ?? false}
          grunnlag={grunnlag}
          vurdering={vurdering?.vurdering ?? null}
          landkoder={valg.landkoder === undefined ? landkoder : valg.landkoder}
          aktivitet={{ aktivitetId: mocks[scenario].aktivitetId, friendlyName: 'Registrer trygdetid' } as AktivitetDTO}
          behandling={{} as BehandlingDTO}
        />
      ),
    },
  ])
  return renderToStaticMarkup(<RouterProvider router={router} />)
}

describe('registrere-trygdetid med mockscenarioene', () => {
  it.each(Object.keys(mocks) as (keyof typeof mocks)[])('%s rendres uten feil', scenario => {
    const html = render(scenario, { readOnly: scenario === 'ferdigVurdert' })
    expect(html).toContain('Trygdetid i Norge, kapittel 19')
    expect(html).toContain('Inn- og utvandring')
    expect(html).toContain('Adressehistorikk')
    expect(html).toContain('Pensjonspoeng')
    expect(html).toContain('Medlemskap i folketrygden (MEDL)')
  })

  it('viser perioder fra MEDL', () => {
    const html = render('eosArbeidstaker')
    expect(html).toContain('FO_883_2004_ART11_3A')
    expect(html).toContain('srvmelosys')
  })

  it('viser tom MEDL-tabell når det ikke finnes perioder', () => {
    expect(render('bosattHeleLivet')).toContain('Ingen perioder registrert i MEDL.')
  })

  it('viser landnavn fra kodeverket med riktige store og små bokstaver', () => {
    const html = render('eosArbeidstaker')
    expect(html).toContain('Polen')
    expect(html).toContain('Tyskland')
    expect(html).not.toContain('POLEN')
  })

  it('viser landkodene og en advarsel når kodeverket ikke kunne hentes', () => {
    const html = render('eosArbeidstaker', { landkoder: null })
    expect(html).toContain('Kunne ikke hente landnavn fra Felles kodeverk')
    expect(html).toContain('POL')
  })

  it('viser påbegynt vurdering med nye og fjernede perioder', () => {
    const html = render('påbegyntVurdering')
    expect(html).toContain('Fjernet')
    expect(html).toContain('Ny')
    expect(html).toContain('Angre')
  })

  it('skjuler knappene når aktiviteten er fullført', () => {
    const html = render('ferdigVurdert', { readOnly: true })
    expect(html).not.toContain('Fortsett behandling')
    expect(html).not.toContain('Legg til periode')
  })
})
