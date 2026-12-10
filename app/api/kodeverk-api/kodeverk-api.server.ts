import type { Fetcher } from '../api-client'
import type { BetydningerRespons, KoderRespons, KodeverksnavnRespons, Spraak } from './kodeverk'

const TIMEOUT_MS = 10_000

export interface HentBetydningerValg {
  spraak?: Spraak[]
  ekskluderUgyldige?: boolean
  oppslagsdato?: string
  inkluderUtkast?: boolean
}

function query(params: Record<string, string | boolean | string[] | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue
    for (const v of Array.isArray(value) ? value : [value]) search.append(key, String(v))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export function kodeverkApi(fetch: Fetcher) {
  const hentKodeverksnavn = (inkluderUtkast?: boolean) =>
    fetch<KodeverksnavnRespons>(`/api/v1/kodeverk${query({ inkluderUtkast })}`, {
      method: 'GET',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

  const hentKoder = (kodeverksnavn: string, inkluderUtkast?: boolean) =>
    fetch<KoderRespons>(`/api/v1/kodeverk/${encodeURIComponent(kodeverksnavn)}/koder${query({ inkluderUtkast })}`, {
      method: 'GET',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

  const hentBetydninger = (kodeverksnavn: string, valg: HentBetydningerValg = {}) =>
    fetch<BetydningerRespons>(
      `/api/v1/kodeverk/${encodeURIComponent(kodeverksnavn)}/koder/betydninger${query({ ...valg })}`,
      { method: 'GET', signal: AbortSignal.timeout(TIMEOUT_MS) },
    )

  return { hentKodeverksnavn, hentKoder, hentBetydninger }
}
