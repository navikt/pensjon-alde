import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('~/api/aktivitet-api', () => ({
  createAktivitetApi: vi.fn(),
}))

const { createAktivitetApi } = await import('~/api/aktivitet-api')
const { hentOpptjeningLoaderData, lagreOpptjeningVurdering } = await import('./opptjening-api.server')
const url = new URL('http://localhost/aktivitet')
const tilgangsfeil = { data: { status: 403, title: 'Forbidden' } }
const payload = {
  inntekterPerAr: [{ inntektAr: 2020, inntekterPgi: [], inntekterFilformat: [] }],
}

function hentLoaderData() {
  return hentOpptjeningLoaderData({
    request: new Request('http://localhost/aktivitet.data'),
    url,
    behandlingId: '1',
    aktivitetId: '2',
  })
}

function lagre(payload: unknown) {
  const formData = new FormData()
  formData.set('payload', JSON.stringify(payload))
  formData.set('begrunnelse', ' Feil lønn ')
  const request = new Request('http://localhost/aktivitet.data', { method: 'POST', body: formData })
  return lagreOpptjeningVurdering({ request, url, behandlingId: '1', aktivitetId: '2' })
}

const redirectResponse = new Response(null, { status: 302, headers: { Location: '/aktivitet?forrigeKjoring=abc' } })
const api = {
  lagreVurderingOgFortsett: vi.fn(),
  hentGrunnlagsdata: vi.fn(),
  hentVurdering: vi.fn(),
}

beforeEach(() => {
  vi.resetAllMocks()
  api.lagreVurderingOgFortsett.mockResolvedValue(redirectResponse)
  api.hentGrunnlagsdata.mockResolvedValue({})
  api.hentVurdering.mockResolvedValue(null)
  vi.mocked(createAktivitetApi).mockReturnValue(api as never)
})

describe('hentOpptjeningLoaderData for inntekt', () => {
  it('henter avvist vurdering, begrunnelse og feil etter asynkron POPP-validering', async () => {
    const meldinger = ['Inntektene ble avvist: Ugyldig beløp', 'En annen valideringsfeil']
    const vurdering = {
      vurdering: payload,
      begrunnelse: 'Feil lønn',
      validering: { feil: meldinger.map(melding => ({ felt: 'inntekterPerAr', melding })) },
      vurdertTidspunkt: null,
      vurdertAvBrukerId: null,
      vurdertAvBrukerNavn: null,
    }
    api.hentVurdering.mockResolvedValue(vurdering)

    expect(await hentLoaderData()).toMatchObject({
      vurdering,
      errors: { _server: meldinger },
    })
  })

  it('viser ingen serverfeil når vurderingen mangler', async () => {
    expect(await hentLoaderData()).toMatchObject({ vurdering: null, errors: undefined })
  })

  it('lar aktivitetsruta håndtere manglende rolletilgang', async () => {
    api.hentGrunnlagsdata.mockRejectedValue(tilgangsfeil)
    await expect(hentLoaderData()).rejects.toBe(tilgangsfeil)
  })

  it('skjuler ikke tekniske feil ved henting av valideringsresultatet', async () => {
    const feil = new Error('Backend utilgjengelig')
    api.hentVurdering.mockRejectedValue(feil)

    await expect(hentLoaderData()).rejects.toBe(feil)
  })
})

describe('lagreOpptjeningVurdering for inntekt', () => {
  it('sender de berørte årene og begrunnelsen separat og bruker normalisert URL', async () => {
    const result = await lagre(payload)

    expect(createAktivitetApi).toHaveBeenCalledWith(expect.objectContaining({ url }))
    expect(api.lagreVurderingOgFortsett).toHaveBeenCalledWith({ data: payload, begrunnelse: 'Feil lønn' })
    expect(result).toBe(redirectResponse)
  })

  it('lar aktivitetsruta håndtere manglende rolletilgang ved lagring', async () => {
    api.lagreVurderingOgFortsett.mockRejectedValue(tilgangsfeil)
    await expect(lagre(payload)).rejects.toBe(tilgangsfeil)
  })

  it.each([
    ['ingen berørte år', { inntekterPerAr: [] }],
    ['omsorg-payload', { omsorgTilSletting: [{ ar: 2020, omsorgType: 'OBU6' }] }],
  ])('lagrer ikke når payload har %s', async (_beskrivelse, payload) => {
    const result = await lagre(payload)

    expect(result).toMatchObject({ data: { errors: { _form: 'Ingen endringer er registrert' } } })
    expect(api.lagreVurderingOgFortsett).not.toHaveBeenCalled()
  })
})
