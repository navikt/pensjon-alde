import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo } from 'react'
import { formatDateToNorwegian } from '~/utils/date'
import type { Innflytting, Utflytting } from '../types'
import type { Landnavn } from './landnavn'
import { SorterbarTabell } from './SorterbarTabell'
import { tilVandringRader, type VandringRad } from './utland-rader'

const tomVerdi = '–'
const dato = (verdi: string | null) => formatDateToNorwegian(verdi) || tomVerdi

const kolonner: DataGrid.Columns<VandringRad> = [
  { id: 'type', header: 'Type', isRowHeader: true, isSortable: true, bodyCell: rad => rad.type },
  { id: 'land', header: 'Fra/til land', isSortable: true, bodyCell: rad => rad.land ?? tomVerdi },
  { id: 'dato', header: 'Dato', isSortable: true, bodyCell: rad => dato(rad.dato) },
]

export function InnOgUtvandringTabell({
  innflytting,
  utflytting,
  landnavn,
}: {
  innflytting: Innflytting[]
  utflytting: Utflytting[]
  landnavn: Landnavn
}) {
  const rader = useMemo(() => tilVandringRader(innflytting, utflytting, landnavn), [innflytting, utflytting, landnavn])

  return (
    <SorterbarTabell
      ariaLabel="Inn- og utvandring"
      kolonner={kolonner}
      rader={rader}
      getRowId={rad => rad.id}
      tomTekst="Ingen inn- eller utflytting registrert i PDL."
      standardSortering={[{ columnId: 'dato', direction: 'desc' }]}
    />
  )
}
