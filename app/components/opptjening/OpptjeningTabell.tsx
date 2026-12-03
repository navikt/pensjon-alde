import { BodyShort, Table } from '@navikt/ds-react'
import { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo, useState } from 'react'
import { formatCurrencyNok } from '~/utils/currency'
import { formatDateToNorwegian } from '~/utils/date'
import { sorterRader } from '~/utils/sorter-rader'
import type { BeholdningOppforing } from './beholdning-rader'
import { type OpptjeningRad, tilOpptjeningRader } from './opptjening-rader'
import { type RadValgProps, tilRadValg } from './rad-valg'
import type { Beholdning, Pensjonspoeng } from './types'

const tomVerdi = '–'
const poengFormat = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const formaterPoeng = (poeng: number | null) => (poeng != null ? poengFormat.format(poeng) : tomVerdi)
const formaterBelop = (belop: number | null) => (belop != null ? formatCurrencyNok(belop) : tomVerdi)

const formaterEndring = (endring: number | null) => {
  if (endring == null) return tomVerdi
  return endring > 0 ? `+${formatCurrencyNok(endring)}` : formatCurrencyNok(endring)
}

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
    id: 'beholdningInn',
    header: 'Beholdning 1.1.',
    align: 'right',
    bodyCell: rad => formaterBelop(rad.beholdningInn),
  },
  {
    id: 'beholdningUt',
    header: 'Beholdning 31.12.',
    align: 'right',
    bodyCell: rad => formaterBelop(rad.beholdningUt),
  },
  {
    id: 'sisteRegistrertDato',
    header: 'Siste registrert dato',
    bodyCell: rad => formatDateToNorwegian(rad.sisteRegistrertDato) || tomVerdi,
  },
]

function BeholdningDetaljer({ ar, oppforinger }: { ar: number; oppforinger: BeholdningOppforing[] }) {
  return (
    <Table size="small" aria-label={`Pensjonsbeholdning ${ar}`}>
      <Table.Header>
        <Table.Row>
          <Table.HeaderCell scope="col">Fra og med</Table.HeaderCell>
          <Table.HeaderCell scope="col">Til og med</Table.HeaderCell>
          <Table.HeaderCell scope="col" align="right">
            Pensjonsbeholdning
          </Table.HeaderCell>
          <Table.HeaderCell scope="col" align="right">
            Endring
          </Table.HeaderCell>
          <Table.HeaderCell scope="col">Årsak</Table.HeaderCell>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {oppforinger.map(oppforing => (
          <Table.Row key={oppforing.id}>
            <Table.DataCell>{formatDateToNorwegian(oppforing.fomDato) || tomVerdi}</Table.DataCell>
            <Table.DataCell>{formatDateToNorwegian(oppforing.tomDato) || tomVerdi}</Table.DataCell>
            <Table.DataCell align="right">{formaterBelop(oppforing.belop)}</Table.DataCell>
            <Table.DataCell align="right">{formaterEndring(oppforing.endring)}</Table.DataCell>
            <Table.DataCell>{oppforing.oppdateringArsak ?? tomVerdi}</Table.DataCell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  )
}

interface Props extends RadValgProps {
  pensjonspoeng: Pensjonspoeng[]
  beholdninger: Beholdning[]
}

const standardSortering: DataGrid.Table.SortEntry[] = [{ columnId: 'ar', direction: 'desc' }]

/** Pensjonspoeng og pensjonsbeholdning per år, med beholdningsoppføringene for året i detaljpanelet. */
export default function OpptjeningTabell({ pensjonspoeng, beholdninger, valgteRader, onValgteRaderChange }: Props) {
  const [sortState, setSortState] = useState<DataGrid.Table.SortEntry[]>(standardSortering)

  const rader = useMemo(() => tilOpptjeningRader(pensjonspoeng, beholdninger), [pensjonspoeng, beholdninger])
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
        aria-label="Pensjonspoeng og pensjonsbeholdning"
        layout="auto"
        stickyHeader={false}
        selectionTrigger="control"
        sorting={{ sortOrder: sortState, onSortOrderChange: handleSortOrderChange }}
        detailsPanel={{
          getContent: rad => <BeholdningDetaljer ar={rad.ar} oppforinger={rad.beholdningOppforinger} />,
          isRowExpandable: rad => rad.beholdningOppforinger.length > 0,
          showExpandAll: true,
        }}
        emptyContent={<BodyShort size="small">Ingen pensjonspoeng eller pensjonsbeholdning registrert.</BodyShort>}
      />
    </DataGrid>
  )
}
