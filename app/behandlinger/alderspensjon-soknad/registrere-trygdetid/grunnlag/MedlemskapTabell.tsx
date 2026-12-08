import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo } from 'react'
import { formatDateToNorwegian } from '~/utils/date'
import type { Medlemskapsunntak } from '../types'
import type { Landnavn } from './landnavn'
import { lagMedlTerm, type MedlKodeverk } from './medl-kodeverk'
import { SorterbarTabell } from './SorterbarTabell'

const tomVerdi = '–'
const dato = (verdi: string | null) => formatDateToNorwegian(verdi) || tomVerdi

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

export function tilMedlemskapRader(
  perioder: Medlemskapsunntak[],
  landnavn: Landnavn,
  medlKodeverk: MedlKodeverk,
): MedlemskapRad[] {
  const term = lagMedlTerm(medlKodeverk)
  return perioder.map(periode => ({
    id: periode.periodeId.toString(),
    fom: periode.fom,
    tom: periode.tom,
    medlem: periode.medlem == null ? tomVerdi : periode.medlem ? 'Ja' : 'Nei',
    lovvalgsland: landnavn(periode.lovvalgsland),
    dekning: term('DekningMedl', periode.dekning),
    lovvalgstype: term('LovvalgMedl', periode.lovvalgstype),
    status: term('PeriodestatusMedl', periode.status),
    statusaarsak: term('StatusaarsakMedl', periode.statusaarsak),
    grunnlag: term('GrunnlagMedl', periode.grunnlag),
    kildesystem: term('KildesystemMedl', periode.kildesystem),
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
  medlKodeverk,
}: {
  medlemskapsunntak: Medlemskapsunntak[]
  landnavn: Landnavn
  medlKodeverk: MedlKodeverk
}) {
  const rader = useMemo(
    () => tilMedlemskapRader(medlemskapsunntak, landnavn, medlKodeverk),
    [medlemskapsunntak, landnavn, medlKodeverk],
  )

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
