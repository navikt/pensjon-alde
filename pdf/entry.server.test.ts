import { describe, expect, it } from 'vitest'
import { MissingComponentError, type PdfInput, renderAttestering } from './entry.server'
import samplePayload from './sample-payload.json'

const input = samplePayload as unknown as PdfInput

describe('renderAttestering', () => {
  it('viser vurderingen, begrunnelsen og saksbehandleren for hver aktivitet', () => {
    const html = renderAttestering(input, '')

    expect(html).toContain('Bekreftet samboerskap fra 2020-06-01')
    expect(html).toContain('Kari Nordmann (Z999999)')
    expect(html).toContain('name="samboerType" checked="" value="SAMBOER_3_2"')
  })

  it('hopper over aktiviteter uten vurdering', () => {
    const [vurdert, ...rest] = input.aktiviteter
    const html = renderAttestering({ ...input, aktiviteter: [{ ...vurdert, vurdering: null }, ...rest] }, '')

    expect(html).not.toContain(`(${vurdert.vurdertAvBrukerId})`)
    expect(html).toContain('Kari Nordmann (Z999999)')
  })

  it('krever ikke komponent for aktiviteter uten vurdering', () => {
    const [vurdert, ...rest] = input.aktiviteter
    const uvurdert = { ...vurdert, handlerName: 'finnes-ikke', vurdering: null }

    expect(() => renderAttestering({ ...input, aktiviteter: [uvurdert, ...rest] }, '')).not.toThrow()
    expect(() =>
      renderAttestering({ ...input, aktiviteter: [{ ...uvurdert, vurdering: vurdert.vurdering }, ...rest] }, ''),
    ).toThrow(MissingComponentError)
  })
})
