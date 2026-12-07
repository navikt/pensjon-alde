import { describe, expect, it } from 'vitest'
import {
  angreFjernPeriode,
  finnPeriodeStatus,
  fjernPeriode,
  harFeil,
  nyKap19Periode,
  nyKap20Periode,
  oppdaterPeriode,
  parseVurdering,
  tilVurderingPayload,
  totalLengde,
  validerPeriode,
} from './trygdetid-perioder'
import type { Kap20Periode } from './types'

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

describe('trygdetid-perioder', () => {
  it('oppdaterer kun riktig rad', () => {
    const perioder = [eksisterende, nyKap20Periode('ny-1')]
    const oppdatert = oppdaterPeriode(perioder, 'ny-1', { fomDato: '2020-01-01' })
    expect(oppdatert[0].fomDato).toBe('2000-01-01')
    expect(oppdatert[1].fomDato).toBe('2020-01-01')
  })

  it('nye perioder gjelder Norge, er lagt til av saksbehandler og mangler lengde', () => {
    const ny = nyKap19Periode('ny-1')
    expect(ny).toMatchObject({ uuid: 'ny-1', land: 'NOR', state: 'LAGT_TIL', grunnlagKildeCode: 'SAKSB', lengde: null })
    expect(nyKap20Periode('ny-2')).not.toHaveProperty('poengIInnAr')
  })

  it('fjerner nye rader helt og markerer eksisterende som FJERNET', () => {
    const perioder = [eksisterende, nyKap20Periode('ny-1')]
    const etterFjerning = fjernPeriode(fjernPeriode(perioder, 'ny-1'), 'a')
    expect(etterFjerning).toHaveLength(1)
    expect(etterFjerning[0].state).toBe('FJERNET')
    expect(angreFjernPeriode(etterFjerning, 'a')[0].state).toBe('UENDRET')
  })

  it('finner status for perioder', () => {
    expect(finnPeriodeStatus(eksisterende, eksisterende)).toBe('UENDRET')
    expect(finnPeriodeStatus({ ...eksisterende, tomDato: '2011-12-31' }, eksisterende)).toBe('ENDRET')
    expect(finnPeriodeStatus(nyKap19Periode('ny-1'), undefined)).toBe('LAGT_TIL')
  })

  it('validerer påkrevde felter og datorekkefølge', () => {
    expect(validerPeriode(nyKap20Periode('ny-1'))).toEqual({
      fomDato: 'Fra og med må fylles ut',
      tomDato: 'Til og med må fylles ut',
    })
    expect(validerPeriode({ ...eksisterende, fomDato: '2011-01-01' })).toEqual({
      tomDato: 'Til og med kan ikke være før fra og med',
    })
    expect(validerPeriode({ ...nyKap20Periode('ny-1'), state: 'FJERNET' })).toEqual({})
    expect(harFeil([eksisterende])).toBe(false)
  })

  it('lager payload og parser den tilbake', () => {
    const payload = tilVurderingPayload([], [eksisterende])
    expect(payload.kapittel20.perioder[0]).toEqual(eksisterende)
    expect(payload.kapittel20.lengde).toEqual({ ar: 11, mnd: 0, dager: 0 })
    expect(payload.lengde).toEqual({ ar: 11, mnd: 0, dager: 0 })
    expect(parseVurdering(JSON.stringify(payload))).toEqual(payload)
    expect(parseVurdering('ugyldig')).toBeNull()
    expect(parseVurdering(null)).toBeNull()
  })

  it('godtar vurdering uten lengde', () => {
    const payload = tilVurderingPayload([], [nyKap20Periode('ny-1')])
    expect(payload.lengde).toBeNull()
    expect(parseVurdering(JSON.stringify(payload))).toEqual(payload)
  })

  it('summerer lengde og hopper over fjernede perioder', () => {
    const fjernet: Kap20Periode = { ...eksisterende, uuid: 'b', state: 'FJERNET', lengde: null }
    const annen: Kap20Periode = { ...eksisterende, uuid: 'c', lengde: { ar: 1, mnd: 2, dager: 3 } }
    expect(totalLengde([eksisterende, fjernet, annen])).toEqual({ ar: 12, mnd: 2, dager: 3 })
  })

  it('gir ingen total lengde når en aktiv periode mangler lengde', () => {
    expect(totalLengde([eksisterende, nyKap20Periode('ny-1')])).toBeNull()
  })
})
