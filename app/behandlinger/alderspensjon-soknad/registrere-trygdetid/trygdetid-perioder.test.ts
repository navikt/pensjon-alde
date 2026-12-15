import { describe, expect, it } from 'vitest'
import { beregnLengde } from './lengde'
import {
  finnLagringsstatus,
  fjernPeriode,
  harFeil,
  nyPeriode,
  nyPeriodeDto,
  oppdaterPeriode,
  parseVurdering,
  signaturer,
  tilTrygdetidstabell,
  tilVurderingPayload,
  validerPeriode,
} from './trygdetid-perioder'
import type { RegistrerTrygdetidVurdering, TrygdetidPeriodeDto } from './types'

const eksisterende: TrygdetidPeriodeDto = {
  uuid: 'a',
  trygdetidsgrunnlagId: 1,
  state: 'UENDRET',
  land: 'NOR',
  fomDato: '2000-01-01',
  tomDato: '2010-12-31',
  poengIInnAr: true,
  poengIUtAr: false,
  ikkeProRata: false,
  endretAv: 'Z999999',
  grunnlagKildeCode: 'PEN',
  versjon: 1,
}

function vurdering(perioder: TrygdetidPeriodeDto[]): RegistrerTrygdetidVurdering {
  return { perioder: { perioder } }
}

describe('tilTrygdetidstabell', () => {
  it('lager én rad per periode fra PEN', () => {
    expect(tilTrygdetidstabell(vurdering([eksisterende]).perioder)).toEqual([
      { uuid: 'a', fomDato: '2000-01-01', tomDato: '2010-12-31', grunnlagKildeCode: 'PEN' },
    ])
  })

  it('viser ikke fjernede perioder', () => {
    const ny = { ...nyPeriodeDto('ny'), fomDato: '2020-01-01' }
    const rader = tilTrygdetidstabell(vurdering([{ ...eksisterende, state: 'FJERNET' }, ny]).perioder)
    expect(rader.map(p => p.uuid)).toEqual(['ny'])
  })
})

describe('tilVurderingPayload', () => {
  const opprinnelig = vurdering([eksisterende])
  const rader = tilTrygdetidstabell(opprinnelig.perioder)

  it('gir samme perioder tilbake når ingenting er endret', () => {
    expect(tilVurderingPayload(rader, opprinnelig).perioder.perioder).toEqual([eksisterende])
  })

  it('sender bare feltene PEN kjenner', () => {
    const payload = tilVurderingPayload(rader, opprinnelig)
    expect(Object.keys(payload).sort()).toEqual(['begrunnelse', 'perioder'])
    expect(Object.keys(payload.perioder)).toEqual(['perioder'])
    expect(Object.keys(payload.perioder.perioder[0]).sort()).toEqual(Object.keys(eksisterende).sort())
  })

  it('skriver endrede datoer til perioden med samme uuid og beholder resten', () => {
    const endret = oppdaterPeriode(rader, 'a', { tomDato: '2011-12-31' })
    expect(tilVurderingPayload(endret, opprinnelig).perioder.perioder).toEqual([
      { ...eksisterende, tomDato: '2011-12-31' },
    ])
  })

  it('legger til nye rader med verdiene PEN krever', () => {
    const medNy = [...rader, { ...nyPeriode('ny'), fomDato: '2020-01-01', tomDato: '2020-12-31' }]
    expect(tilVurderingPayload(medNy, opprinnelig).perioder.perioder[1]).toEqual({
      ...nyPeriodeDto('ny'),
      fomDato: '2020-01-01',
      tomDato: '2020-12-31',
    })
  })

  it('markerer fjernede perioder fra PEN som FJERNET og dropper fjernede nye perioder', () => {
    const medNy = vurdering([eksisterende, { ...nyPeriodeDto('ny'), fomDato: '2020-01-01', tomDato: '2020-12-31' }])
    const fjernet = fjernPeriode(fjernPeriode(tilTrygdetidstabell(medNy.perioder), 'ny'), 'a')
    expect(tilVurderingPayload(fjernet, medNy).perioder.perioder).toEqual([{ ...eksisterende, state: 'FJERNET' }])
  })

  it('beholder perioder som allerede er fjernet', () => {
    const medFjernet = vurdering([{ ...eksisterende, state: 'FJERNET' }])
    expect(tilVurderingPayload([], medFjernet).perioder.perioder).toEqual([{ ...eksisterende, state: 'FJERNET' }])
  })

  it('parser payload tilbake', () => {
    const payload = tilVurderingPayload(rader, opprinnelig)
    expect(parseVurdering(JSON.stringify(payload))).toEqual(payload)
    expect(parseVurdering(JSON.stringify({ kapittel19: { perioder: [] } }))).toBeNull()
    expect(parseVurdering('ugyldig')).toBeNull()
    expect(parseVurdering(null)).toBeNull()
  })

  it('tar med begrunnelsen, og beholder den opprinnelige når den ikke er endret', () => {
    const medTekster = { ...opprinnelig, begrunnelse: 'Gammel begrunnelse', tekstIBrev: 'Gammel brevtekst' }
    expect(tilVurderingPayload(rader, medTekster).begrunnelse).toBe('Gammel begrunnelse')
    const payload = tilVurderingPayload(rader, medTekster, { begrunnelse: '' })
    expect(payload.begrunnelse).toBe('')
    expect(parseVurdering(JSON.stringify(payload))).toEqual(payload)
  })

  it('sender ikke tekst i brev, siden PEN ikke kjenner feltet ennå', () => {
    const payload = tilVurderingPayload(rader, opprinnelig, { tekstIBrev: 'Ny brevtekst' })
    expect(payload).not.toHaveProperty('tekstIBrev')
    expect(parseVurdering(JSON.stringify({ ...payload, tekstIBrev: 'x' }))).not.toHaveProperty('tekstIBrev')
  })
})

describe('trygdetid-perioder', () => {
  it('nye perioder er lagt til av saksbehandler', () => {
    expect(nyPeriode('ny-1')).toEqual({ uuid: 'ny-1', fomDato: null, tomDato: null, grunnlagKildeCode: 'SAKSB' })
    expect(nyPeriodeDto('ny-2')).toMatchObject({ state: 'LAGT_TIL', land: 'NOR', ikkeProRata: false })
  })

  it('validerer påkrevde felter og datorekkefølge', () => {
    expect(validerPeriode(nyPeriode('ny-1'))).toEqual({
      fomDato: 'Fra og med må fylles ut',
      tomDato: 'Til og med må fylles ut',
    })
    expect(validerPeriode({ ...eksisterende, fomDato: '2011-01-01' })).toEqual({
      tomDato: 'Til og med kan ikke være før fra og med',
    })
    expect(validerPeriode({ ...nyPeriodeDto('ny-1'), state: 'FJERNET' })).toEqual({})
    expect(harFeil([eksisterende])).toBe(false)
  })
})

describe('beregnLengde', () => {
  it('regner lengden fra datoene, slik PEN gjør', () => {
    expect(beregnLengde('2000-01-01', '2010-12-31')).toEqual({ ar: 11, mnd: 0, dager: 0 })
    expect(beregnLengde('2000-01-15', '2000-03-14')).toEqual({ ar: 0, mnd: 2, dager: 0 })
  })

  it('gir null når en dato mangler eller er ugyldig', () => {
    expect(beregnLengde(null, '2010-12-31')).toBeNull()
    expect(beregnLengde('2011-01-01', '2010-12-31')).toBeNull()
    expect(beregnLengde('2000-01', '2010-12-31')).toBeNull()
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
