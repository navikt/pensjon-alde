import { useOutletContext } from 'react-router'
import { userContext } from '~/context/user-context'
import { Features } from '~/features'
import type { AktivitetOutletContext } from '~/types/aktivitetOutletContext'
import { isFeatureEnabled } from '~/utils/unleash.server'
import type { Route } from './+types'
import { hentOpptjeningLoaderData, lagreOpptjeningVurdering } from './Inntekt/opptjening-api.server'
import { OppdaterInntekt } from './OppdaterInntekt'

export function meta() {
  return [{ title: 'Oppdater inntekt' }]
}

export async function loader({ params, request, url, context }: Route.LoaderArgs) {
  const { behandlingId, aktivitetId } = params
  const { enhet } = context.get(userContext)
  return {
    ...(await hentOpptjeningLoaderData({ request, url, behandlingId, aktivitetId })),
    visNotat: isFeatureEnabled(Features.NOTAT, { enhet }),
  }
}

export async function action({ params, request, url }: Route.ActionArgs) {
  const { behandlingId, aktivitetId } = params
  return lagreOpptjeningVurdering({ request, url, behandlingId, aktivitetId })
}

export default function OppdaterInntektRoute({ loaderData, actionData }: Route.ComponentProps) {
  const { grunnlag, visNotat, vurdering, errors } = loaderData
  const { aktivitet, behandling, avbrytAktivitet, readOnly } = useOutletContext<AktivitetOutletContext>()

  return (
    <OppdaterInntekt
      key={JSON.stringify([
        aktivitet.aktivitetId,
        readOnly,
        vurdering ? [vurdering.vurdering, vurdering.begrunnelse, vurdering.vurdertTidspunkt] : null,
      ])}
      readOnly={readOnly}
      grunnlag={grunnlag}
      vurdering={vurdering}
      aktivitet={aktivitet}
      behandling={behandling}
      avbrytAktivitet={avbrytAktivitet}
      errors={actionData?.errors ?? errors}
      visNotat={visNotat}
    />
  )
}

export const Component = OppdaterInntekt
