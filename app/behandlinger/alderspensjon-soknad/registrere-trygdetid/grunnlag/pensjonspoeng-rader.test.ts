import { describe, expect, it } from 'vitest'
import { sorterRader } from '~/utils/sorter-rader'
import { tilPensjonspoengRader } from './pensjonspoeng-rader'
import { lagPensjonspoeng } from './test-data'

describe('tilPensjonspoengRader', () => {
  it('slår sammen inntekts- og omsorgspoeng til én rad per år', () => {
    const rader = tilPensjonspoengRader([
      lagPensjonspoeng({
        ar: 2010,
        pensjonspoengType: 'PPI',
        poeng: 3.2,
        inntekt: {
          inntektId: 1,
          fnr: null,
          kilde: null,
          kommune: null,
          piMerke: null,
          inntektAr: 2010,
          belop: 450000,
          changeStamp: null,
          inntektType: null,
        },
      }),
      lagPensjonspoeng({
        ar: 2010,
        pensjonspoengType: 'OBU6',
        poeng: 3.5,
      }),
      lagPensjonspoeng({ ar: 2011, pensjonspoengType: 'OSFE', poeng: 3.0 }),
    ])

    expect(rader).toEqual([
      {
        ar: 2010,
        pensjonsgivendeInntekt: 450000,
        pensjonspoeng: 3.2,
        omsorgspoeng: 3.5,
        epsOmsorgspoeng: false,
      },
      {
        ar: 2011,
        pensjonsgivendeInntekt: null,
        pensjonspoeng: null,
        omsorgspoeng: 3.0,
        epsOmsorgspoeng: false,
      },
    ])
  })

  it('hopper over poeng uten år', () => {
    expect(tilPensjonspoengRader([lagPensjonspoeng({ ar: null })])).toEqual([])
  })

  it('markerer år der EPS har fått omsorgspoeng, uten å legge til egne rader for dem', () => {
    const rader = tilPensjonspoengRader(
      [2000, 2001].map(ar => lagPensjonspoeng({ ar })),
      [2001, 2002],
    )
    expect(rader.map(({ ar, epsOmsorgspoeng }) => ({ ar, epsOmsorgspoeng }))).toEqual([
      { ar: 2000, epsOmsorgspoeng: false },
      { ar: 2001, epsOmsorgspoeng: true },
    ])
  })
})

describe('sorterRader', () => {
  const rader = tilPensjonspoengRader([2005, 1999, 2010].map(ar => lagPensjonspoeng({ ar })))

  it('sorterer stigende på år', () => {
    expect(sorterRader(rader, [{ columnId: 'ar', direction: 'asc' }]).map(it => it.ar)).toEqual([1999, 2005, 2010])
  })

  it('sorterer synkende på år', () => {
    expect(sorterRader(rader, [{ columnId: 'ar', direction: 'desc' }]).map(it => it.ar)).toEqual([2010, 2005, 1999])
  })

  it('beholder opprinnelig rekkefølge uten sortering', () => {
    expect(sorterRader(rader, []).map(it => it.ar)).toEqual([2005, 1999, 2010])
  })
})
