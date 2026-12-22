import { redirect } from 'react-router'
import type { AktivitetTyper } from '~/types/aktivitet-typer'
import { env } from '~/utils/env.server'
import { medForrigeKjoring } from '~/utils/fortsett-behandling'
import { fetcher } from '../api-client'
import { aktivitetApi } from './aktivitet-api.server'

interface AktivitetApiParams {
  request: Request
  url: URL
  behandlingId?: string
  aktivitetId?: string
}

export function createAktivitetApi<A extends AktivitetTyper = AktivitetTyper>({
  request,
  url,
  behandlingId,
  aktivitetId,
}: AktivitetApiParams) {
  if (!behandlingId || !aktivitetId) {
    throw new Error('Missing required parameters')
  }
  const AKTIVITET_API = `${env.penUrl}/api/saksbehandling/alde/behandling/${behandlingId}/aktivitet/${aktivitetId}`

  const api = aktivitetApi(fetcher(AKTIVITET_API, request, url))

  const lagreVurderingOgFortsett = async <T extends object>(payload: T) => {
    const { kjoringUuidForVurdering } = await api.lagreVurdering(payload)
    return redirect(medForrigeKjoring(url.pathname, kjoringUuidForVurdering))
  }

  const hentGrunnlagsdata = <T = A['grunnlag']>() => api.hentGrunnlagsdata<T>()
  const hentVurdering = <T = A['vurdering']>() => api.hentVurdering<T>()

  return { ...api, hentGrunnlagsdata, hentVurdering, lagreVurderingOgFortsett }
}
