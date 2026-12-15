import { createAktivitetApi } from '~/api/aktivitet-api'
import { isAktivitetDebugEnabled, isMockEnv } from '~/utils/env.server'
import type { Route } from './+types/aktivitet-debug'

async function hentScenarioer(aktivitetId: string | undefined) {
  if (!isMockEnv) return null
  const { hentAktivitetScenarioer } = await import('~/mocks/aktivitet-scenarioer.server')
  return hentAktivitetScenarioer(Number(aktivitetId))
}

export async function loader({ params, request }: Route.LoaderArgs) {
  if (!isAktivitetDebugEnabled) {
    throw new Response('Not found', { status: 404 })
  }

  const api = createAktivitetApi({ request, behandlingId: params.behandlingId, aktivitetId: params.aktivitetId })
  const [grunnlag, vurdering, scenarioer] = await Promise.all([
    api.hentGrunnlagsdata<unknown>().catch(() => null),
    api.hentVurdering<unknown>().catch(() => null),
    hentScenarioer(params.aktivitetId),
  ])

  return { grunnlag, vurdering, scenarioer }
}
