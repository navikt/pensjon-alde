import { useOutletContext } from 'react-router'
import { createAktivitetApi } from '~/api/aktivitet-api'
import { userContext } from '~/context/user-context'
import { Features } from '~/features'
import type { AktivitetOutletContext } from '~/types/aktivitetOutletContext'
import { isFeatureEnabled } from '~/utils/unleash.server'
import type { Route } from './+types'
import { OppdaterOmsorg } from './OppdaterOmsorg'
import type { OppdaterOmsorgAktivitet } from './Opptjening/opptjening.types'
import { lagreOpptjeningVurdering } from './Opptjening/opptjening-api.server'

export function meta() {
  return [{ title: 'Oppdater omsorg' }]
}

export async function loader({ params, request, url, context }: Route.LoaderArgs) {
  const { behandlingId, aktivitetId } = params
  const api = createAktivitetApi<OppdaterOmsorgAktivitet>({ request, url, behandlingId, aktivitetId })

  const [grunnlag, vurdering] = await Promise.all([api.hentGrunnlagsdata(), api.hentVurdering()])

  const { enhet } = context.get(userContext)
  const visNotat = isFeatureEnabled(Features.NOTAT, { enhet })

  return { grunnlag, vurdering, visNotat }
}

export async function action({ params, request, url }: Route.ActionArgs) {
  const { behandlingId, aktivitetId } = params
  return lagreOpptjeningVurdering({ request, url, behandlingId, aktivitetId })
}

export default function OppdaterOmsorgRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { grunnlag, vurdering, visNotat } = loaderData
  const { aktivitet, behandling, avbrytAktivitet, readOnly } = useOutletContext<AktivitetOutletContext>()

  return (
    <OppdaterOmsorg
      readOnly={readOnly}
      grunnlag={grunnlag}
      vurdering={vurdering}
      aktivitet={aktivitet}
      behandling={behandling}
      avbrytAktivitet={avbrytAktivitet}
      errors={actionData?.errors}
      visNotat={visNotat}
    />
  )
}

export const Component = OppdaterOmsorg
