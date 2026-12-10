import { describe, expect, it } from 'vitest'
import {
  finnLagringsstatus,
  fjernPeriode,
  harFeil,
  nyKap19Periode,
  nyKap20Periode,
  nyPeriode,
  oppdaterPeriode,
  parseVurdering,
  signaturer,
  tilTrygdetidstabell,
  tilVurderingPayload,
  totalLengde,
  validerPeriode,
} from './trygdetid-perioder'
import type { Kap19Periode, Kap20Periode, RegistrerTrygdetidVurdering } from './types'

const eksisterende: Kap20Periode = {
  uuid: 'a',
  trygdetidsgrunnlagId: 1,
  state: 'UENDRET',
  land: 'NOR',
  fomDato: '2000-01-01',
  tomDato: '2010-12-31',
  endretAv: 'Z999999',
  grunnlagKildeCode: 'PEN',
  versjon: 1,
  lengde: { ar: 11, mnd: 0, dager: 0 },
}

const eksisterende19: Kap19Periode = {
  ...eksisterende,
  uuid: 'a19',
  trygdetidsgrunnlagId: 19,
  poengIInnAr: true,
  poengIUtAr: false,
}

const lengde = { ar: 11, mnd: 0, dager: 0 }

function vurdering(kap19: Kap19Periode[], kap20: Kap20Periode[]): RegistrerTrygdetidVurdering {
  return {
    kapittel19: { perioder: kap19, lengde: totalLengde(kap19) },
    kapittel20: { perioder: kap20, lengde: totalLengde(kap20) },
    lengde: null,
  }
}

const begge = { kapittel19: true, kapittel20: true }

describe('tilTrygdetidstabell', () => {
  it('slår sammen like perioder i kapittel 19 og 20 til én rad', () => {
    const { perioder, koblinger } = tilTrygdetidstabell(vurdering([eksisterende19], [eksisterende]), begge)
    expect(perioder).toEqual([
      { uuid: 'a19', fomDato: '2000-01-01', tomDato: '2010-12-31', grunnlagKildeCode: 'PEN', lengde },
    ])
    expect(koblinger.get('a19')).toEqual({ kapittel19: eksisterende19, kapittel20: eksisterende })
  })

  it('kobler nye perioder på uuid og viser ikke fjernede perioder', () => {
    const ny19 = { ...nyKap19Periode('ny'), fomDato: '2020-01-01' }
    const ny20 = { ...nyKap20Periode('ny'), fomDato: '2021-01-01' }
    const { perioder } = tilTrygdetidstabell(
      vurdering([{ ...eksisterende19, state: 'FJERNET' }, ny19], [{ ...eksisterende, state: 'FJERNET' }, ny20]),
      begge,
    )
    expect(perioder.map(p => p.uuid)).toEqual(['ny'])
  })

  it('tar bare med kapitlene som gjelder', () => {
    const { perioder } = tilTrygdetidstabell(vurdering([eksisterende19], [eksisterende]), {
      kapittel19: false,
      kapittel20: true,
    })
    expect(perioder.map(p => p.uuid)).toEqual(['a'])
  })
})

