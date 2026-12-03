import { Tag } from '@navikt/ds-react'
import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo } from 'react'
import type { RadValgProps } from '~/components/opptjening/rad-valg'
import { formatCurrencyNok } from '~/utils/currency'
import { SorterbarTabell } from './SorterbarTabell'
import type { OpptjeningAr } from './types'
import { type OpptjeningArRad, tilOpptjeningArRader } from './utland-rader'

const tomVerdi = '–'
const poengFormat = new Intl.NumberFormat('nb-NO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const belop = (verdi: number | null) => (verdi != null ? formatCurrencyNok(verdi) : tomVerdi)

const kolonner: DataGrid.Columns<OpptjeningArRad> = [
  { id: 'ar', header: 'År', isRowHeader: true, isSortable: true, bodyCell: rad => rad.ar },
  {
    id: 'pensjonsgivendeInntekt',
    header: 'Pensjonsgivende inntekt',
    align: 'right',
    isSortable: true,
    bodyCell: rad => belop(rad.pensjonsgivendeInntekt),
  },
  { id: 'grunnbelop', header: 'Grunnbeløp (G)', align: 'right', bodyCell: rad => belop(rad.grunnbelop) },
  {
    id: 'pensjonspoeng',
    header: 'Pensjonspoeng',
    align: 'right',
    bodyCell: rad => (rad.pensjonspoeng != null ? poengFormat.format(rad.pensjonspoeng) : tomVerdi),
  },
  {
    id: 'merknad',
    header: 'Merknad',
    bodyCell: rad =>
      rad.merknad === 'UNDER_1G' ? (
        <Tag size="xsmall" variant="warning">
          Under 1 G – 0 poeng
        </Tag>
      ) : rad.merknad === 'INGEN_INNTEKT' ? (
        <Tag size="xsmall" variant="neutral">
          Ingen inntekt
        </Tag>
      ) : null,
  },
]

interface Props extends RadValgProps {
  opptjening: OpptjeningAr[]
}

/** År og pensjonsgivende inntekt fra Opptjeningsregisteret, med år under 1 G (0 pensjonspoeng) markert. */
export function OpptjeningArTabell({ opptjening, valgteRader, onValgteRaderChange }: Props) {
  const rader = useMemo(() => tilOpptjeningArRader(opptjening), [opptjening])

  return (
    <SorterbarTabell
      ariaLabel="Opptjening"
      kolonner={kolonner}
      rader={rader}
      getRowId={rad => rad.id}
      tomTekst="Ingen opptjening registrert i Opptjeningsregisteret."
      standardSortering={[{ columnId: 'ar', direction: 'desc' }]}
      valgteRader={valgteRader}
      onValgteRaderChange={onValgteRaderChange}
    />
  )
}
