import { beforeEach, describe, expect, it, vi } from 'vitest'

const fetch = vi.fn()

vi.mock('~/utils/env.server', () => ({ env: { penUrl: 'http://pen' } }))
vi.mock('../api-client', () => ({ fetcher: () => fetch }))

const { createAktivitetApi } = await import('./index')

describe('lagreVurderingOgFortsett', () => {
  beforeEach(() => {
    fetch.mockReset().mockResolvedValue({ kjoringUuidForVurdering: 'før-lagring' })
  })

  it('blir på aktiviteten med siste kjøring før lagringen fra PEN', async () => {
    const api = createAktivitetApi({
      request: new Request('http://localhost/behandling/1/aktivitet/2/alderspensjon-soknad/vurder-samboer?index'),
      behandlingId: '1',
      aktivitetId: '2',
    })

    const response = await api.lagreVurderingOgFortsett({ vurdering: 'ok' })

    expect(fetch).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledWith('/vurdering', expect.objectContaining({ method: 'POST' }))
    expect(response.headers.get('Location')).toBe(
      '/behandling/1/aktivitet/2/alderspensjon-soknad/vurder-samboer?forrigeKjoring=f%C3%B8r-lagring',
    )
  })

  it('fjerner .data fra single fetch-forespørselen', async () => {
    const api = createAktivitetApi({
      request: new Request('http://localhost/behandling/1/aktivitet/2/alderspensjon-soknad/varig-adskilt.data'),
      behandlingId: '1',
      aktivitetId: '2',
    })

    const response = await api.lagreVurderingOgFortsett({ vurdering: 'ok' })

    expect(response.headers.get('Location')).toBe(
      '/behandling/1/aktivitet/2/alderspensjon-soknad/varig-adskilt?forrigeKjoring=f%C3%B8r-lagring',
    )
  })

  it('redirecter ikke når lagring feiler', async () => {
    fetch.mockRejectedValue(new Error('feil'))
    const api = createAktivitetApi({ request: new Request('http://localhost'), behandlingId: '1', aktivitetId: '2' })

    await expect(api.lagreVurderingOgFortsett({})).rejects.toThrow('feil')
  })
})

describe('hentVurdering', () => {
  const respons = {
    vurdering: { vurdertSivilstand: 'LEVER_ADSKILT' },
    begrunnelse: 'Ulik adresse',
    vurdertTidspunkt: '2026-11-03T09:20:00',
    validering: { feil: [{ melding: 'Ugyldig dato', felt: 'fom' }] },
  }
  const api = () =>
    createAktivitetApi({ request: new Request('http://localhost/'), behandlingId: '1', aktivitetId: '2' })

  beforeEach(() => {
    fetch.mockReset().mockResolvedValue(respons)
  })

  it('pakker ut vurderingen og tar med begrunnelse, validering og vurdertTidspunkt', async () => {
    expect(await api().hentVurdering()).toEqual({
      vurdertSivilstand: 'LEVER_ADSKILT',
      begrunnelse: 'Ulik adresse',
      validering: { feil: [{ melding: 'Ugyldig dato', felt: 'fom' }] },
      vurdertTidspunkt: '2026-11-03T09:20:00',
    })
  })

  it('gir null for metadata som mangler i svaret', async () => {
    fetch.mockResolvedValue({ vurdering: { vurdertSivilstand: 'LEVER_ADSKILT' } })
    expect(await api().hentVurdering()).toEqual({
      vurdertSivilstand: 'LEVER_ADSKILT',
      begrunnelse: null,
      validering: null,
      vurdertTidspunkt: null,
    })
  })

  it('gir null når vurderingen ikke finnes', async () => {
    fetch.mockResolvedValue({ vurdering: null, begrunnelse: null })
    expect(await api().hentVurdering()).toBeNull()
    fetch.mockRejectedValue({ data: { status: 404, title: 'Not Found' } })
    expect(await api().hentVurdering()).toBeNull()
  })
})