describe('tilVurderingPayload', () => {
  const opprinnelig = vurdering([eksisterende19], [eksisterende])
  const { perioder, koblinger } = tilTrygdetidstabell(opprinnelig, begge)

  it('gir samme vurdering tilbake når ingenting er endret', () => {
    const payload = tilVurderingPayload(perioder, koblinger, begge, opprinnelig)
    expect(payload.kapittel19.perioder).toEqual([eksisterende19])
    expect(payload.kapittel20.perioder).toEqual([eksisterende])
    expect(payload.lengde).toEqual({ ar: 22, mnd: 0, dager: 0 })
  })

  it('skriver endrede datoer til begge kapitler og nullstiller lengden', () => {
    const endret = oppdaterPeriode(perioder, 'a19', { tomDato: '2011-12-31' })
    const payload = tilVurderingPayload(endret, koblinger, begge, opprinnelig)
    expect(payload.kapittel19.perioder[0]).toEqual({ ...eksisterende19, tomDato: '2011-12-31', lengde: null })
    expect(payload.kapittel20.perioder[0]).toEqual({ ...eksisterende, tomDato: '2011-12-31', lengde: null })
    expect(payload.lengde).toBeNull()
  })

  it('legger nye rader til i begge kapitler med samme uuid', () => {
    const medNy = [...perioder, { ...nyPeriode('ny'), fomDato: '2020-01-01', tomDato: '2020-12-31' }]
    const payload = tilVurderingPayload(medNy, koblinger, begge, opprinnelig)
    expect(payload.kapittel19.perioder[1]).toMatchObject({ uuid: 'ny', state: 'LAGT_TIL', poengIInnAr: false })
    expect(payload.kapittel20.perioder[1]).toMatchObject({ uuid: 'ny', state: 'LAGT_TIL', fomDato: '2020-01-01' })
  })

  it('markerer fjernede perioder fra PEN som FJERNET og dropper fjernede nye perioder', () => {
    const ny19 = { ...nyKap19Periode('ny'), fomDato: '2020-01-01', tomDato: '2020-12-31' }
    const ny20 = { ...nyKap20Periode('ny'), fomDato: '2020-01-01', tomDato: '2020-12-31' }
    const medNy = vurdering([eksisterende19, ny19], [eksisterende, ny20])
    const tabell = tilTrygdetidstabell(medNy, begge)
    const fjernet = fjernPeriode(fjernPeriode(tabell.perioder, 'ny'), 'a19')
    const payload = tilVurderingPayload(fjernet, tabell.koblinger, begge, medNy)
    expect(payload.kapittel19.perioder).toEqual([{ ...eksisterende19, state: 'FJERNET' }])
    expect(payload.kapittel20.perioder).toEqual([{ ...eksisterende, state: 'FJERNET' }])
  })

  it('sender kapitler som ikke gjelder uendret', () => {
    const kun20 = { kapittel19: false, kapittel20: true }
    const tabell = tilTrygdetidstabell(opprinnelig, kun20)
    const payload = tilVurderingPayload(fjernPeriode(tabell.perioder, 'a'), tabell.koblinger, kun20, opprinnelig)
    expect(payload.kapittel19).toEqual(opprinnelig.kapittel19)
    expect(payload.kapittel20.perioder[0].state).toBe('FJERNET')
  })

  it('parser payload tilbake', () => {
    const payload = tilVurderingPayload(perioder, koblinger, begge, opprinnelig)
    expect(parseVurdering(JSON.stringify(payload))).toEqual(payload)
    expect(parseVurdering('ugyldig')).toBeNull()
    expect(parseVurdering(null)).toBeNull()
  })
})

describe('trygdetid-perioder', () => {
  it('nye perioder er lagt til av saksbehandler og mangler lengde', () => {
    expect(nyPeriode('ny-1')).toEqual({
      uuid: 'ny-1',
      fomDato: null,
      tomDato: null,
      grunnlagKildeCode: 'SAKSB',
      lengde: null,
    })
    expect(nyKap20Periode('ny-2')).not.toHaveProperty('poengIInnAr')
  })

  it('validerer påkrevde felter og datorekkefølge', () => {
    expect(validerPeriode(nyPeriode('ny-1'))).toEqual({
      fomDato: 'Fra og med må fylles ut',
      tomDato: 'Til og med må fylles ut',
    })
    expect(validerPeriode({ ...eksisterende, fomDato: '2011-01-01' })).toEqual({
      tomDato: 'Til og med kan ikke være før fra og med',
    })
    expect(validerPeriode({ ...nyKap20Periode('ny-1'), state: 'FJERNET' })).toEqual({})
    expect(harFeil([eksisterende])).toBe(false)
  })

  it('summerer lengde og hopper over fjernede perioder', () => {
    const fjernet: Kap20Periode = { ...eksisterende, uuid: 'b', state: 'FJERNET', lengde: null }
    const annen: Kap20Periode = { ...eksisterende, uuid: 'c', lengde: { ar: 1, mnd: 2, dager: 3 } }
    expect(totalLengde([eksisterende, fjernet, annen])).toEqual({ ar: 12, mnd: 2, dager: 3 })
    expect(totalLengde([eksisterende, nyKap20Periode('ny-1')])).toBeNull()
  })
})

describe('finnLagringsstatus', () => {
  const rad = { ...nyPeriode('a'), fomDato: '2000-01-01' }
  const lagret = signaturer([rad])
  const endret = { ...rad, tomDato: '2001-01-01' }
  const sendt = signaturer([endret])

  it('er lagret når raden er lik siste lagring', () => {
    expect(finnLagringsstatus(rad, { lagret, sendt: null, lagrer: false, feilet: false })).toBe('LAGRET')
  })

  it('er ikke lagret når raden er endret og ikke sendt', () => {
    expect(finnLagringsstatus(endret, { lagret, sendt: null, lagrer: false, feilet: false })).toBe('IKKE_LAGRET')
    expect(finnLagringsstatus(nyPeriode('ny'), { lagret, sendt: null, lagrer: false, feilet: false })).toBe(
      'IKKE_LAGRET',
    )
  })

  it('lagrer mens raden er sendt, og feiler når lagringen feilet', () => {
    expect(finnLagringsstatus(endret, { lagret, sendt, lagrer: true, feilet: false })).toBe('LAGRER')
    expect(finnLagringsstatus(endret, { lagret, sendt, lagrer: false, feilet: true })).toBe('FEILET')
  })
})
