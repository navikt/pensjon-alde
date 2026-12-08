import {
  BodyShort,
  Box,
  Detail,
  Heading,
  HGrid,
  HStack,
  InlineMessage,
  Radio,
  RadioGroup,
  Tag,
  VStack,
} from '@navikt/ds-react'
import { formatDateToNorwegian } from '~/utils/date'
import type { Landnavn } from '../grunnlag/landnavn'
import type { Medlemskapsunntak } from '../types'
import type { Side } from './bruk-dato'
import { avvikDager, DATOKILDE_TEKST, type Datokandidat, type Grense, type OppholdINorge } from './opphold-i-norge'

const dato = (verdi: string | null | undefined) => formatDateToNorwegian(verdi ?? null) || '–'

interface Alternativ {
  dato: string
  kandidater: Datokandidat[]
}

/** Én radioknapp per dato, med alle kildene som gir den datoen. Sortert på dato. */
function tilAlternativer(kandidater: Datokandidat[]): Alternativ[] {
  const perDato = new Map<string, Datokandidat[]>()
  for (const kandidat of kandidater) {
    if (kandidat.dato) perDato.set(kandidat.dato, [...(perDato.get(kandidat.dato) ?? []), kandidat])
  }
  return [...perDato].sort(([a], [b]) => a.localeCompare(b)).map(([d, k]) => ({ dato: d, kandidater: k }))
}

function kildebeskrivelse(kandidat: Datokandidat) {
  const deler = [DATOKILDE_TEKST[kandidat.kilde]]
  if (kandidat.detalj) deler.push(kandidat.detalj)
  if (kandidat.kildedato) deler.push(`i kilden ${dato(kandidat.kildedato)}`)
  return deler.join(', ')
}

function grensetittel(grense: Grense, side: Side, landnavn: Landnavn) {
  const felt = side === 'fom' ? 'Fra og med' : 'Til og med'
  const land = landnavn(grense.land)
  switch (grense.type) {
    case 'FYLTE_16':
      return `${felt}: fylte 16 år`
    case 'SLUTTDATO':
      return `${felt}: utgangen av året bruker fyller 66 år`
    case 'INNREISE':
      return `${felt}: innreise${land ? ` fra ${land}` : ''}`
    case 'UTREISE':
      return `${felt}: utreise${land ? ` til ${land}` : ''}`
  }
}

function GrenseVelger({
  grense,
  side,
  valgt,
  readOnly,
  landnavn,
  onVelg,
}: {
  grense: Grense
  side: Side
  valgt: string | null
  readOnly: boolean
  landnavn: Landnavn
  onVelg: (dato: string) => void
}) {
  const alternativer = tilAlternativer(grense.kandidater)
  const utenDato = grense.kandidater.filter(k => !k.dato)
  const valgtFinnes = !valgt || alternativer.some(a => a.dato === valgt)

  return (
    <VStack gap="space-8">
      <RadioGroup
        legend={grensetittel(grense, side, landnavn)}
        size="small"
        value={valgt ?? ''}
        onChange={onVelg}
        readOnly={readOnly}
      >
        {alternativer.map(alternativ => {
          const anbefalt = alternativ.kandidater.some(k => k.anbefalt)
          const advarsel = alternativ.kandidater.find(k => k.advarsel)?.advarsel
          return (
            <Radio
              key={alternativ.dato}
              value={alternativ.dato}
              description={[...alternativ.kandidater.map(kildebeskrivelse), ...(advarsel ? [advarsel] : [])].join(
                ' · ',
              )}
            >
              <HStack gap="space-8" align="center" as="span">
                <span>{dato(alternativ.dato)}</span>
                {anbefalt && (
                  <Tag size="xsmall" variant="info">
                    Anbefalt kilde
                  </Tag>
                )}
                {alternativ.kandidater.length > 1 && (
                  <Tag size="xsmall" variant="neutral">
                    {alternativ.kandidater.length} kilder
                  </Tag>
                )}
              </HStack>
            </Radio>
          )
        })}
      </RadioGroup>
      {!valgtFinnes && valgt && <Detail>Tabellen har {dato(valgt)}, som ikke kommer fra noen av kildene.</Detail>}
      {utenDato.length > 0 && (
        <Detail textColor="subtle">Uten dato: {utenDato.map(k => DATOKILDE_TEKST[k.kilde]).join(', ')}</Detail>
      )}
      {grense.merknader.map(merknad => (
        <InlineMessage key={merknad.tekst} status={merknad.status} size="small">
          {merknad.tekst}
        </InlineMessage>
      ))}
    </VStack>
  )
}

