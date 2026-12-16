import { BodyShort, VStack } from '@navikt/ds-react'
import { DataGrid } from '@navikt/ds-react/PREVIEW'
import { type ReactNode, useMemo, useState } from 'react'
import { type SortEntry, sorterRader } from '~/utils/sorter-rader'

interface Props<T extends object> {
  ariaLabel: string
  kolonner: DataGrid.Columns<T>
  rader: T[]
  getRowId: (rad: T) => string
  tomTekst: string
  /** Kolonne-id-er må tilsvare felt på raden for at sortering skal virke */
  standardSortering?: SortEntry[]
  topContent?: ReactNode
}

/** DataGrid-tabell med klientside-sortering, i samme stil som resten av Alde. */
export function SorterbarTabell<T extends object>({
  ariaLabel,
  kolonner,
  rader,
  getRowId,
  tomTekst,
  standardSortering = [],
  topContent,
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
        defaultSettings={{ rowDensity: 'tight', textSize: 'small', zebraStripes: true }}
      >
        <DataGrid.Table<T>
          aria-label={ariaLabel}
          layout="auto"
          stickyHeader={false}
          sorting={{ sortOrder: sortState, onSortOrderChange: setSortState }}
          emptyContent={<BodyShort size="small">{tomTekst}</BodyShort>}
        />
      </DataGrid>
    </VStack>
  )
}
