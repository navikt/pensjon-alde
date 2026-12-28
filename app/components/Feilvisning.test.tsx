import { describe, expect, it } from 'vitest'
import { tolkFeil } from './Feilvisning'

describe('tolkFeil', () => {
  it('henter status, traceId og detail fra problem+json', () => {
    const feil = { status: 403, data: { traceId: 'abc', problemDetails: { status: 403, detail: 'Mangler tilgang' } } }
    expect(tolkFeil(feil)).toEqual({
      status: 403,
      traceId: 'abc',
      detail: 'Mangler tilgang',
      details: 'Mangler tilgang',
    })
  })

  it('bruker ikke message som detail når svaret ikke er problem+json', () => {
    const feil = { status: 403, data: { message: '{"error":"Forbidden"}' } }
    expect(tolkFeil(feil).detail).toBeUndefined()
  })

  it('gir norsk tekst for 404 uten problem+json', () => {
    expect(tolkFeil({ status: 404, data: {} }).details).toBe('Fant ikke siden.')
  })

  it('viser feilmeldingen bare i utvikling', () => {
    expect(tolkFeil(new Error('Aktivitet 2 mangler grunnlagsdata'), true).details).toBe(
      'Aktivitet 2 mangler grunnlagsdata',
    )
    expect(tolkFeil(new Error('Aktivitet 2 mangler grunnlagsdata'), false).details).toBe('En uventet feil oppsto')
  })
})
