import { data } from 'react-router'
import { createAktivitetApi } from '~/api/aktivitet-api'
import { isApiError } from '~/api/error.types'
import type { ActionErrors, OppdaterOpptjeningVurdering } from './opptjening.types'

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

export async function lagreOpptjeningVurdering({ request, url, behandlingId, aktivitetId }: AktivitetRef) {
  const api = createAktivitetApi({ request, url, behandlingId, aktivitetId })

  const formData = await request.formData()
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

  if (!erVurderingMedSletting(payload)) {
    return data({ errors: { _form: 'Ingen endringer er registrert' } as ActionErrors }, { status: 400 })
  }

  try {
    return await api.lagreVurderingOgFortsett({ data: { omsorgTilSletting: payload.omsorgTilSletting }, begrunnelse })
  } catch (error) {
    if (isApiError(error)) {
      if (error.data.status === 400) {
        const meldinger = error.data.violations?.length
          ? error.data.violations
          : [error.data.message ?? 'POPP-validering feilet']
        return data({ errors: { _server: meldinger } as ActionErrors }, { status: 400 })
      }
      if (error.data.status === 403) {
        throw error
      }
    }
    return data({ errors: { _server: ['Det oppstod en feil ved lagring'] } as ActionErrors }, { status: 500 })
  }
}
