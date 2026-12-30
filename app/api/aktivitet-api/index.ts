import { redirect } from 'react-router'
import type { AktivitetTyper } from '~/types/aktivitet-typer'
import type { VurderingInnsending } from '~/types/vurdering'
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
    throw new Error('Mangler behandlingId eller aktivitetId')
  }
  const AKTIVITET_API = `${env.penUrl}/api/saksbehandling/alde/behandling/${behandlingId}/aktivitet/${aktivitetId}`

  const api = aktivitetApi(fetcher(AKTIVITET_API, request, url))

  const lagreVurderingOgFortsett = async <T = A['vurdering']>(innsending: VurderingInnsending<T>) => {
    const { kjoringUuidForVurdering } = await api.lagreVurdering(innsending)
    return redirect(medForrigeKjoring(url.pathname, kjoringUuidForVurdering))
  }

  const hentGrunnlagsdata = async <T = A['grunnlag']>() => {
    const grunnlag = await api.hentGrunnlagsdata<T>()
    if (grunnlag == null) {
      throw new Error(`Aktivitet ${aktivitetId} mangler grunnlagsdata`)
    }
    return grunnlag
  }
  const hentVurdering = <T = A['vurdering']>() => api.hentVurdering<T>()

  const lagreVurdering = <T = A['vurdering']>(innsending: VurderingInnsending<T>) => api.lagreVurdering(innsending)
  const lagreForeløpigVurdering = <T = A['vurdering']>(innsending: VurderingInnsending<T>) =>
    api.lagreForeløpigVurdering(innsending)

  return {
    ...api,
    hentGrunnlagsdata,
    hentVurdering,
    lagreVurdering,
    lagreForeløpigVurdering,
    lagreVurderingOgFortsett,
  }
}
