import { data } from 'react-router'
import { createAktivitetApi } from '~/api/aktivitet-api'
import { isApiError } from '~/api/error.types'
import type { VurderingRespons } from '~/types/vurdering'
import type { OppdaterInntektGrunnlag, OppdaterInntektVurdering } from './inntekt.types'
import { harInntektEndringer } from './inntekt.utils'
import type { ActionErrors } from './opptjening.types'

const MANGLER_ROLLE = 'Mangler rolletilgang. Kun saksbehandlere med tilleggsrolle «Spesial PGI» kan lagre endringer.'

interface AktivitetRef {
  request: Request
  behandlingId?: string
  aktivitetId?: string
}

export async function hentOpptjeningLoaderData({ request, behandlingId, aktivitetId }: AktivitetRef) {
  const api = createAktivitetApi({ request, behandlingId, aktivitetId })

  let grunnlag: OppdaterInntektGrunnlag = {}
  let readOnly = false
  let vurderingRespons: VurderingRespons<OppdaterInntektVurdering> | null = null

  try {
    grunnlag = (await api.hentGrunnlagsdata<OppdaterInntektGrunnlag>()) ?? {}
    vurderingRespons = await api.hentVurdering<VurderingRespons<OppdaterInntektVurdering>>()
  } catch (error) {
    if (isApiError(error) && error.data.status === 403) {
      readOnly = true
    } else {
      throw error
    }
  }

  const meldinger = vurderingRespons?.validering?.feil.map(feil => feil.melding) ?? []
  const errors: ActionErrors | undefined = meldinger.length > 0 ? { _server: meldinger } : undefined

  return {
    grunnlag,
    readOnly,
    vurdering: vurderingRespons?.vurdering ?? null,
    begrunnelse: vurderingRespons?.begrunnelse ?? undefined,
    errors,
  }
}

export async function lagreOpptjeningVurdering({ request, behandlingId, aktivitetId }: AktivitetRef) {
  const api = createAktivitetApi({ request, behandlingId, aktivitetId })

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
    return await api.lagreVurderingOgFortsett({ ...(payload as object), ...(begrunnelse ? { begrunnelse } : {}) })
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
