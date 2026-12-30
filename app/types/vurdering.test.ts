import { describe, expect, it } from 'vitest'
import { gjelderFelt, unikeValideringsfeil } from './vurdering'

describe('gjelderFelt', () => {
  it('treffer feltet selv og felt under det', () => {
    expect(gjelderFelt('perioder[2]', 'perioder[2]')).toBe(true)
    expect(gjelderFelt('perioder[2].tomDato', 'perioder[2]')).toBe(true)
    expect(gjelderFelt('perioder[2]', 'perioder')).toBe(true)
  })

  it('treffer ikke felt med samme prefiks', () => {
    expect(gjelderFelt('perioder[20].tomDato', 'perioder[2]')).toBe(false)
    expect(gjelderFelt('fomDato', 'fom')).toBe(false)
    expect(gjelderFelt(null, 'perioder[2]')).toBe(false)
  })
})

describe('unikeValideringsfeil', () => {
  it('fjerner like feil og beholder rekkefølgen', () => {
    const overlapp = { melding: 'Overlapper', felt: 'perioder[0]' }
    expect(unikeValideringsfeil([overlapp, { melding: 'Annen' }, overlapp, { melding: 'Annen', felt: null }])).toEqual([
      overlapp,
      { melding: 'Annen' },
    ])
  })
})
