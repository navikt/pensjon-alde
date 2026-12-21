import { BodyLong, Heading, Page, VStack } from '@navikt/ds-react'
import commonStyles from '~/common.module.css'
import MockScenarioer from '~/mocks/MockScenarioer'
import { isMockEnv } from '~/utils/env.server'
import type { Route } from './+types/home'

export async function loader({ request }: Route.LoaderArgs) {
  if (isMockEnv) {
    const { mockForsideLoader } = await import('~/mocks/forside.server')
    return mockForsideLoader(request)
  }
  return { mockScenarioer: null }
}

export default function Home({ loaderData }: Route.ComponentProps) {
  if (loaderData.mockScenarioer) {
    return (
      <Page.Block gutters className={commonStyles.page}>
        <MockScenarioer {...loaderData.mockScenarioer} />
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
