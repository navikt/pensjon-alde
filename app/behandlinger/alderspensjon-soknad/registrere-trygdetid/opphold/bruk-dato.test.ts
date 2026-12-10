import { describe, expect, it } from 'vitest'
import mocks from '../registrere-trygdetid.mock'
import { nyKap19Periode } from '../trygdetid-perioder'
import type { Kap19Periode } from '../types'
import { brukDato, gjeldendeKapitler, perioderForOpphold, registrertDato } from './bruk-dato'
import { finnOppholdINorge } from './opphold-i-norge'

const { grunnlag } = mocks.standard
const [første, andre] = finnOppholdINorge(grunnlag)
const perioder = grunnlag.kapittel19.perioder

describe('brukDato', () => {
  it('kobler hvert opphold til perioden i tabellen', () => {
    expect(perioderForOpphold(perioder, første).map(p => p.trygdetidsgrunnlagId)).toEqual([920001])
    expect(perioderForOpphold(perioder, andre).map(p => p.trygdetidsgrunnlagId)).toEqual([920002])
    expect(registrertDato(perioder, første, 'fom')).toBe('1991-02-15')
  })

  it('setter fra og med på perioden som hører til oppholdet', () => {
    const oppdatert = brukDato(perioder, første, 'fom', '1991-03-04', () => nyKap19Periode('ny'))
    expect(oppdatert.map(p => p.fomDato)).toEqual(['1991-03-04', '2013-01-20'])
  })

  it('setter til og med på siste periode når oppholdet er delt i flere', () => {
    const delt = mocks.påbegyntVurdering.vurdering?.vurdering?.kapittel19.perioder ?? []
    const oppdatert = brukDato(delt, andre, 'tom', '2028-06-30', () => nyKap19Periode('ny'))
    expect(oppdatert.find(p => p.trygdetidsgrunnlagId === 920902)?.tomDato).toBe('2028-06-30')
    expect(oppdatert.find(p => p.trygdetidsgrunnlagId === 920901)?.tomDato).toBe('2016-01-31')
  })

  it('hopper over fjernede perioder', () => {
    const fjernet: Kap19Periode[] = perioder.map(p => ({ ...p, state: 'FJERNET' }))
    expect(perioderForOpphold(fjernet, første)).toEqual([])
  })

  it('legger til en ny periode med foreslått dato for den andre grensen når ingen periode hører til', () => {
    const oppdatert = brukDato([], første, 'fom', '1991-03-04', () => nyKap19Periode('ny'))
    expect(oppdatert).toHaveLength(1)
    expect(oppdatert[0]).toMatchObject({ uuid: 'ny', state: 'LAGT_TIL', fomDato: '1991-03-04', tomDato: '2008-05-31' })
  })
})

describe('gjeldendeKapitler', () => {
  it.each([
    ['1968-11-02', { kapittel19: true, kapittel20: false }],
    ['1976-03-15', { kapittel19: true, kapittel20: true }],
    ['1981-08-20', { kapittel19: false, kapittel20: true }],
  ])('dato fylte 16 år %s', (dato16år, forventet) => {
    expect(gjeldendeKapitler(dato16år)).toEqual(forventet)
  })
})
