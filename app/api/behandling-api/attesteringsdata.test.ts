import { describe, expect, it } from 'vitest'
import { erVurdert, vurderingFraAttesteringsdata } from './attesteringsdata'

const metadata = {
  vurdertTidspunkt: '2026-11-03T09:20:00',
  vurdertAvBrukerId: 'A123456',
  vurdertAvBrukerNavn: 'Ola Nordmann',
}

describe('vurderingFraAttesteringsdata', () => {
  it('samler vurderingen og metadataen', () => {
    expect(vurderingFraAttesteringsdata({ ...metadata, vurdering: '{"a":1}', begrunnelse: 'Notat' })).toEqual({
      ...metadata,
      vurdering: { a: 1 },
      begrunnelse: 'Notat',
      validering: null,
    })
  })

  it('tåler vurderinger som allerede er parset (PDF-input)', () => {
    expect(vurderingFraAttesteringsdata({ ...metadata, vurdering: { a: 1 } }).vurdering).toEqual({ a: 1 })
  })

  it('kaster når aktiviteten ikke har noen vurdering', () => {
    expect(() => vurderingFraAttesteringsdata({ ...metadata, vurdering: null })).toThrow()
    expect(() => vurderingFraAttesteringsdata({ ...metadata, vurdering: '' })).toThrow()
  })
})

describe('erVurdert', () => {
  it('krever både vurdering og saksbehandler', () => {
    expect(erVurdert({ ...metadata, vurdering: '{"a":1}' })).toBe(true)
    expect(erVurdert({ ...metadata, vurdering: { a: 1 } })).toBe(true)
    expect(erVurdert({ ...metadata, vurdering: null })).toBe(false)
    expect(erVurdert({ ...metadata, vurdering: '' })).toBe(false)
    expect(erVurdert({ ...metadata, vurdertAvBrukerId: '', vurdering: '{"a":1}' })).toBe(false)
  })
})
