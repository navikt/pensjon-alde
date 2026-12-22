import { env } from '~/utils/env.server'
import { fetcher } from '../api-client'
import { behandlingApi } from './behandling-api.server'

interface BehandlingApiParams {
  request: Request
  url: URL
  behandlingId: string
}

export function createBehandlingApi({ request, url, behandlingId }: BehandlingApiParams) {
  const BEHANDLING_API = `${env.penUrl}/api/saksbehandling/alde/behandling/${behandlingId}`

  return behandlingApi(fetcher(BEHANDLING_API, request, url))
}
