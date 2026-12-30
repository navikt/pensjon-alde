import { data } from 'react-router'
import { createAktivitetApi } from '~/api/aktivitet-api'
import { isApiError } from '~/api/error.types'
import type { OppdaterInntektAktivitet } from './inntekt.types'
import { harInntektEndringer } from './inntekt.utils'
import type { ActionErrors } from './opptjening.types'

interface AktivitetRef {
  request: Request
  url: URL
  behandlingId?: string
  aktivitetId?: string
}

export async function hentOpptjeningLoaderData({ request, url, behandlingId, aktivitetId }: AktivitetRef) {
  const api = createAktivitetApi<OppdaterInntektAktivitet>({ request, url, behandlingId, aktivitetId })
  const [grunnlag, vurdering] = await Promise.all([api.hentGrunnlagsdata(), api.hentVurdering()])
  const meldinger = vurdering?.validering?.feil.map(feil => feil.melding) ?? []
  const errors: ActionErrors | undefined = meldinger.length > 0 ? { _server: meldinger } : undefined

  return { grunnlag, vurdering, errors }
}

export async function lagreOpptjeningVurdering({ request, url, behandlingId, aktivitetId }: AktivitetRef) {
  const api = createAktivitetApi<OppdaterInntektAktivitet>({ request, url, behandlingId, aktivitetId })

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

  if (!harInntektEndringer(payload)) {
    return data({ errors: { _form: 'Ingen endringer er registrert' } as ActionErrors }, { status: 400 })
  }

  try {
    return await api.lagreVurderingOgFortsett({ data: payload, begrunnelse })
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
