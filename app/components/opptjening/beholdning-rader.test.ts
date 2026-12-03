import { describe, expect, it } from 'vitest'
import { lagBeholdningHistorikk } from './beholdning-rader'
import { lagBeholdning, stempel, typiskBeholdningshistorikk } from './test-data'

describe('lagBeholdningHistorikk', () => {
  it('finner beholdning inn i og ut av hvert år', () => {
    const historikk = lagBeholdningHistorikk(typiskBeholdningshistorikk)

    expect(historikk.ar.sort()).toEqual([2020, 2021])
    expect(historikk.forAr(2020)).toMatchObject({ inn: 1000, ut: 1050 })
    expect(historikk.forAr(2021)).toMatchObject({ inn: 1250, ut: 1300 })
  })

  it('samler alle oppføringer for året, eldste først, med endring fra forrige oppføring', () => {
    const historikk = lagBeholdningHistorikk([...typiskBeholdningshistorikk].reverse())

    expect(historikk.forAr(2020).oppforinger).toEqual([
      {
        id: '1',
        fomDato: '2020-01-01',
        tomDato: '2020-04-30',
        belop: 1000,
        endring: null,
        oppdateringArsak: 'NY_OPPTJENING',
      },
      {
        id: '2',
        fomDato: '2020-05-01',
        tomDato: '2020-12-31',
        belop: 1050,
        endring: 50,
        oppdateringArsak: 'REGULERING',
      },
    ])
    // Første oppføring i et år sammenlignes med siste oppføring året før
    expect(historikk.forAr(2021).oppforinger.map(it => it.endring)).toEqual([200, 50])
  })

  it('bruker beholdningen fra året før som inngående når ingen oppføring starter 1. januar', () => {
    const historikk = lagBeholdningHistorikk([
      lagBeholdning({ beholdningId: 1, fomDato: '2020-05-01', tomDato: '2021-05-31', belop: 1000 }),
      lagBeholdning({ beholdningId: 2, fomDato: '2021-06-01', belop: 1100 }),
    ])

    expect(historikk.forAr(2021)).toMatchObject({ inn: 1000, ut: 1100 })
  })

  it('gir gjeldende beholdning også for år uten egne oppføringer', () => {
    const historikk = lagBeholdningHistorikk(typiskBeholdningshistorikk)

    expect(historikk.forAr(2023)).toEqual({ inn: 1300, ut: 1300, oppforinger: [] })
  })

  it('har ingen beholdning før første oppføring', () => {
    const historikk = lagBeholdningHistorikk(typiskBeholdningshistorikk)

    expect(historikk.forAr(2019)).toEqual({ inn: null, ut: null, oppforinger: [] })
  })

  it('har ingen inngående beholdning i første år dersom den starter etter 1. januar', () => {
    const historikk = lagBeholdningHistorikk([lagBeholdning({ beholdningId: 1, fomDato: '2020-05-01', belop: 1000 })])

    expect(historikk.forAr(2020)).toMatchObject({ inn: null, ut: 1000 })
  })

  it('velger sist endrede oppføring når flere har samme fomDato', () => {
    const historikk = lagBeholdningHistorikk([
      lagBeholdning({ beholdningId: 2, fomDato: '2020-01-01', belop: 1100, changeStamp: stempel('2020-02-01') }),
      lagBeholdning({ beholdningId: 1, fomDato: '2020-01-01', belop: 1000, changeStamp: stempel('2020-01-01') }),
    ])

    expect(historikk.forAr(2020)).toMatchObject({ inn: 1100, ut: 1100 })
    expect(historikk.forAr(2020).oppforinger.map(it => it.id)).toEqual(['1', '2'])
  })

  it('utelater oppføringer uten fomDato', () => {
    expect(lagBeholdningHistorikk([lagBeholdning({ belop: 5 })]).ar).toEqual([])
  })
})
