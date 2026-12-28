import { BodyLong, BodyShort, Box, CopyButton, Heading, HStack, Link, Page, VStack } from '@navikt/ds-react'
import { isRouteErrorResponse } from 'react-router'
import { isProblemDetails } from '~/api/error.types'
import commonStyles from '~/common.module.css'
import ForbiddenPage from '~/components/ForbiddenPage'
import { useTelemetry } from '~/hooks/use-telemetry'
import { formatDateToNorwegian } from '~/utils/date'

interface TolketFeil {
  status: number | undefined
  traceId: string | undefined
  detail: string | undefined
  details: string
}

export function tolkFeil(error: unknown, erUtvikling = import.meta.env.DEV): TolketFeil {
  if (isRouteErrorResponse(error) || (typeof error === 'object' && error !== null && 'status' in error)) {
    const status = typeof error.status === 'number' ? error.status : undefined
    const data = ('data' in error && typeof error.data === 'object' && error.data) || undefined
    const traceId =
      (data !== undefined && 'traceId' in data && typeof data.traceId === 'string' && data.traceId) || undefined
    const problemDetails =
      (data !== undefined &&
        'problemDetails' in data &&
        isProblemDetails(data.problemDetails) &&
        data.problemDetails) ||
      undefined
    const detail = problemDetails?.detail || undefined

    const details =
      problemDetails != null
        ? detail || 'En ukjent feil skjedde'
        : status === 404
          ? 'Fant ikke siden.'
          : JSON.stringify(error, null, 2)

    return { status, traceId, detail, details }
  }

  const details = erUtvikling && error instanceof Error ? error.message : 'En uventet feil oppsto'
  return { status: undefined, traceId: undefined, detail: undefined, details }
}

export default function Feilvisning({ error, dato }: { error: unknown; dato: number }) {
  const { logError } = useTelemetry()
  const { status, traceId, detail, details } = tolkFeil(error)

  if (status === 403) {
    return <ForbiddenPage dato={dato} traceId={traceId} melding={detail} />
  }

  logError(new Error(details))

  return (
    <Page.Block gutters width="md" className={commonStyles.page}>
      <VStack gap="space-32">
        <Heading size="xlarge" level="1" style={{ color: 'var(--ax-text-danger-subtle)' }}>
          Noe gikk galt
        </Heading>
        <BodyLong size="medium">
          Dette skyldes en teknisk feil. Vennligst kopier feilmeldingen nedenfor og{' '}
          <Link href="https://teams.microsoft.com/v2/" target="_blank" rel="noopener noreferrer">
            meld fra i Teams
          </Link>
          .
        </BodyLong>

        <VStack gap="space-16">
          <BodyLong size="medium">
            <strong>Feilmelding</strong>
          </BodyLong>

          <Box borderRadius="8" borderColor="neutral-subtle" borderWidth="1" padding="space-8">
            <VStack gap="space-8">
              <BodyLong size="small" style={{ wordBreak: 'break-all' }}>
                {details}
              </BodyLong>

              {traceId && (
                <HStack align="center">
                  <BodyShort size="small" textColor="subtle">
                    {traceId}
                  </BodyShort>
                  <CopyButton copyText={traceId} size="small" data-color="accent" />
                </HStack>
              )}
            </VStack>
          </Box>
          <BodyLong size="small" textColor="subtle">
            {formatDateToNorwegian(dato, { showTime: true })}
          </BodyLong>
        </VStack>
      </VStack>
    </Page.Block>
  )
}
