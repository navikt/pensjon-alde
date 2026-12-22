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
      url: new URL('http://localhost/behandling/1/aktivitet/2/alderspensjon-soknad/vurder-samboer'),
      behandlingId: '1',
      aktivitetId: '2',
    })

    const response = await api.lagreVurderingOgFortsett({ data: { vurdering: 'ok' } })

    expect(fetch).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledWith('/vurdering', expect.objectContaining({ method: 'POST' }))
    expect(response.headers.get('Location')).toBe(
      '/behandling/1/aktivitet/2/alderspensjon-soknad/vurder-samboer?forrigeKjoring=f%C3%B8r-lagring',
    )
  })

  it('redirecter til den normaliserte url-en, ikke request.url med .data', async () => {
    const api = createAktivitetApi({
      request: new Request('http://localhost/behandling/1/aktivitet/2/alderspensjon-soknad/varig-adskilt.data'),
      url: new URL('http://localhost/behandling/1/aktivitet/2/alderspensjon-soknad/varig-adskilt'),
      behandlingId: '1',
      aktivitetId: '2',
    })

    const response = await api.lagreVurderingOgFortsett({ data: { vurdering: 'ok' } })

    expect(response.headers.get('Location')).toBe(
      '/behandling/1/aktivitet/2/alderspensjon-soknad/varig-adskilt?forrigeKjoring=f%C3%B8r-lagring',
    )
  })

  it('redirecter ikke når lagring feiler', async () => {
    fetch.mockRejectedValue(new Error('feil'))
    const api = createAktivitetApi({
      request: new Request('http://localhost'),
      url: new URL('http://localhost'),
      behandlingId: '1',
      aktivitetId: '2',
    })

    await expect(api.lagreVurderingOgFortsett({ data: {} })).rejects.toThrow('feil')
  })
})

describe('hentVurdering', () => {
  const api = () =>
    createAktivitetApi({
      request: new Request('http://localhost/'),
      url: new URL('http://localhost/'),
      behandlingId: '1',
      aktivitetId: '2',
    })

  const metadata = {
    begrunnelse: 'Ulik adresse',
    validering: null,
    vurdertTidspunkt: '2026-11-03T09:20:00',
    vurdertAvBrukerId: 'A123456',
    vurdertAvBrukerNavn: 'Ola Nordmann',
  }

  it('gir vurderingen fra PEN som data, med metadataen ved siden av', async () => {
    fetch.mockReset().mockResolvedValue({ ...metadata, vurdering: { vurdertSivilstand: 'LEVER_ADSKILT' } })
    expect(await api().hentVurdering()).toEqual({ ...metadata, vurdering: { vurdertSivilstand: 'LEVER_ADSKILT' } })
  })

  it('gir null når aktiviteten ikke har noen vurdering ennå', async () => {
    fetch.mockReset().mockResolvedValue({ ...metadata, vurdering: null })
    expect(await api().hentVurdering()).toBeNull()
    fetch.mockReset().mockRejectedValue({ data: { status: 404, title: 'Not Found' } })
    expect(await api().hentVurdering()).toBeNull()
    fetch.mockReset().mockResolvedValue(undefined)
    expect(await api().hentVurdering()).toBeNull()
  })

  it('kaster andre feil videre', async () => {
    fetch.mockReset().mockRejectedValue({ data: { status: 500, title: 'Server Error' } })
    await expect(api().hentVurdering()).rejects.toEqual({ data: { status: 500, title: 'Server Error' } })
  })
})

describe('lagreVurdering', () => {
  const api = () =>
    createAktivitetApi({
      request: new Request('http://localhost/'),
      url: new URL('http://localhost/'),
      behandlingId: '1',
      aktivitetId: '2',
    })

  beforeEach(() => {
    fetch.mockReset().mockResolvedValue({ kjoringUuidForVurdering: null })
  })

  const body = () => JSON.parse(fetch.mock.calls[0][1].body)

  it('sender data og begrunnelse hver for seg', async () => {
    await api().lagreVurdering({ data: { begrunnelse: 'del av vurderingen' }, begrunnelse: 'Notat' })
    expect(body()).toEqual({ data: { begrunnelse: 'del av vurderingen' }, begrunnelse: 'Notat' })
  })

  it('sender tom begrunnelse som null', async () => {
    await api().lagreVurdering({ data: { a: 1 }, begrunnelse: '' })
    expect(body()).toEqual({ data: { a: 1 }, begrunnelse: null })
  })
})

describe('grunnlagsdata', () => {
  const api = () =>
    createAktivitetApi({
      request: new Request('http://localhost/'),
      url: new URL('http://localhost/'),
      behandlingId: '1',
      aktivitetId: '2',
    })

  it('hentGrunnlagsdata gir null når PEN svarer uten innhold', async () => {
    fetch.mockReset().mockResolvedValue(undefined)
    expect(await api().hentGrunnlagsdata()).toBeNull()
  })

  it('krevGrunnlagsdata gir grunnlaget', async () => {
    fetch.mockReset().mockResolvedValue({ a: 1 })
    expect(await api().krevGrunnlagsdata()).toEqual({ a: 1 })
  })

  it('krevGrunnlagsdata kaster når PEN svarer uten innhold', async () => {
    fetch.mockReset().mockResolvedValue(undefined)
    await expect(api().krevGrunnlagsdata()).rejects.toThrow('Aktivitet 2 mangler grunnlagsdata')
  })
})
