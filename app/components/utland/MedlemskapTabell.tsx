import { HStack, Tag } from '@navikt/ds-react'
import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo } from 'react'
import { formatDateToNorwegian } from '~/utils/date'
import { landnavn } from '~/utils/landkode'
import { SorterbarTabell } from './SorterbarTabell'
import type { Medlemskapsperiode } from './types'

const tomVerdi = '–'
const dato = (verdi: string | null) => formatDateToNorwegian(verdi) || tomVerdi

type MedlemskapRad = {
  id: string
  fom: string | null
  tom: string | null
  land: string | null
  lovvalgstype: string | null
  forelopig: boolean
  dekning: string | null
  grunnlag: string | null
  status: string | null
}

const kolonner: DataGrid.Columns<MedlemskapRad> = [
  { id: 'fom', header: 'Fra og med', isRowHeader: true, isSortable: true, bodyCell: rad => dato(rad.fom) },
  { id: 'tom', header: 'Til og med', isSortable: true, bodyCell: rad => dato(rad.tom) },
  { id: 'land', header: 'Land', isSortable: true, bodyCell: rad => rad.land ?? tomVerdi },
  {
    id: 'lovvalgstype',
    header: 'Lovvalg',
    bodyCell: rad => (
      <HStack gap="space-4" align="center" wrap={false}>
        <span>{rad.lovvalgstype ?? tomVerdi}</span>
        {rad.forelopig && (
          <Tag size="xsmall" variant="warning">
            Foreløpig
          </Tag>
        )}
      </HStack>
    ),
  },
  { id: 'dekning', header: 'Dekning', bodyCell: rad => rad.dekning ?? tomVerdi },
  { id: 'grunnlag', header: 'Grunnlag', bodyCell: rad => rad.grunnlag ?? tomVerdi },
  { id: 'status', header: 'Status', bodyCell: rad => rad.status ?? tomVerdi },
]

/** Medlemskapsperioder (unntak) fra MEDL, med endelig eller foreløpig lovvalg. */
export function MedlemskapTabell({ medlemskap }: { medlemskap: Medlemskapsperiode[] }) {
  const rader = useMemo(
    () =>
      medlemskap.map(
        (periode, indeks): MedlemskapRad => ({
          id: periode.periodeId?.toString() ?? `medl-${indeks}`,
          fom: periode.fom ?? null,
          tom: periode.tom ?? null,
          land: landnavn(periode.land),
          lovvalgstype: periode.lovvalgstype ?? null,
          forelopig: periode.forelopig,
          dekning: periode.dekning ?? null,
          grunnlag: periode.grunnlag ?? null,
          status: periode.status ?? null,
        }),
      ),
    [medlemskap],
  )

  return (
    <SorterbarTabell
      ariaLabel="Medlemskap i folketrygden"
      kolonner={kolonner}
      rader={rader}
      getRowId={rad => rad.id}
      tomTekst="Ingen medlemskapsperioder registrert i MEDL."
      standardSortering={[{ columnId: 'fom', direction: 'desc' }]}
    />
  )
}
