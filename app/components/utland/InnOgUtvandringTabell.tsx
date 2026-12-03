import { BodyShort, HelpText, HStack, Tag, VStack } from '@navikt/ds-react'
import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo } from 'react'
import { formatDateToNorwegian } from '~/utils/date'
import { SorterbarTabell } from './SorterbarTabell'
import type { Vandring } from './types'
import { tilVandringRader, VANDRING_REGEL, type VandringRad } from './utland-rader'

const tomVerdi = '–'
const dato = (verdi: string | null) => formatDateToNorwegian(verdi) || tomVerdi

const kolonner: DataGrid.Columns<VandringRad> = [
  { id: 'type', header: 'Type', isRowHeader: true, isSortable: true, bodyCell: rad => rad.type },
  {
    id: 'land',
    header: 'Fra/til land',
    isSortable: true,
    bodyCell: rad => (
      <VStack>
        <span>{rad.land ?? tomVerdi}</span>
        {rad.stedIUtlandet && <BodyShort size="small">{rad.stedIUtlandet}</BodyShort>}
      </VStack>
    ),
  },
  {
    id: 'utledetDato',
    header: 'Dato (Grunnlag trygdetid)',
    isSortable: true,
    bodyCell: rad => dato(rad.utledetDato),
  },
  {
    id: 'regel',
    header: 'Utledet fra',
    bodyCell: rad => {
      const regel = VANDRING_REGEL[rad.regel]
      return (
        <HStack gap="space-4" align="center" wrap={false}>
          <Tag size="xsmall" variant={regel.sikker ? 'success' : 'warning'}>
            {regel.tekst}
          </Tag>
          <HelpText title="Hvordan datoen er utledet">{regel.forklaring}</HelpText>
        </HStack>
      )
    },
  },
  {
    id: 'gyldighetstidspunkt',
    header: 'Gyldig i Folkeregisteret',
    bodyCell: rad => (
      <HStack gap="space-4" align="center" wrap={false}>
        <span>{dato(rad.gyldighetstidspunkt)}</span>
        {rad.avvikerFraFolkeregisteret && (
          <Tag size="xsmall" variant="warning">
            Avviker
          </Tag>
        )}
      </HStack>
    ),
  },
  { id: 'ajourholdstidspunkt', header: 'Registrert', bodyCell: rad => dato(rad.ajourholdstidspunkt) },
  { id: 'utflyttingsdato', header: 'Utflyttingsdato', bodyCell: rad => dato(rad.utflyttingsdato) },
]

/**
 * Inn- og utvandring fra PDL. PDL har ingen dato på innflytting, så datoen i Grunnlag trygdetid er utledet
 * fra bostedsadressene. Tabellen viser både utledet dato, regelen og Folkeregisterets egne tidspunkt
 * (det Landtilknytning i PSAK viser), slik at saksbehandler ser hvorfor datoene kan avvike.
 */
export function InnOgUtvandringTabell({ vandringer }: { vandringer: Vandring[] }) {
  const rader = useMemo(() => tilVandringRader(vandringer), [vandringer])

  return (
    <SorterbarTabell
      ariaLabel="Inn- og utvandring"
      kolonner={kolonner}
      rader={rader}
      getRowId={rad => rad.id}
      tomTekst="Ingen inn- eller utvandring registrert i PDL."
      standardSortering={[{ columnId: 'utledetDato', direction: 'desc' }]}
    />
  )
}
