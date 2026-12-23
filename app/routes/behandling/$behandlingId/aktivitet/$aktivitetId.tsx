import { InformationSquareIcon } from '@navikt/aksel-icons'
import { BodyShort, InfoCard, Page } from '@navikt/ds-react'
import { Outlet, redirect, useOutlet, useOutletContext, useRouteLoaderData } from 'react-router'
import { createBehandlingApi } from '~/api/behandling-api'
import AktivitetDebug from '~/components/AktivitetDebug'
import Feilvisning from '~/components/Feilvisning'
import { useLukkPopoutVedFortsett } from '~/components/shared/popout/use-lukk-popout-ved-fortsett'
import type { loader as rootLoader } from '~/root'
import { type AktivitetDTO, AktivitetStatus } from '~/types/behandling'
import { isAktivitetDebugEnabled } from '~/utils/env.server'
import { buildAktivitetRedirectUrl } from '~/utils/handler-discovery'
import type { Route } from './+types/$aktivitetId'
import './$aktivitetId.css'

export function meta({ params }: Route.MetaArgs) {
  return [{ title: `Aktivitet ${params.aktivitetId}` }, { name: 'description', content: 'Aktivitet detaljer' }]
}

export async function loader({ params, request, url }: Route.LoaderArgs) {
  const { behandlingId, aktivitetId } = params
  const api = createBehandlingApi({ request, url, behandlingId })
  const behandling = await api.hentBehandling()

  // Find the specific aktivitet using aktivitetId
  const aktivitet = behandling.aktiviteter.find((a: AktivitetDTO) => a.aktivitetId?.toString() === aktivitetId)

  if (!aktivitet) {
    throw new Error(`Fant ikke aktivitet ${aktivitetId} i behandlingen`)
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

export async function action({ params, request, url }: Route.ActionArgs) {
  const { behandlingId } = params

  const api = createBehandlingApi({ request, url, behandlingId })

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
      <Outlet
        context={{
          behandling,
          aktivitet,
          avbrytAktivitet,
          readOnly: aktivitet.status === AktivitetStatus.FULLFORT,
        }}
      />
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

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const root = useRouteLoaderData<typeof rootLoader>('root')
  const dato = new Date(root?.serverNowIso ?? Date.now()).getTime()

  return <Feilvisning error={error} dato={dato} />
}
