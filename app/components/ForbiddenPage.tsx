import { BodyLong, Box, Heading, Link, Page, VStack } from '@navikt/ds-react'
import commonStyles from '~/common.module.css'
import { CopyableValue } from '~/components/shared/CopyableValue'
import { formatDateToNorwegian } from '~/utils/date'

export default function ForbiddenPage({
  dato,
  traceId,
  melding,
}: {
  dato: number
  traceId: string | undefined
  melding?: string
}) {
  return (
    <Page.Block gutters className={commonStyles.page} width="md">
      <VStack gap="space-32">
        <Heading
          size="xlarge"
          level="1"
          style={{
            color: 'var(--ax-text-danger-subtle)',
          }}
        >
          Ikke tilgang
        </Heading>
        <BodyLong size="medium">
          Du har ikke tilgang til å saksbehandle dette. Det kan skyldes at saken er på en enhet du ikke har tilgang til,
          en involvert person på saken er egen ansatt eller at du mangler andre nødvendige tilganger.
        </BodyLong>

        {melding && (
          <VStack gap="space-4">
            <BodyLong size="medium">
              <strong>Årsak</strong>
            </BodyLong>
            <Box borderRadius="8" borderColor="neutral-subtle" borderWidth="1" padding="space-8">
              <BodyLong size="small" style={{ wordBreak: 'break-word' }}>
                {melding}
              </BodyLong>
            </Box>
          </VStack>
        )}

        <BodyLong size="medium">
          Vennligst kopier feilsøkingsinformasjonen nedenfor og{' '}
          <Link href="https://teams.microsoft.com/v2/" target="_blank" rel="noopener noreferrer">
            meld fra i Teams
          </Link>{' '}
          om du mener dette er feil.
        </BodyLong>
        {traceId && (
          <VStack gap="space-4">
            <BodyLong size="medium">
              <strong>Feilsøkingsinformasjon</strong>
            </BodyLong>

            <Box borderRadius="8" borderColor="neutral-subtle" borderWidth="1" padding="space-8">
              <CopyableValue title={traceId} value={traceId} textColor="subtle" />
            </Box>
            <BodyLong size="small" textColor="subtle">
              {formatDateToNorwegian(dato, { showTime: true })}
            </BodyLong>
          </VStack>
        )}
      </VStack>
    </Page.Block>
  )
}
