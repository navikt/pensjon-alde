import { CheckmarkCircleIcon, ClockDashedIcon, ExclamationmarkTriangleIcon, TrashIcon } from '@navikt/aksel-icons'
import { Button, DatePicker, ErrorMessage, Heading, HStack, Loader, useDatepicker, VStack } from '@navikt/ds-react'
import { DataGrid } from '@navikt/ds-react/PREVIEW/DataGrid'
import { format } from 'date-fns'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { parseDate } from '~/utils/date'
import { BegrunnelseKnapp, PeriodeBegrunnelseModal } from './begrunnelse/PeriodeBegrunnelse'
import type { PeriodeBegrunnelse } from './begrunnelse/periode-begrunnelse'
import type { Landnavn } from './grunnlag/landnavn'
import type { MedlKodeverk } from './grunnlag/medl-kodeverk'
import { beregnLengde } from './lengde'
import type { Lagringsstatus, RadFeil, TrygdetidPeriode } from './trygdetid-perioder'
import type { ArMndDager } from './types'

const IKON_STØRRELSE = '1.25rem'

const LAGRINGSSTATUS: Record<Lagringsstatus, { tekst: string; ikon: (tekst: string) => ReactNode }> = {
  LAGRET: {
    tekst: 'Lagret',
    ikon: tekst => (
      <CheckmarkCircleIcon title={tekst} color="var(--ax-text-success-decoration)" fontSize={IKON_STØRRELSE} />
    ),
  },
  LAGRER: {
    tekst: 'Lagrer',
    ikon: tekst => <Loader size="xsmall" title={tekst} />,
  },
  IKKE_LAGRET: {
    tekst: 'Ikke lagret',
    ikon: tekst => <ClockDashedIcon title={tekst} color="var(--ax-text-neutral-subtle)" fontSize={IKON_STØRRELSE} />,
  },
  FEILET: {
    tekst: 'Lagring feilet',
    ikon: tekst => (
      <ExclamationmarkTriangleIcon title={tekst} color="var(--ax-text-danger-decoration)" fontSize={IKON_STØRRELSE} />
    ),
  },
}

function DatoCelle({
  label,
  value,
  error,
  readOnly,
  onChange,
}: {
  label: string
  value: string | null
  error?: string
  readOnly: boolean
  onChange: (verdi: string | null) => void
}) {
  const sistSendt = useRef(value)
  const { inputProps, datepickerProps, setSelected } = useDatepicker({
    defaultSelected: parseDate(value) ?? undefined,
    onDateChange: dato => {
      const verdi = dato ? format(dato, 'yyyy-MM-dd') : null
      sistSendt.current = verdi
      onChange(verdi)
    },
  })

  useEffect(() => {
    if (value === sistSendt.current) return
    sistSendt.current = value
    setSelected(parseDate(value) ?? undefined)
  }, [value, setSelected])

  return (
    <DatePicker dropdownCaption {...datepickerProps}>
      <DatePicker.Input {...inputProps} label={label} hideLabel size="small" readOnly={readOnly} error={error} />
    </DatePicker>
  )
}

export function formatLengde({ ar, mnd, dager }: ArMndDager) {
  return `${ar} år, ${mnd} mnd, ${dager} dager`
}

type PeriodeTabellProps = {
  tittel: string
  perioder: TrygdetidPeriode[]
  readOnly: boolean
  /** Valideringsfeil fra PEN for raden. */
  backendfeil?: (periode: TrygdetidPeriode) => RadFeil
  lagringsstatus: (periode: TrygdetidPeriode) => Lagringsstatus
  /** Grunnlaget som støtter perioden. Utelates for å skjule kolonnen. */
  begrunnelse?: (periode: TrygdetidPeriode) => PeriodeBegrunnelse
  landnavn: Landnavn
  medlKodeverk: MedlKodeverk
  onOppdater: (uuid: string, endring: Partial<Pick<TrygdetidPeriode, 'fomDato' | 'tomDato'>>) => void
  onFjern: (uuid: string) => void
  onLeggTil: () => void
}

