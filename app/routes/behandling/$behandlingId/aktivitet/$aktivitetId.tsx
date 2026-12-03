import { InformationSquareIcon } from '@navikt/aksel-icons'
import { BodyShort, InfoCard, Page } from '@navikt/ds-react'
import { Outlet, redirect, useOutlet, useOutletContext } from 'react-router'
import { createBehandlingApi } from '~/api/behandling-api'
import AktivitetDebug from '~/components/AktivitetDebug'
import { useLukkPopoutVedFortsett } from '~/components/shared/popout/use-lukk-popout-ved-fortsett'
import type { AktivitetDTO } from '~/types/behandling'
import { erAktivitetReadOnly } from '~/utils/aktivitet-read-only'
import { isAktivitetDebugEnabled } from '~/utils/env.server'
import { buildAktivitetRedirectUrl } from '~/utils/handler-discovery'
import type { Route } from './+types/$aktivitetId'

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Aktivitet ${params.aktivitetId}` }, { name: 'description', content: 'Aktivitet detaljer' }]
}

export async function loader({ params, request, url }: Route.LoaderArgs) {
  const { behandlingId, aktivitetId } = params
  const api = createBehandlingApi({ request, behandlingId })
  const behandling = await api.hentBehandling()

  // Find the specific aktivitet using aktivitetId
  const aktivitet = behandling.aktiviteter.find((a: AktivitetDTO) => a.aktivitetId?.toString() === aktivitetId)

  if (!aktivitet) {
    throw new Error(`Aktivitet ${aktivitetId} not found`)
  }

  // Check if we should redirect to an implementation
  const implementationUrl = buildAktivitetRedirectUrl(behandlingId, aktivitetId, behandling, aktivitet)

  const currentPath = url.pathname

  if (
    implementationUrl &&
    behandling.handlerName &&
    aktivitet.handlerName &&
    !currentPath.includes(behandling.handlerName) &&
    !currentPath.includes(aktivitet.handlerName)
  ) {
    return redirect(implementationUrl)
  }

  return {
    behandling,
    aktivitet,
    showDebug: isAktivitetDebugEnabled,
  }
}

export async function action({ params, request }: Route.ActionArgs) {
  const { behandlingId } = params

  const api = createBehandlingApi({ request, behandlingId })

  await api.fortsett()

  return redirect(`/behandling/${behandlingId}`)
}

export default function Aktivitet({ loaderData }: Route.ComponentProps) {
  const { behandling, aktivitet, showDebug } = loaderData
  const outlet = useOutlet()
  const { avbrytAktivitet } = useOutletContext<{ avbrytAktivitet: () => void }>()
  useLukkPopoutVedFortsett()

  return (
    <Page.Block className="aktivitet">
      <Outlet context={{ behandling, aktivitet, avbrytAktivitet, readOnly: erAktivitetReadOnly(aktivitet) }} />
      {!outlet && (
        <Page.Block gutters>
          <InfoCard data-color="info" as="section" aria-label="Aktivitet ikke implementert enda">
            <InfoCard.Header icon={<InformationSquareIcon aria-hidden />}>
              <InfoCard.Title>Aktivitet ikke implementert enda</InfoCard.Title>
            </InfoCard.Header>
            <InfoCard.Content>
              <BodyShort>
                <strong>Aktivitet:</strong> {aktivitet.friendlyName}
              </BodyShort>
              <BodyShort>
                <strong>Type:</strong> {aktivitet.type}
              </BodyShort>
              <BodyShort>
                <strong>Behandling:</strong> {behandling.friendlyName}
              </BodyShort>
            </InfoCard.Content>
          </InfoCard>
        </Page.Block>
      )}
      {showDebug && (
        <AktivitetDebug
          key={aktivitet.aktivitetId}
          behandlingId={behandling.behandlingId}
          aktivitetId={aktivitet.aktivitetId}
        />
      )}
    </Page.Block>
  )
}
