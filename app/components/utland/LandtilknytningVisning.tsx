import { BodyShort, HStack, Label, Tag, VStack } from '@navikt/ds-react'
import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { formatDateToNorwegian } from '~/utils/date'
import { landnavn } from '~/utils/landkode'
import { SorterbarTabell } from './SorterbarTabell'
import type { Landtilknytning, StatsborgerskapPeriode } from './types'

const tomVerdi = '–'

type StatsborgerskapRad = {
  id: string
  land: string | null
  fom: string | null
  tom: string | null
  historisk: boolean
}

const kolonner: DataGrid.Columns<StatsborgerskapRad> = [
  { id: 'land', header: 'Statsborgerskap', isRowHeader: true, isSortable: true, bodyCell: rad => rad.land ?? tomVerdi },
  {
    id: 'fom',
    header: 'Fra og med',
    isSortable: true,
    bodyCell: rad => formatDateToNorwegian(rad.fom) || tomVerdi,
  },
  { id: 'tom', header: 'Til og med', bodyCell: rad => formatDateToNorwegian(rad.tom) || tomVerdi },
  {
    id: 'historisk',
    header: 'Status',
    bodyCell: rad => (
      <Tag size="xsmall" variant={rad.historisk ? 'neutral' : 'success'}>
        {rad.historisk ? 'Historisk' : 'Gjeldende'}
      </Tag>
    ),
  },
]

const tilRader = (statsborgerskap: StatsborgerskapPeriode[]): StatsborgerskapRad[] =>
  statsborgerskap.map((periode, indeks) => ({
    id: `${periode.land}-${indeks}`,
    land: landnavn(periode.land),
    fom: periode.fom ?? null,
    tom: periode.tom ?? null,
    historisk: periode.historisk,
  }))

export function LandtilknytningVisning({ landtilknytning }: { landtilknytning: Landtilknytning | null | undefined }) {
  return (
    <VStack gap="space-16">
      <HStack gap="space-32">
        <VStack>
          <Label size="small">Fødeland</Label>
          <BodyShort size="small">{landnavn(landtilknytning?.fodeland) ?? tomVerdi}</BodyShort>
        </VStack>
        {landtilknytning?.fodested && (
          <VStack>
            <Label size="small">Fødested</Label>
            <BodyShort size="small">{landtilknytning.fodested}</BodyShort>
          </VStack>
        )}
      </HStack>
      <SorterbarTabell
        ariaLabel="Statsborgerskap"
        kolonner={kolonner}
        rader={tilRader(landtilknytning?.statsborgerskap ?? [])}
        getRowId={rad => rad.id}
        tomTekst="Ingen statsborgerskap registrert i PDL."
        standardSortering={[{ columnId: 'fom', direction: 'desc' }]}
      />
    </VStack>
  )
}
