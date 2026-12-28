import { data, redirect } from 'react-router'
import { createBehandlingApi } from '~/api/behandling-api'
import { enhanceAttesteringAktivitet, erVurdert } from '~/api/behandling-api/attesteringsdata'
import { userContext } from '~/context/user-context'
import { Features } from '~/features'
import { AldeBehandlingStatus } from '~/types/behandling'
import { buildUrl } from '~/utils/build-url'
import { getAllServerComponents } from '~/utils/component-discovery'
import { env } from '~/utils/env.server'
import { isFeatureEnabled } from '~/utils/unleash.server'
import type { Route } from './+types'
import Attestering, { AttesteringUtfall } from './Attestering'
import VenterAttestering from './VenterAttestering'

export const loader = async ({ params, request, url, context }: Route.LoaderArgs) => {
  const { behandlingId } = params
  const { enhet } = context.get(userContext)
  const behandlingApi = createBehandlingApi({
    request,
    url,
    behandlingId,
  })
  const behandling = await behandlingApi.hentBehandling()

  if (behandling.aldeBehandlingStatus !== AldeBehandlingStatus.VENTER_ATTESTERING) {
    return redirect(`/behandling/${behandlingId}`)
  }

  const attesteringData = await behandlingApi.hentAttesteringsdata()

  if (!attesteringData.brukerKanAttestere) {
    return {
      brukerKanAttestere: false as const,
      psakOppgaveoversiktUrl: buildUrl(env.psakOppgaveoversikt, request, {}),
    }
  }

  const notatUrl =
    attesteringData.journalpostId &&
    buildUrl(env.pennyJournalpostUrlTemplate, request, { journalpostId: attesteringData.journalpostId })

  const serverComponents = getAllServerComponents()

  const visNotat = isFeatureEnabled(Features.NOTAT, { enhet: enhet })

  const parsedData = attesteringData.aktiviter
    .filter(erVurdert)
    .map(enhanceAttesteringAktivitet(behandling))
    .filter(aktivitet => aktivitet.handlerName !== 'attestering')
    .sort((a, b) => (a.vurdering.vurdertTidspunkt ?? '').localeCompare(b.vurdering.vurdertTidspunkt ?? ''))
    .map(aktivitet => ({
      ...aktivitet,
      hasComponent: serverComponents.has(aktivitet.handlerName),
    }))

  return {
    brukerKanAttestere: true as const,
    aktiviteter: parsedData,
    notatUrl,
    visNotat,
  }
}

export const action = async ({ params, request, url }: Route.ActionArgs) => {
  const { behandlingId } = params

  const formData = await request.formData()
  const utfall = formData.get('utfall') as AttesteringUtfall

  const behandlingApi = createBehandlingApi({ request, url, behandlingId })
  if (utfall === AttesteringUtfall.GODKJENN) {
    await behandlingApi.attester()
    return redirect(`/behandling/${behandlingId}/attestert-og-iverksatt`)
  } else if (utfall === AttesteringUtfall.IKKE_GODKJENN) {
    const begrunnelse = formData.get('begrunnelse') as string

    if (begrunnelse) {
      await behandlingApi.returnerTilSaksbehandler(begrunnelse)
      return redirect(`/behandling/${behandlingId}/attestering-returnert-til-saksbehandler`)
    } else {
      return data(
        {
          errors: { begrunnelse: 'Begrunnelse må fylles ut' },
          data: {
            utfall,
            begrunnelse,
          },
        },
        { status: 400 },
      )
    }
  }
}

export default function AttesteringRoute({ loaderData, actionData }: Route.ComponentProps) {
  if (!loaderData.brukerKanAttestere) {
    return <VenterAttestering psakOppgaveoversiktUrl={loaderData.psakOppgaveoversiktUrl} />
  }

  return (
    <Attestering
      aktiviteter={loaderData.aktiviteter}
      notatUrl={loaderData.notatUrl}
      visNotat={loaderData.visNotat}
      actionData={actionData}
    />
  )
}
