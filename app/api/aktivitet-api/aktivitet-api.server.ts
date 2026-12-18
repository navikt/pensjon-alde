import { isApiError } from '~/api/error.types'
import type { VurderingBase, VurderingRespons } from '~/types/vurdering'
import type { Fetcher } from '../api-client'

export type LagreVurderingRespons = { kjoringUuidForVurdering: string | null }

export function aktivitetApi(fetch: Fetcher) {
  const hentAktivitet = <T>() => fetch<T>('', { method: 'GET' })

  const hentAttestering = <T>() => fetch<T>(`/attestering`, { method: 'GET' })

  const lagreAttestering = () => fetch(`/attestering`, { method: 'POST' })

  const hentGrunnlagsdata = <T>() => fetch<T>(`/grunnlagsdata`, { method: 'GET' })

  const hentInput = <T>() => fetch<T>(`/input`, { method: 'GET' })

  const hentVurdering = async <T>() => {
    try {
      const respons = await fetch<VurderingRespons<T>>(`/vurdering`, { method: 'GET' })
      if (!respons?.vurdering) return null
      const { begrunnelse = null, validering = null, vurdertTidspunkt = null } = respons
      return { ...respons.vurdering, begrunnelse, validering, vurdertTidspunkt }
    } catch (error) {
      if (isApiError(error) && error.data.status === 404) {
        // Returner 404 dersom ikke vurdering er gjort
        return null
      }
      throw error
    }
  }

  const lagreForeløpigVurdering = <T extends object>(payload: T) => {
    const { begrunnelse = null, ...data } = payload as VurderingBase & Record<string, unknown>
    return fetch(`/vurdering`, {
      method: 'POST',
      body: JSON.stringify({ data, begrunnelse: begrunnelse || null, foreløpig: true }),
    })
  }

  const lagreVurdering = <T extends object>(payload: T) => {
    const { begrunnelse = null, ...data } = payload as VurderingBase & Record<string, unknown>
    return fetch<LagreVurderingRespons>(`/vurdering`, {
      method: 'POST',
      body: JSON.stringify({ data, begrunnelse: begrunnelse || null }),
    })
  }

  const hentOutput = <T>() => fetch<T>(`/output`, { method: 'GET' })

  const retryGrunnlagsdata = () => fetch(`/grunnlagsdata/retry`, { method: 'POST' })

  return {
    hentAktivitet,
    hentAttestering,
    hentGrunnlagsdata,
    hentInput,
    hentOutput,
    hentVurdering,
    retryGrunnlagsdata,
    lagreAttestering,
    lagreVurdering,
    lagreForeløpigVurdering,
  }
}
