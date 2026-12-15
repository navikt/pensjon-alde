import { BodyShort, VStack } from '@navikt/ds-react'
import { DataGrid } from '@navikt/ds-react/PREVIEW'
import { type ReactNode, useMemo, useState } from 'react'
import { type SortEntry, sorterRader } from '~/utils/sorter-rader'
import { type RadValgProps, tilRadValg } from './rad-valg'

interface Props<T extends object> extends RadValgProps {
  ariaLabel: string
  kolonner: DataGrid.Columns<T>
  rader: T[]
  getRowId: (rad: T) => string
  tomTekst: string
  /** Kolonne-id-er må tilsvare felt på raden for at sortering skal virke */
  standardSortering?: SortEntry[]
  topContent?: ReactNode
}

/** DataGrid-tabell med klientside-sortering og valgfri avkrysning, i samme stil som resten av Alde. */
export function SorterbarTabell<T extends object>({
  ariaLabel,
  kolonner,
  rader,
  getRowId,
  tomTekst,
  standardSortering = [],
  topContent,
  valgteRader,
  onValgteRaderChange,
}: Props<T>) {
  const [sortState, setSortState] = useState<DataGrid.Table.SortEntry[]>(standardSortering)
  const sorterteRader = useMemo(() => sorterRader(rader, sortState), [rader, sortState])

  return (
    <VStack gap="space-8">
      {topContent}
      <DataGrid
        columns={kolonner}
        data={sorterteRader}
        getRowId={getRowId}
        selection={tilRadValg<T>({ valgteRader, onValgteRaderChange })}
        defaultSettings={{ rowDensity: 'tight', textSize: 'small', zebraStripes: true }}
      >
        <DataGrid.Table<T>
          aria-label={ariaLabel}
          layout="auto"
          stickyHeader={false}
          selectionTrigger="control"
          sorting={{ sortOrder: sortState, onSortOrderChange: setSortState }}
          emptyContent={<BodyShort size="small">{tomTekst}</BodyShort>}
        />
      </DataGrid>
    </VStack>
  )
}
