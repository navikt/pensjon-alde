import { isApiError } from '~/api/error.types'
import type { AktivitetVurdering, VurderingInnsending } from '~/types/vurdering'
import type { Fetcher } from '../api-client'

export type LagreVurderingRespons = { kjoringUuidForVurdering: string | null }

export function aktivitetApi(fetch: Fetcher) {
  const hentAktivitet = <T>() => fetch<T>('', { method: 'GET' })

  const hentAttestering = <T>() => fetch<T>(`/attestering`, { method: 'GET' })

  const lagreAttestering = () => fetch(`/attestering`, { method: 'POST' })

  const hentGrunnlagsdata = async <T>(): Promise<T | null> =>
    (await fetch<T | undefined>(`/grunnlagsdata`, { method: 'GET' })) ?? null

  const hentInput = <T>() => fetch<T>(`/input`, { method: 'GET' })

  const hentVurdering = async <T>(): Promise<AktivitetVurdering<T> | null> => {
    try {
      const respons = await fetch<AktivitetVurdering<T | null> | undefined>(`/vurdering`, { method: 'GET' })
      return respons?.vurdering == null ? null : (respons as AktivitetVurdering<T>)
    } catch (error) {
      if (isApiError(error) && error.data.status === 404) return null
      throw error
    }
  }

  const lagreForeløpigVurdering = <T>({ data, begrunnelse }: VurderingInnsending<T>) =>
    fetch(`/vurdering`, {
      method: 'POST',
      body: JSON.stringify({ data, begrunnelse: begrunnelse || null, foreløpig: true }),
    })

  const lagreVurdering = <T>({ data, begrunnelse }: VurderingInnsending<T>) =>
    fetch<LagreVurderingRespons>(`/vurdering`, {
      method: 'POST',
      body: JSON.stringify({ data, begrunnelse: begrunnelse || null }),
    })

  const hentOutput = <T>() => fetch<T>(`/output`, { method: 'GET' })

  return {
    hentAktivitet,
    hentAttestering,
    hentGrunnlagsdata,
    hentInput,
    hentOutput,
    hentVurdering,
    lagreAttestering,
    lagreVurdering,
    lagreForeløpigVurdering,
  }
}