function oppholdStatus(opphold: OppholdINorge): { tekst: string; variant: 'success' | 'warning' | 'error' } {
  const avvik = [opphold.start, opphold.slutt].map(avvikDager)
  if (avvik.some(a => a === null)) return { tekst: 'Mangler dato', variant: 'error' }
  if (avvik.some(a => (a ?? 0) > 0)) return { tekst: 'Kildene spriker', variant: 'warning' }
  return { tekst: 'Kildene stemmer', variant: 'success' }
}

function medlemskapTekst(periode: Medlemskapsunntak, landnavn: Landnavn) {
  const hva = periode.medlem ? 'Medlem i folketrygden' : 'Unntak fra medlemskap'
  const land = landnavn(periode.lovvalgsland)
  const status = periode.status && periode.status !== 'GYLD' ? ` (status ${periode.status})` : ''
  return `MEDL: ${hva} ${dato(periode.fom)}–${dato(periode.tom)}${land ? `, lovvalg ${land}` : ''}${status}.`
}

function OppholdKort({
  opphold,
  valgt,
  readOnly,
  landnavn,
  onVelg,
}: {
  opphold: OppholdINorge
  valgt: Record<Side, string | null>
  readOnly: boolean
  landnavn: Landnavn
  onVelg: (side: Side, dato: string) => void
}) {
  const status = oppholdStatus(opphold)

  return (
    <Box padding="space-16" borderWidth="1" borderRadius="8" borderColor="neutral-subtle">
      <VStack gap="space-16">
        <HStack gap="space-8" align="center" justify="space-between">
          <VStack>
            <Heading size="xsmall" level="3">
              Opphold i Norge {opphold.nummer}
            </Heading>
            <BodyShort size="small" textColor="subtle">
              I tabellen: {dato(valgt.fom)} – {dato(valgt.tom)}
            </BodyShort>
          </VStack>
          <Tag size="small" variant={status.variant}>
            {status.tekst}
          </Tag>
        </HStack>

        {opphold.utenAdresser && (
          <InlineMessage status="info" size="small">
            Ingen adressehistorikk. Oppholdet er hentet fra de registrerte trygdetidsperiodene.
          </InlineMessage>
        )}

        <HGrid gap="space-24" columns={{ xs: 1, lg: 2 }}>
          <GrenseVelger
            grense={opphold.start}
            side="fom"
            valgt={valgt.fom}
            readOnly={readOnly}
            landnavn={landnavn}
            onVelg={d => onVelg('fom', d)}
          />
          <GrenseVelger
            grense={opphold.slutt}
            side="tom"
            valgt={valgt.tom}
            readOnly={readOnly}
            landnavn={landnavn}
            onVelg={d => onVelg('tom', d)}
          />
        </HGrid>

        {opphold.utenlandsoppholdInnenfor.map(utenlands => (
          <InlineMessage key={utenlands.utenlandsoppholdId ?? utenlands.fom} status="info" size="small">
            Søknaden oppgir opphold i {landnavn(utenlands.land) ?? 'ukjent land'} {dato(utenlands.fom)}–
            {dato(utenlands.tom)} innenfor oppholdet. Det er ikke registrert som utflytting i Folkeregisteret.
          </InlineMessage>
        ))}
        {opphold.medlemskap.map(periode => (
          <InlineMessage key={periode.periodeId} status={periode.medlem ? 'info' : 'warning'} size="small">
            {medlemskapTekst(periode, landnavn)}
          </InlineMessage>
        ))}
      </VStack>
    </Box>
  )
}

export function OppholdINorgeOversikt({
  opphold,
  valgt,
  readOnly,
  landnavn,
  onVelg,
}: {
  opphold: OppholdINorge[]
  valgt: (opphold: OppholdINorge) => Record<Side, string | null>
  readOnly: boolean
  landnavn: Landnavn
  onVelg: (opphold: OppholdINorge, side: Side, dato: string) => void
}) {
  return (
    <VStack gap="space-16">
      <VStack gap="space-4">
        <Heading size="small" level="2">
          Opphold i Norge
        </Heading>
        <BodyShort size="small" textColor="subtle">
          Oppholdene er satt sammen fra norske bostedsadresser. For hver innreise og utreise vises datoene fra
          Folkeregisteret, PDL og søknaden. Datoen du velger, settes i trygdetidsperiodene under. Rådataene finner du
          nederst på siden.
        </BodyShort>
      </VStack>
      {opphold.length === 0 ? (
        <InlineMessage status="warning" size="small">
          Fant ingen opphold i Norge i adressehistorikken eller de registrerte periodene.
        </InlineMessage>
      ) : (
        opphold.map(o => (
          <OppholdKort
            key={o.id}
            opphold={o}
            valgt={valgt(o)}
            readOnly={readOnly}
            landnavn={landnavn}
            onVelg={(side, d) => onVelg(o, side, d)}
          />
        ))
      )}
    </VStack>
  )
}
