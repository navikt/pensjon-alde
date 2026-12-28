import NodeCache from 'node-cache'
import { kodeverkEnv } from '~/utils/env.server'
import { fetcher } from '../api-client'
import { type Kodeverk, type Spraak, tilKodeverk } from './kodeverk'
import { type HentBetydningerValg, kodeverkApi } from './kodeverk-api.server'

export type { Kode, Kodetermer, Kodeverk, Spraak } from './kodeverk'
export { erGyldig, finnKode, finnTerm, tilKodeverk, tilTermer } from './kodeverk'

const ETT_DØGN_SEKUNDER = 60 * 60 * 24

const kodeverkCache = new NodeCache({ stdTTL: ETT_DØGN_SEKUNDER, useClones: false })

export function tømKodeverkCache() {
  kodeverkCache.flushAll()
}

async function medCache<T>(nøkkel: string, hent: () => Promise<T>): Promise<T> {
  const cached = kodeverkCache.get<Promise<T>>(nøkkel)
  if (cached) return cached

  const promise = hent()
  kodeverkCache.set(nøkkel, promise)
  promise.catch(() => kodeverkCache.del(nøkkel))
  return promise
}

export interface HentKodeverkValg {
  spraak?: Spraak
  dato?: string
}

interface KodeverkApiParams {
  request: Request
  url: URL
}

export function createKodeverkApi({ request, url }: KodeverkApiParams) {
  const api = kodeverkApi(fetcher(kodeverkEnv.url, request, url, kodeverkEnv.scope))

  const hentBetydninger = (kodeverksnavn: string, valg: HentBetydningerValg = {}) =>
    medCache(`betydninger:${kodeverksnavn}:${JSON.stringify(valg)}`, () => api.hentBetydninger(kodeverksnavn, valg))

  const hentKoder = (kodeverksnavn: string) =>
    medCache(`koder:${kodeverksnavn}`, () => api.hentKoder(kodeverksnavn)).then(r => r.koder)

  const hentKodeverksnavn = () => medCache('kodeverksnavn', () => api.hentKodeverksnavn()).then(r => r.kodeverksnavn)

  const hentKodeverk = async (kodeverksnavn: string, valg: HentKodeverkValg = {}): Promise<Kodeverk> => {
    const spraak = valg.spraak ?? 'nb'
    const respons = await hentBetydninger(kodeverksnavn, { spraak: spraak === 'nb' ? ['nb'] : [spraak, 'nb'] })
    return tilKodeverk(kodeverksnavn, respons, { spraak, dato: valg.dato })
  }

  const hentKodeverkene = async <N extends string>(
    kodeverksnavn: readonly N[],
    valg: HentKodeverkValg = {},
  ): Promise<Record<N, Kodeverk>> => {
    const kodeverk = await Promise.all(kodeverksnavn.map(navn => hentKodeverk(navn, valg)))
    return Object.fromEntries(kodeverksnavn.map((navn, i) => [navn, kodeverk[i]])) as Record<N, Kodeverk>
  }

  return { hentKodeverk, hentKodeverkene, hentBetydninger, hentKoder, hentKodeverksnavn }
}
