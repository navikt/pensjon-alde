import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo } from 'react'
import { formatDateToNorwegian } from '~/utils/date'
import type { Barn } from '../types'
import type { Landnavn } from './landnavn'
import { SorterbarTabell } from './SorterbarTabell'

const tomVerdi = '–'
const dato = (verdi: string | null) => formatDateToNorwegian(verdi) || tomVerdi

export interface BarnRad {
  id: string
  foedselsdato: string | null
  doedsdato: string | null
  foedeland: string | null
}

export function tilBarnRader(barn: Barn[], landnavn: Landnavn): BarnRad[] {
  return barn.map((b, i) => ({
    id: String(i),
    foedselsdato: b.foedselsdato,
    doedsdato: b.doedsdato,
    foedeland: landnavn(b.foedeland),
  }))
}

const kolonner: DataGrid.Columns<BarnRad> = [
  {
    id: 'foedselsdato',
    header: 'Fødselsdato',
    isRowHeader: true,
    isSortable: true,
    bodyCell: rad => dato(rad.foedselsdato),
  },
  { id: 'foedeland', header: 'Fødeland', isSortable: true, bodyCell: rad => rad.foedeland ?? tomVerdi },
  { id: 'doedsdato', header: 'Dødsdato', isSortable: true, bodyCell: rad => dato(rad.doedsdato) },
]

/** Barna til søker fra PDL. */
export function BarnTabell({ barn, landnavn }: { barn: Barn[]; landnavn: Landnavn }) {
  const rader = useMemo(() => tilBarnRader(barn, landnavn), [barn, landnavn])

  return (
    <SorterbarTabell
      ariaLabel="Barn"
      kolonner={kolonner}
      rader={rader}
      getRowId={rad => rad.id}
      tomTekst="Ingen barn registrert i PDL."
      standardSortering={[{ columnId: 'foedselsdato', direction: 'asc' }]}
    />
  )
}
