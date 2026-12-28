import { useRouteLoaderData } from 'react-router'
import type { loader } from '.'

export function useBehandlingHeaderData() {
  const data = useRouteLoaderData<typeof loader>('BehandlingHeaderLayout')
  if (!data) throw new Error('Fant ikke data fra BehandlingHeaderLayout-loaderen')
  return data
}
