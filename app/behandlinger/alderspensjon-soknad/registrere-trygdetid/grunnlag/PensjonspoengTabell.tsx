import { BodyShort } from '@navikt/ds-react'
import { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo, useState } from 'react'
import { formatCurrencyNok } from '~/utils/currency'
import { sorterRader } from '~/utils/sorter-rader'
import type { Pensjonspoeng } from '../types'
import { type PensjonspoengRad, tilPensjonspoengRader } from './pensjonspoeng-rader'
import { type RadValgProps, tilRadValg } from './rad-valg'

const tomVerdi = '–'
const poengFormat = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formaterPoeng = (poeng: number | null) => (poeng != null ? poengFormat.format(poeng) : tomVerdi)
const formaterBelop = (belop: number | null) => (belop != null ? formatCurrencyNok(belop) : tomVerdi)

type OpptjeningRad = PensjonspoengRad & { id: string }

const kolonner: DataGrid.Columns<OpptjeningRad> = [
  {
    id: 'ar',
    header: 'År',
    isRowHeader: true,
    isSortable: true,
    bodyCell: rad => rad.ar,
  },
  {
    id: 'pensjonsgivendeInntekt',
    header: 'Pensjonsgivende inntekt',
    align: 'right',
    bodyCell: rad => formaterBelop(rad.pensjonsgivendeInntekt),
  },
  {
    id: 'pensjonspoeng',
    header: 'Pensjonspoeng',
    align: 'right',
    bodyCell: rad => formaterPoeng(rad.pensjonspoeng),
  },
  {
    id: 'omsorgspoeng',
    header: 'Omsorgspoeng',
    align: 'right',
    bodyCell: rad => formaterPoeng(rad.omsorgspoeng),
  },
  {
    id: 'epsOmsorgspoeng',
    header: 'EPS omsorgspoeng',
    bodyCell: rad => (rad.epsOmsorgspoeng ? 'Ja' : tomVerdi),
  },
]

interface Props extends RadValgProps {
  pensjonspoeng: Pensjonspoeng[]
  /** År der EPS (annen forelder til felles barn) har fått omsorgspoeng */
  epsOmsorgspoengAr?: number[]
}

const standardSortering: DataGrid.Table.SortEntry[] = [{ columnId: 'ar', direction: 'desc' }]

/** Pensjonsgivende inntekt, pensjonspoeng og omsorgspoeng per år, og om EPS har fått omsorgspoeng samme år. */
export default function PensjonspoengTabell({
  pensjonspoeng,
  epsOmsorgspoengAr,
  valgteRader,
  onValgteRaderChange,
}: Props) {
  const [sortState, setSortState] = useState<DataGrid.Table.SortEntry[]>(standardSortering)

  const rader = useMemo(
    () => tilPensjonspoengRader(pensjonspoeng, epsOmsorgspoengAr).map(rad => ({ ...rad, id: rad.ar.toString() })),
    [pensjonspoeng, epsOmsorgspoengAr],
  )
  const sorterteRader = useMemo(() => sorterRader(rader, sortState), [rader, sortState])

  const handleSortOrderChange: DataGrid.Table.Sorting['onSortOrderChange'] = newSortOrder => {
    setSortState(newSortOrder)
  }

  return (
    <DataGrid
      columns={kolonner}
      data={sorterteRader}
      getRowId={rad => rad.id}
      selection={tilRadValg<OpptjeningRad>({ valgteRader, onValgteRaderChange })}
      defaultSettings={{ rowDensity: 'tight', textSize: 'small', zebraStripes: true }}
    >
      <DataGrid.Table<OpptjeningRad>
        aria-label="Pensjonspoeng"
        layout="auto"
        stickyHeader={false}
        selectionTrigger="control"
        sorting={{ sortOrder: sortState, onSortOrderChange: handleSortOrderChange }}
        emptyContent={<BodyShort size="small">Ingen pensjonspoeng registrert.</BodyShort>}
      />
    </DataGrid>
  )
}
