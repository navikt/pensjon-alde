import { describe, expect, it } from 'vitest'
import { erVidereEtterInnsending } from './use-lukk-popout-ved-fortsett'

const aktivitet = { pathname: '/behandling/1/aktivitet/2/alderspensjon-soknad/registrere-trygdetid', search: '' }

describe('erVidereEtterInnsending', () => {
  it('er sant når en innsending redirectes til behandlingen', () => {
    expect(
      erVidereEtterInnsending(
        {
          state: 'loading',
          formMethod: 'POST',
          location: { pathname: '/behandling/1', search: '?justCompleted=2' },
        },
        aktivitet,
      ),
    ).toBe(true)
  })

  it('er sant når en innsending redirectes tilbake til samme aktivitet med ny kjøring', () => {
    expect(
      erVidereEtterInnsending(
        { state: 'loading', formMethod: 'post', location: { ...aktivitet, search: '?forrigeKjoring=abc' } },
        aktivitet,
      ),
    ).toBe(true)
  })

  it('er usant når action returnerer feil og samme side revalideres', () => {
    expect(erVidereEtterInnsending({ state: 'loading', formMethod: 'POST', location: aktivitet }, aktivitet)).toBe(
      false,
    )
  })

  it('er usant mens innsendingen pågår', () => {
    expect(
      erVidereEtterInnsending(
        { state: 'submitting', formMethod: 'POST', location: { pathname: '/behandling/1', search: '' } },
        aktivitet,
      ),
    ).toBe(false)
  })

  it('er usant ved vanlig navigering uten skjema', () => {
    expect(
      erVidereEtterInnsending({ state: 'loading', location: { pathname: '/behandling/1', search: '' } }, aktivitet),
    ).toBe(false)
  })

  it('er usant for GET-skjema', () => {
    expect(
      erVidereEtterInnsending(
        { state: 'loading', formMethod: 'GET', location: { pathname: '/behandling/1', search: '' } },
        aktivitet,
      ),
    ).toBe(false)
  })

  it('er usant når ingenting skjer', () => {
    expect(erVidereEtterInnsending({ state: 'idle' }, aktivitet)).toBe(false)
  })
})
