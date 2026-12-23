import { InformationSquareIcon } from '@navikt/aksel-icons'
import { Box, Heading, InfoCard, Link, Page, VStack } from '@navikt/ds-react'
import { useOutletContext } from 'react-router'
import { createBehandlingApi } from '~/api/behandling-api'
import { enhanceAttesteringAktivitet, erVurdert } from '~/api/behandling-api/attesteringsdata'
import commonStyles from '~/common.module.css'
import { useBehandlingHeaderData } from '~/layout/BehandlingHeaderLayout/use-behandling-header-data'
import type { AktivitetOutletContext } from '~/types/aktivitetOutletContext'
import { BehandlingStatus } from '~/types/behandling'
import { getAllServerComponents } from '~/utils/component-discovery'
import type { Route } from './+types'

export const loader = async ({ params, request, url }: Route.LoaderArgs) => {
  const { behandlingId } = params
  const behandlingApi = createBehandlingApi({
    request,
    url,
    behandlingId,
  })
  const behandling = await behandlingApi.hentBehandling()
  const attesteringData = await behandlingApi.hentAttesteringsdata()

  const serverComponents = getAllServerComponents()

  const parsedData = attesteringData.aktiviter
    .filter(erVurdert)
    .map(enhanceAttesteringAktivitet(behandling))
    .filter(aktivitet => aktivitet.grunnlag)
    .map(aktivitet => ({
      ...aktivitet,
      hasComponent: serverComponents.has(aktivitet.handlerName),
    }))

  return {
    aktiviteter: parsedData,
    behandlingErFullført: behandling.status === BehandlingStatus.FULLFORT,
  }
}

export const action = async () => {
  return null
}

export default function Attestering({ loaderData }: Route.ComponentProps) {
  const { aktiviteter, behandlingErFullført } = loaderData
  const { psakPensjonsoversiktUrl } = useBehandlingHeaderData()
  const { behandling } = useOutletContext<AktivitetOutletContext>()
  const components = getAllServerComponents()

  if (aktiviteter.length === 0) {
    return (
      <Page.Block gutters className={commonStyles.behandlingPage}>
        <Heading level="1" size="large" spacing>
          Oppsummering av behandlingen
        </Heading>

        <InfoCard data-color="info" as="section" aria-label="Ingen vurdering tatt">
          <InfoCard.Header icon={<InformationSquareIcon aria-hidden />}>
            <InfoCard.Title>Ingen vurdering tatt</InfoCard.Title>
          </InfoCard.Header>
          <InfoCard.Content>Viser bare de aktivitetene som har blitt vurdert</InfoCard.Content>
        </InfoCard>
      </Page.Block>
    )
  }

  return (
    <Page.Block gutters className={commonStyles.behandlingPage}>
      <Heading level="1" size="large" spacing>
        Oppsummering av behandlingen
      </Heading>

      {behandlingErFullført && (
        <InfoCard data-color="info" as="section" aria-label="Behandlingen er fullført">
          <InfoCard.Header icon={<InformationSquareIcon aria-hidden />}>
            <InfoCard.Title>Behandlingen er fullført</InfoCard.Title>
          </InfoCard.Header>
          <InfoCard.Content>
            Vi kan ikke behandle denne videre og har samlet en oppsummering på hva som har blitt utført.{' '}
            <Link href={psakPensjonsoversiktUrl}>Pensjonsoversikt</Link>
          </InfoCard.Content>
        </InfoCard>
      )}

      {aktiviteter.map(aktivitet => {
        const Component = components.get(aktivitet.handlerName)

        return Component ? (
          <VStack gap="space-24" key={aktivitet.aktivitetId}>
            <Component
              readOnly={true}
              grunnlag={aktivitet.grunnlag}
              vurdering={aktivitet.vurdering}
              aktivitet={aktivitet.aktivitet}
              behandling={behandling}
              avbrytAktivitet={() => {}}
              visNotat={true}
            />
            <Box>
              Vurdert av: {aktivitet.vurdering.vurdertAvBrukerId} / {aktivitet.vurdering.vurdertAvBrukerNavn} <br />
              Vurdert tidspunkt: {aktivitet.vurdering.vurdertTidspunkt}
            </Box>
          </VStack>
        ) : null
      })}
    </Page.Block>
  )
}
