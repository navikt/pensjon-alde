import { Chips, Tag } from '@navikt/ds-react'
import type { DataGrid } from '@navikt/ds-react/PREVIEW'
import { useMemo, useState } from 'react'
import { formatDateToNorwegian } from '~/utils/date'
import type { Adressehistorikk } from '../types'
import type { Landnavn } from './landnavn'
import { SorterbarTabell } from './SorterbarTabell'
import { ADRESSETYPE_TEKST, type AdresseRad, type AdresseType, tilAdresseRader } from './utland-rader'

const tomVerdi = '–'
const dato = (verdi: string | null) => formatDateToNorwegian(verdi) || tomVerdi
const ALLE_TYPER: AdresseType[] = ['BOSTED', 'KONTAKT', 'OPPHOLD']

const kolonner: DataGrid.Columns<AdresseRad> = [
  {
    id: 'type',
    header: 'Type',
    isRowHeader: true,
    isSortable: true,
    bodyCell: rad => ADRESSETYPE_TEKST[rad.type],
  },
  {
    id: 'land',
    header: 'Land',
    isSortable: true,
    bodyCell: rad =>
      rad.utenlandsk ? (
        <Tag size="xsmall" variant="info">
          {rad.land ?? 'Utland'}
        </Tag>
      ) : (
        (rad.land ?? tomVerdi)
      ),
  },
  { id: 'adresse', header: 'Adresse', bodyCell: rad => rad.adresse ?? tomVerdi },
  { id: 'angittFlyttedato', header: 'Flyttedato', isSortable: true, bodyCell: rad => dato(rad.angittFlyttedato) },
  { id: 'fom', header: 'Fra og med', isSortable: true, bodyCell: rad => dato(rad.fom) },
  { id: 'tom', header: 'Til og med', bodyCell: rad => dato(rad.tom) },
  {
    id: 'historisk',
    header: 'Status',
    bodyCell: rad => (
      <Tag size="xsmall" variant={rad.historisk ? 'neutral' : 'success'}>
        {rad.historisk ? 'Historisk' : 'Gjeldende'}
      </Tag>
    ),
  },
]

/** Kombinert adressehistorikk fra PDL: bosted-, kontakt- og oppholdsadresser, norske og utenlandske. */
export function AdresseTabell({
  adressehistorikk,
  landnavn,
}: {
  adressehistorikk: Adressehistorikk | null | undefined
  landnavn: Landnavn
}) {
  const [valgteTyper, setValgteTyper] = useState<AdresseType[]>(ALLE_TYPER)
  const rader = useMemo(
    () => tilAdresseRader(adressehistorikk, landnavn, valgteTyper),
    [adressehistorikk, landnavn, valgteTyper],
  )

  const filter = (
    <Chips size="small" aria-label="Filtrer på adressetype">
      {ALLE_TYPER.map(type => {
        const valgt = valgteTyper.includes(type)
        return (
          <Chips.Toggle
            key={type}
            type="button"
            selected={valgt}
            onClick={() =>
              setValgteTyper(forrige =>
                // Minst én type må være valgt
                valgt ? (forrige.length > 1 ? forrige.filter(it => it !== type) : forrige) : [...forrige, type],
              )
            }
          >
            {ADRESSETYPE_TEKST[type]}
          </Chips.Toggle>
        )
      })}
    </Chips>
  )

  return (
    <SorterbarTabell
      ariaLabel="Adressehistorikk"
      kolonner={kolonner}
      rader={rader}
      getRowId={rad => rad.id}
      tomTekst="Ingen adresser registrert i PDL."
      standardSortering={[{ columnId: 'fom', direction: 'desc' }]}
      topContent={filter}
    />
  )
}
