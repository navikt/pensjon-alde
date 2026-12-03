import { BodyShort, Box, Detail, Heading, HGrid, HStack, InlineMessage, Table, Tag, VStack } from '@navikt/ds-react'
import { useMemo } from 'react'
import { formatDateToNorwegian } from '~/utils/date'
import { landnavn } from '~/utils/landkode'
import {
  DATOKILDE_TEKST,
  type OppholdOppsummering,
  type OvergangOppsummering,
  oppsummerOpphold,
  type RegistrertPeriode,
} from './opphold-oppsummering'
import type { OppholdINorge } from './types'

const dato = (verdi: string | null | undefined) => formatDateToNorwegian(verdi ?? null) || '–'

function OvergangVisning({
  tittel,
  oppsummering,
  tomTekst,
}: {
  tittel: string
  oppsummering: OvergangOppsummering | null
  tomTekst: string
}) {
  if (!oppsummering) {
    return (
      <VStack gap="space-4">
        <Heading size="xsmall" level="4">
          {tittel}
        </Heading>
        <BodyShort size="small">{tomTekst}</BodyShort>
      </VStack>
    )
  }

  const { overgang, registrertDato } = oppsummering
  const retning = overgang.type === 'INNREISE' ? 'fra' : 'til'

  return (
    <VStack gap="space-8">
      <HStack gap="space-8" align="center">
        <Heading size="xsmall" level="4">
          {tittel} {retning} {landnavn(overgang.land) ?? 'ukjent land'}
        </Heading>
        <Tag size="xsmall" variant={overgang.samsvar ? 'success' : 'warning'}>
          {overgang.samsvar ? 'Samsvar' : 'Avvik'}
        </Tag>
      </HStack>
      <Table size="small">
        <Table.Header>
          <Table.Row>
            <Table.HeaderCell scope="col">Kilde</Table.HeaderCell>
            <Table.HeaderCell scope="col">Dato</Table.HeaderCell>
            <Table.HeaderCell scope="col">I kilden</Table.HeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {overgang.kandidater.map(kandidat => (
            <Table.Row key={kandidat.kilde}>
              <Table.HeaderCell scope="row">
                <VStack>
                  <BodyShort size="small">{DATOKILDE_TEKST[kandidat.kilde]}</BodyShort>
                  {kandidat.detalj && <Detail textColor="subtle">{kandidat.detalj}</Detail>}
                </VStack>
              </Table.HeaderCell>
              <Table.DataCell>
                <HStack gap="space-4" align="center" wrap={false}>
                  <span>{dato(kandidat.dato)}</span>
                  {kandidat.dato && kandidat.dato === overgang.foreslattDato && (
                    <Tag size="xsmall" variant="neutral">
                      PSAK
                    </Tag>
                  )}
                  {kandidat.dato && kandidat.dato === registrertDato && (
                    <Tag size="xsmall" variant="info">
                      Registrert
                    </Tag>
                  )}
                </HStack>
              </Table.DataCell>
              <Table.DataCell>{kandidat.kildedato !== kandidat.dato ? dato(kandidat.kildedato) : ''}</Table.DataCell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </VStack>
  )
}

function OppholdKort({ opphold }: { opphold: OppholdOppsummering }) {
  const { registrertPeriode, merknader } = opphold
  const harAdvarsler = merknader.some(merknad => merknad.status === 'warning')

  return (
    <Box padding="space-16" borderWidth="1" borderRadius="8" borderColor="neutral-subtle">
      <VStack gap="space-16">
        <HStack gap="space-8" align="center" justify="space-between">
          <VStack>
            <Heading size="small" level="3">
              Opphold i Norge {opphold.nummer}
            </Heading>
            <BodyShort size="small" textColor="subtle">
              {dato(opphold.fom)} – {opphold.tom ? dato(opphold.tom) : 'fortsatt bosatt'}
            </BodyShort>
          </VStack>
          <Tag size="small" variant={harAdvarsler ? 'warning' : 'success'}>
            {harAdvarsler ? 'Se over' : 'Ingen avvik'}
          </Tag>
        </HStack>

        <BodyShort size="small">
          Registrert trygdetid:{' '}
          {registrertPeriode
            ? `${dato(registrertPeriode.fomDato)} – ${dato(registrertPeriode.tomDato)}`
            : 'ingen periode i Norge'}
        </BodyShort>

        {merknader.length > 0 && (
          <VStack gap="space-4">
            {merknader.map(merknad => (
              <InlineMessage key={merknad.tekst} status={merknad.status} size="small">
                {merknad.tekst}
              </InlineMessage>
            ))}
          </VStack>
        )}

        <HGrid gap="space-24" columns={{ xs: 1, lg: 2 }}>
          <OvergangVisning tittel="Innreise" oppsummering={opphold.innreise} tomTekst="Bosatt i Norge fra 16 år." />
          <OvergangVisning tittel="Utreise" oppsummering={opphold.utreise} tomTekst="Fortsatt bosatt i Norge." />
        </HGrid>
      </VStack>
    </Box>
  )
}

export function OppholdOversikt({
  opphold,
  registrertePerioder,
  dato16ar,
}: {
  opphold: OppholdINorge[]
  registrertePerioder: RegistrertPeriode[]
  dato16ar: string | null
}) {
  const oppsummering = useMemo(
    () => oppsummerOpphold(opphold, registrertePerioder, dato16ar),
    [opphold, registrertePerioder, dato16ar],
  )

  if (oppsummering.length === 0) return null

  return (
    <VStack gap="space-16">
      <Heading size="small" level="2">
        Opphold i Norge
      </Heading>
      {oppsummering.map(o => (
        <OppholdKort key={o.id} opphold={o} />
      ))}
    </VStack>
  )
}
