import { describe, expect, it } from 'vitest'
import { lagLandnavn } from './landnavn'

describe('lagLandnavn', () => {
  const landnavn = lagLandnavn({ SWE: 'Sverige', ATF: 'De franske territoriene i sør' })

  it('slår opp landnavn fra kodeverket', () => {
    expect(landnavn('SWE')).toBe('Sverige')
  })

  it('fjerner versjonssuffiks fra PENs LandKode', () => {
    expect(landnavn('ATF_V1')).toBe('De franske territoriene i sør')
  })

  it('returnerer koden når den ikke finnes i kodeverket', () => {
    expect(landnavn('ABC')).toBe('ABC')
  })

  it('returnerer null når koden mangler', () => {
    expect(landnavn(null)).toBeNull()
  })

  it('skriver navn fra kodeverket med vanlige store og små bokstaver', () => {
    const fraKodeverk = lagLandnavn({ BIH: 'BOSNIA-HERCEGOVINA', TTO: 'TRINIDAD OG TOBAGO', USA: 'USA' })
    expect(fraKodeverk('BIH')).toBe('Bosnia-Hercegovina')
    expect(fraKodeverk('TTO')).toBe('Trinidad og Tobago')
    expect(fraKodeverk('USA')).toBe('USA')
  })

  it('endrer ikke koden når den ikke finnes i kodeverket', () => {
    expect(lagLandnavn({})('XUK')).toBe('XUK')
  })

  it('viser kodene når kodeverket ikke kunne hentes', () => {
    expect(lagLandnavn(null)('SWE')).toBe('SWE')
  })
})
