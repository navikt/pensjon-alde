import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo } from 'react'
import { formatDateToNorwegian } from '~/utils/date'
import type { Medlemskapsunntak } from '../types'
import type { Landnavn } from './landnavn'
import { SorterbarTabell } from './SorterbarTabell'

const tomVerdi = '–'
const dato = (verdi: string | null) => formatDateToNorwegian(verdi) || tomVerdi

const STATUS_TEKST: Record<string, string> = {
  GYLD: 'Gyldig',
  UAVK: 'Uavklart',
  AVST: 'Avvist',
}

const LOVVALG_TEKST: Record<string, string> = {
  ENDL: 'Endelig',
  FORL: 'Foreløpig',
  UAVK: 'Under avklaring',
}

export interface MedlemskapRad {
  id: string
  fom: string
  tom: string | null
  medlem: string
  lovvalgsland: string | null
  dekning: string | null
  lovvalgstype: string | null
  status: string | null
  statusaarsak: string | null
  grunnlag: string | null
  kildesystem: string | null
}

const tekst = (koder: Record<string, string>, kode: string | null) => (kode ? (koder[kode] ?? kode) : null)

export function tilMedlemskapRader(perioder: Medlemskapsunntak[], landnavn: Landnavn): MedlemskapRad[] {
  return perioder.map(periode => ({
    id: periode.periodeId.toString(),
    fom: periode.fom,
    tom: periode.tom,
    medlem: periode.medlem == null ? tomVerdi : periode.medlem ? 'Ja' : 'Nei',
    lovvalgsland: landnavn(periode.lovvalgsland),
    dekning: periode.dekning,
    lovvalgstype: tekst(LOVVALG_TEKST, periode.lovvalgstype),
    status: tekst(STATUS_TEKST, periode.status),
    statusaarsak: periode.statusaarsak,
    grunnlag: periode.grunnlag,
    kildesystem: periode.kildesystem,
  }))
}

const kolonner: DataGrid.Columns<MedlemskapRad> = [
  { id: 'fom', header: 'Fra og med', isRowHeader: true, isSortable: true, bodyCell: rad => dato(rad.fom) },
  { id: 'tom', header: 'Til og med', isSortable: true, bodyCell: rad => dato(rad.tom) },
  { id: 'medlem', header: 'Medlem', isSortable: true, bodyCell: rad => rad.medlem },
  { id: 'lovvalgsland', header: 'Lovvalgsland', isSortable: true, bodyCell: rad => rad.lovvalgsland ?? tomVerdi },
  { id: 'dekning', header: 'Dekning', isSortable: true, bodyCell: rad => rad.dekning ?? tomVerdi },
  { id: 'lovvalgstype', header: 'Lovvalg', isSortable: true, bodyCell: rad => rad.lovvalgstype ?? tomVerdi },
  {
    id: 'status',
    header: 'Status',
    isSortable: true,
    bodyCell: rad => (rad.statusaarsak ? `${rad.status ?? tomVerdi} (${rad.statusaarsak})` : (rad.status ?? tomVerdi)),
  },
  { id: 'grunnlag', header: 'Grunnlag', isSortable: true, bodyCell: rad => rad.grunnlag ?? tomVerdi },
  { id: 'kildesystem', header: 'Kilde', isSortable: true, bodyCell: rad => rad.kildesystem ?? tomVerdi },
]

export function MedlemskapTabell({
  medlemskapsunntak,
  landnavn,
}: {
  medlemskapsunntak: Medlemskapsunntak[]
  landnavn: Landnavn
}) {
  const rader = useMemo(() => tilMedlemskapRader(medlemskapsunntak, landnavn), [medlemskapsunntak, landnavn])

  return (
    <SorterbarTabell
      ariaLabel="Medlemskap i folketrygden (MEDL)"
      kolonner={kolonner}
      rader={rader}
      getRowId={rad => rad.id}
      tomTekst="Ingen perioder registrert i MEDL."
      standardSortering={[{ columnId: 'fom', direction: 'desc' }]}
    />
  )
}
