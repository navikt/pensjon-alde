import { describe, expect, it } from 'vitest'
import { sorterRader } from '~/utils/sorter-rader'
import { tilOpptjeningRader } from './opptjening-rader'
import { lagBeholdning, lagPensjonspoeng, typiskBeholdningshistorikk } from './test-data'

describe('tilOpptjeningRader', () => {
  it('slår sammen pensjonspoeng og pensjonsbeholdning til én rad per år, nyeste først', () => {
    const rader = tilOpptjeningRader(
      [
        lagPensjonspoeng({ ar: 2020, poeng: 4.5, inntekt: null }),
        lagPensjonspoeng({ ar: 2021, poeng: 5.1 }),
        lagPensjonspoeng({ ar: 2021, pensjonspoengType: 'OBU6', poeng: 3.5 }),
      ],
      typiskBeholdningshistorikk,
    )

    expect(
      rader.map(({ beholdningOppforinger, ...rad }) => ({ ...rad, antall: beholdningOppforinger.length })),
    ).toEqual([
      {
        id: '2021',
        ar: 2021,
        pensjonsgivendeInntekt: null,
        pensjonspoeng: 5.1,
        omsorgspoeng: 3.5,
        beholdningInn: 1250,
        beholdningUt: 1300,
        sisteRegistrertDato: null,
        antall: 2,
      },
      {
        id: '2020',
        ar: 2020,
        pensjonsgivendeInntekt: null,
        pensjonspoeng: 4.5,
        omsorgspoeng: null,
        beholdningInn: 1000,
        beholdningUt: 1050,
        sisteRegistrertDato: null,
        antall: 2,
      },
    ])
  })

  it('tar med år som bare har pensjonspoeng, uten beholdning før beholdningen startet', () => {
    const rader = tilOpptjeningRader([lagPensjonspoeng({ ar: 1995, poeng: 3 })], typiskBeholdningshistorikk)

    expect(rader.map(it => it.ar)).toEqual([2021, 2020, 1995])
    expect(rader[2]).toMatchObject({
      pensjonspoeng: 3,
      beholdningInn: null,
      beholdningUt: null,
      beholdningOppforinger: [],
    })
  })

  it('tar med år som bare har beholdning', () => {
    const rader = tilOpptjeningRader([], [lagBeholdning({ beholdningId: 1, fomDato: '2022-01-01', belop: 10 })])

    expect(rader).toEqual([
      expect.objectContaining({ ar: 2022, pensjonspoeng: null, omsorgspoeng: null, beholdningUt: 10 }),
    ])
  })

  it('viser gjeldende beholdning for år med pensjonspoeng, men uten egne beholdningsoppføringer', () => {
    const rader = tilOpptjeningRader([lagPensjonspoeng({ ar: 2023, poeng: 2 })], typiskBeholdningshistorikk)

    expect(rader[0]).toMatchObject({ ar: 2023, beholdningInn: 1300, beholdningUt: 1300, beholdningOppforinger: [] })
  })

  it('gir tom liste uten data', () => {
    expect(tilOpptjeningRader([], [])).toEqual([])
  })

  it('kan sorteres stigende på år', () => {
    const rader = sorterRader(tilOpptjeningRader([], typiskBeholdningshistorikk), [
      { columnId: 'ar', direction: 'asc' },
    ])

    expect(rader.map(it => it.ar)).toEqual([2020, 2021])
  })
})
