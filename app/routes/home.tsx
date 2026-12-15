import { BodyLong, BodyShort, Detail, Heading, Link, Page, Table, VStack } from '@navikt/ds-react'
import { Link as RouterLink } from 'react-router'
import commonStyles from '~/common.module.css'
import { isMockEnv } from '~/utils/env.server'
import type { Route } from './+types/home'

export async function loader() {
  if (!isMockEnv) return { aktiviteter: null }
  const { hentAlleAktivitetScenarioer } = await import('~/mocks/aktivitet-scenarioer.server')
  return { aktiviteter: await hentAlleAktivitetScenarioer() }
}

function MockScenarioer({
  aktiviteter,
}: {
  aktiviteter: NonNullable<Route.ComponentProps['loaderData']['aktiviteter']>
}) {
  return (
    <VStack gap="space-32">
      <VStack gap="space-8">
        <Heading size="large" level="1">
          Mock-scenarioer
        </Heading>
        <BodyLong>
          Testdata fra <code>*.mock.ts</code> i hver aktivitet. Scenarioene finnes også i debug-panelet på
          aktivitetssiden.
        </BodyLong>
      </VStack>
      {aktiviteter.map(({ behandling, aktivitet, scenarioer }) => (
        <VStack key={`${behandling}/${aktivitet}`} gap="space-8">
          <VStack>
            <Heading size="small" level="2">
              {aktivitet}
            </Heading>
            <Detail textColor="subtle">{behandling}</Detail>
          </VStack>
          <Table size="small" zebraStripes>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell scope="col">Scenario</Table.HeaderCell>
                <Table.HeaderCell scope="col">Person</Table.HeaderCell>
                <Table.HeaderCell scope="col">Beskrivelse</Table.HeaderCell>
                <Table.HeaderCell scope="col">Behandling</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {scenarioer.map(scenario => (
                <Table.Row key={scenario.aktivitetId}>
                  <Table.HeaderCell scope="row">
                    <Link as={RouterLink} to={scenario.url}>
                      {scenario.scenario}
                    </Link>
                  </Table.HeaderCell>
                  <Table.DataCell>{scenario.person ?? '–'}</Table.DataCell>
                  <Table.DataCell>
                    <BodyShort size="small">{scenario.beskrivelse ?? '–'}</BodyShort>
                  </Table.DataCell>
                  <Table.DataCell>
                    <Link as={RouterLink} to={`/behandling/${scenario.behandlingId}`}>
                      {scenario.behandlingId}
                    </Link>
                  </Table.DataCell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </VStack>
      ))}
    </VStack>
  )
}

export default function Home({ loaderData }: Route.ComponentProps) {
  if (loaderData.aktiviteter) {
    return (
      <Page.Block gutters width="xl" className={commonStyles.page}>
        <MockScenarioer aktiviteter={loaderData.aktiviteter} />
      </Page.Block>
    )
  }

  return (
    <Page.Block gutters className={commonStyles.page}>
      <VStack gap="space-32" className="content" align="center">
        <Heading size="medium" level="1">
          <VStack align="center">
            <Heading size="medium">Mangler behandling</Heading>
            <BodyLong>Lukk siden og åpne på nytt fra Pesys</BodyLong>
          </VStack>
        </Heading>
      </VStack>
    </Page.Block>
  )
}
