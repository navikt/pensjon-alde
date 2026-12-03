import { ExpandIcon, ShrinkIcon } from '@navikt/aksel-icons'
import { BodyShort, Box, Button, Heading, HStack, InlineMessage, VStack } from '@navikt/ds-react'
import type { ReactNode } from 'react'
import { PopoutPortal } from './PopoutPortal'
import { usePopoutVindu } from './use-popout-vindu'

interface Props {
  tittel: string
  /** Nivå for overskriften i hovedvinduet */
  headingLevel?: '2' | '3'
  headingSize?: 'xsmall' | 'small'
  bredde?: number
  hoyde?: number
  children: ReactNode
}

/**
 * Seksjon med overskrift og en knapp for å åpne innholdet i et eget vindu.
 * Når innholdet vises i eget vindu, skjules det i hovedvinduet og erstattes av en kort melding.
 * Tilstand som eies av forelderen (f.eks. valgte rader) beholdes når innholdet flyttes mellom vinduene.
 */
export function PopoutSeksjon({ tittel, headingLevel = '2', headingSize = 'xsmall', bredde, hoyde, children }: Props) {
  const { vindu, erÅpen, blokkert, åpne, lukk } = usePopoutVindu({ tittel, bredde, hoyde })

  return (
    <VStack gap="space-16">
      <HStack justify="space-between" align="center" gap="space-8">
        <Heading level={headingLevel} size={headingSize}>
          {tittel}
        </Heading>
        {erÅpen ? (
          <HStack gap="space-4">
            <Button type="button" variant="tertiary" size="xsmall" onClick={åpne}>
              Vis vindu
            </Button>
            <Button type="button" variant="tertiary" size="xsmall" icon={<ShrinkIcon aria-hidden />} onClick={lukk}>
              Hent tilbake
            </Button>
          </HStack>
        ) : (
          <Button
            type="button"
            variant="tertiary"
            size="xsmall"
            icon={<ExpandIcon aria-hidden />}
            onClick={åpne}
            title={`Åpne ${tittel.toLowerCase()} i eget vindu`}
          >
            Åpne i eget vindu
          </Button>
        )}
      </HStack>

      {blokkert && (
        <InlineMessage status="warning" size="small">
          Nettleseren blokkerte vinduet. Tillat popup-vinduer for denne siden og prøv igjen.
        </InlineMessage>
      )}

      {vindu ? (
        <>
          <Box padding="space-12" borderRadius="8" background="neutral-soft">
            <BodyShort size="small">{tittel} vises i eget vindu.</BodyShort>
          </Box>
          <PopoutPortal vindu={vindu} tittel={tittel}>
            <VStack gap="space-16">
              <Heading level="1" size="small">
                {tittel}
              </Heading>
              {children}
            </VStack>
          </PopoutPortal>
        </>
      ) : (
        children
      )}
    </VStack>
  )
}
