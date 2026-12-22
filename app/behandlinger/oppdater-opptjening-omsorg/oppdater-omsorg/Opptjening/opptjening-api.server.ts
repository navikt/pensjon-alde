import { data } from 'react-router'
import { createAktivitetApi } from '~/api/aktivitet-api'
import { isApiError } from '~/api/error.types'
import type { ActionErrors, OppdaterOpptjeningGrunnlag, OppdaterOpptjeningVurdering } from './opptjening.types'
import { opptjeningstyperFraGrunnlag } from './opptjeningstyper.utils'

const MANGLER_ROLLE = 'Mangler rolle tilgang. Kun saksbehandlere med tilleggsrolle «Spesial PGI» kan lagre endringer.'

function erVurderingMedSletting(payload: unknown): payload is OppdaterOpptjeningVurdering {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return false
  }
  const { omsorgTilSletting } = payload as Partial<OppdaterOpptjeningVurdering>
  return Array.isArray(omsorgTilSletting) && omsorgTilSletting.length > 0
}

interface AktivitetRef {
  request: Request
  url: URL
  behandlingId?: string
  aktivitetId?: string
}

export async function hentOpptjeningLoaderData({ request, url, behandlingId, aktivitetId }: AktivitetRef) {
  const api = createAktivitetApi({ request, url, behandlingId, aktivitetId })

  const hentGrunnlag = async (): Promise<{ grunnlag: OppdaterOpptjeningGrunnlag; manglerTilgang: boolean }> => {
    try {
      return { grunnlag: (await api.hentGrunnlagsdata<OppdaterOpptjeningGrunnlag>()) ?? {}, manglerTilgang: false }
    } catch (error) {
      if (isApiError(error) && error.data.status === 403) return { grunnlag: {}, manglerTilgang: true }
      throw error
    }
  }

  const [{ grunnlag, manglerTilgang }, vurdering] = await Promise.all([
    hentGrunnlag(),
    api.hentVurdering<OppdaterOpptjeningVurdering>(),
  ])
  const opptjeningstyper = opptjeningstyperFraGrunnlag(grunnlag)

  return { grunnlag, vurdering, opptjeningstyper, manglerTilgang }
}

export async function lagreOpptjeningVurdering({ request, url, behandlingId, aktivitetId }: AktivitetRef) {
  const api = createAktivitetApi({ request, url, behandlingId, aktivitetId })

  const formData = await request.formData()
  const sakIdRaw = formData.get('sakId')
  const payloadRaw = formData.get('payload')
  const begrunnelse = formData.get('begrunnelse')?.toString().trim()

  if (typeof payloadRaw !== 'string' || payloadRaw.length === 0) {
    return data({ errors: { _form: 'Mangler skjemadata' } as ActionErrors }, { status: 400 })
  }

  let payload: unknown

  try {
    payload = JSON.parse(payloadRaw)
  } catch {
    return data({ errors: { _form: 'Ugyldig skjemadata' } as ActionErrors }, { status: 400 })
  }

  if (typeof sakIdRaw !== 'string' || sakIdRaw.trim() === '') {
    return data({ errors: { _form: 'Mangler sakId' } as ActionErrors }, { status: 400 })
  }

  const sakId = Number(sakIdRaw)
  if (!Number.isInteger(sakId)) {
    return data({ errors: { _form: 'Ugyldig sakId' } as ActionErrors }, { status: 400 })
  }

  if (!erVurderingMedSletting(payload)) {
    return data({ errors: { _form: 'Ingen endringer er registrert' } as ActionErrors }, { status: 400 })
  }

  const vurdering: OppdaterOpptjeningVurdering = {
    ...payload,
    sakId,
  }

  try {
    return await api.lagreVurderingOgFortsett({ data: vurdering, begrunnelse })
  } catch (error) {
    if (isApiError(error)) {
      if (error.data.status === 400) {
        const meldinger = error.data.violations?.length
          ? error.data.violations
          : [error.data.message ?? 'POPP-validering feilet']
        return data({ errors: { _server: meldinger } as ActionErrors }, { status: 400 })
      }
      if (error.data.status === 403) {
        return data({ errors: { _server: [MANGLER_ROLLE] } as ActionErrors }, { status: 403 })
      }
    }
    return data({ errors: { _server: ['Det oppstod en feil ved lagring'] } as ActionErrors }, { status: 500 })
  }
}
