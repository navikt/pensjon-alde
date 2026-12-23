import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('~/api/aktivitet-api', () => ({
  createAktivitetApi: vi.fn(),
}))

const { createAktivitetApi } = await import('~/api/aktivitet-api')
const { hentOpptjeningLoaderData, lagreOpptjeningVurdering } = await import('./opptjening-api.server')

function hentLoaderData() {
  return hentOpptjeningLoaderData({
    request: new Request('http://localhost/aktivitet'),
    behandlingId: '1',
    aktivitetId: '2',
  })
}

function lagre(payload: unknown) {
  const formData = new FormData()
  formData.set('payload', JSON.stringify(payload))
  formData.set('begrunnelse', ' Feil lønn ')
  const request = new Request('http://localhost/aktivitet', { method: 'POST', body: formData })
  return lagreOpptjeningVurdering({ request, behandlingId: '1', aktivitetId: '2' })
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
    const vurdering = {
      inntekterPerAr: [{ inntektAr: 2020, inntekterPgi: [], inntekterFilformat: [] }],
    }
    const meldinger = ['Inntektene ble avvist: Ugyldig beløp', 'En annen valideringsfeil']
    api.hentVurdering.mockResolvedValue({
      vurdering,
      begrunnelse: 'Feil lønn',
      validering: { feil: meldinger.map(melding => ({ felt: 'inntekterPerAr', melding })) },
    })

    expect(await hentLoaderData()).toMatchObject({
      vurdering,
      begrunnelse: 'Feil lønn',
      errors: { _server: meldinger },
      readOnly: false,
    })
  })

  it.each([null, { vurdering: null, validering: { feil: [] } }])(
    'viser ingen serverfeil når vurderingen mangler eller ingen valideringsfeil finnes',
    async vurderingRespons => {
      api.hentVurdering.mockResolvedValue(vurderingRespons)

      expect(await hentLoaderData()).toMatchObject({
        vurdering: null,
        errors: undefined,
        readOnly: false,
      })
    },
  )

  it('beholder read-only ved manglende rolletilgang', async () => {
    api.hentGrunnlagsdata.mockRejectedValue({ data: { status: 403, title: 'Forbidden' } })

    expect(await hentLoaderData()).toMatchObject({ grunnlag: {}, readOnly: true, errors: undefined })
    expect(api.hentVurdering).not.toHaveBeenCalled()
  })

  it('skjuler ikke tekniske feil ved henting av valideringsresultatet', async () => {
    const feil = new Error('Backend utilgjengelig')
    api.hentVurdering.mockRejectedValue(feil)

    await expect(hentLoaderData()).rejects.toBe(feil)
  })
})

describe('lagreOpptjeningVurdering for inntekt', () => {
  it('sender de berørte årene med begrunnelse', async () => {
    const payload = {
      inntekterPerAr: [{ inntektAr: 2020, inntekterPgi: [], inntekterFilformat: [] }],
    }

    const result = await lagre(payload)

    expect(api.lagreVurderingOgFortsett).toHaveBeenCalledWith({ ...payload, begrunnelse: 'Feil lønn' })
    expect(result).toBe(redirectResponse)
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