export function PeriodeTabell({
  tittel,
  perioder,
  readOnly,
  backendfeil,
  lagringsstatus,
  begrunnelse,
  landnavn,
  medlKodeverk,
  onOppdater,
  onFjern,
  onLeggTil,
}: PeriodeTabellProps) {
  const [åpenUuid, setÅpenUuid] = useState<string | null>(null)
  const åpenPeriode = perioder.find(p => p.uuid === åpenUuid) ?? null
  const feilFor = (periode: TrygdetidPeriode): RadFeil => backendfeil?.(periode) ?? {}

  const kolonner: DataGrid.Columns<TrygdetidPeriode> = []

  if (!readOnly || begrunnelse) {
    kolonner.push({
      id: 'status',
      header: 'Status',
      bodyCell: periode => {
        const status = lagringsstatus(periode)
        const { tekst, ikon } = LAGRINGSSTATUS[status]
        return (
          <HStack gap="space-8" align="center" wrap={false}>
            {!readOnly && (
              <HStack width={IKON_STØRRELSE} justify="center" flexShrink="0" data-lagringsstatus={status}>
                {ikon(tekst)}
              </HStack>
            )}
            {begrunnelse && (
              <BegrunnelseKnapp begrunnelse={begrunnelse(periode)} onÅpne={() => setÅpenUuid(periode.uuid)} />
            )}
          </HStack>
        )
      },
    })
  }

  kolonner.push(
    {
      id: 'fomDato',
      header: 'Fra og med',
      isRowHeader: true,
      bodyCell: periode => (
        <DatoCelle
          label="Fra og med"
          value={periode.fomDato}
          readOnly={readOnly}
          error={feilFor(periode).fomDato}
          onChange={fomDato => onOppdater(periode.uuid, { fomDato })}
        />
      ),
    },
    {
      id: 'tomDato',
      header: 'Til og med',
      bodyCell: periode => (
        <DatoCelle
          label="Til og med"
          value={periode.tomDato}
          readOnly={readOnly}
          error={feilFor(periode).tomDato}
          onChange={tomDato => onOppdater(periode.uuid, { tomDato })}
        />
      ),
    },
    {
      id: 'trygdetid',
      header: 'Trygdetid',
      bodyCell: periode => {
        const lengde = beregnLengde(periode.fomDato, periode.tomDato)
        const periodefeil = feilFor(periode).periode
        return (
          <VStack gap="space-4">
            {lengde ? formatLengde(lengde) : '-'}
            {periodefeil && (
              <ErrorMessage size="small" data-periodefeil>
                {periodefeil}
              </ErrorMessage>
            )}
          </VStack>
        )
      },
    },
  )

  if (!readOnly) {
    kolonner.push({
      id: 'handlinger',
      header: 'Handlinger',
      headerCell: <span className="aksel-sr-only">Handlinger</span>,
      bodyCell: periode => (
        <Button
          type="button"
          size="xsmall"
          variant="tertiary"
          icon={<TrashIcon aria-hidden />}
          onClick={() => onFjern(periode.uuid)}
        >
          Fjern
        </Button>
      ),
    })
  }

  return (
    <VStack gap="space-8">
      <HStack justify="space-between" align="center">
        <Heading size="xsmall" level="2">
          {tittel}
        </Heading>
        {!readOnly && (
          <Button type="button" size="small" variant="secondary" onClick={onLeggTil}>
            Legg til periode
          </Button>
        )}
      </HStack>
      <DataGrid columns={kolonner} data={perioder} getRowId={periode => periode.uuid}>
        <DataGrid.Table layout="auto" stickyHeader={false} emptyContent="Ingen perioder registrert" />
      </DataGrid>
      {begrunnelse && (
        <PeriodeBegrunnelseModal
          begrunnelse={åpenPeriode ? begrunnelse(åpenPeriode) : null}
          lengde={åpenPeriode ? beregnLengde(åpenPeriode.fomDato, åpenPeriode.tomDato) : null}
          landnavn={landnavn}
          medlKodeverk={medlKodeverk}
          onClose={() => setÅpenUuid(null)}
        />
      )}
    </VStack>
  )
}
