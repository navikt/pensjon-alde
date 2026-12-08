import { ArrowUndoIcon, PlusIcon, TrashIcon } from '@navikt/aksel-icons'
import { Box, Button, DatePicker, Heading, HStack, Tag, useDatepicker, VStack } from '@navikt/ds-react'
import { DataGrid } from '@navikt/ds-react/PREVIEW/DataGrid'
import { format } from 'date-fns'
import { useEffect, useRef } from 'react'
import { parseDate } from '~/utils/date'
import {
  finnPeriodeStatus,
  type Periode,
  type PeriodeFeil,
  type PeriodeStatus,
  validerPeriode,
} from './trygdetid-perioder'
import type { ArMndDager } from './types'

const STATUS_TAG: Record<PeriodeStatus, { label: string; variant: 'neutral' | 'info' | 'success' | 'error' }> = {
  UENDRET: { label: 'Uendret', variant: 'neutral' },
  ENDRET: { label: 'Endret', variant: 'info' },
  LAGT_TIL: { label: 'Ny', variant: 'success' },
  FJERNET: { label: 'Fjernet', variant: 'error' },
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

type PeriodeTabellProps<T extends Periode> = {
  tittel: string
  perioder: T[]
  originale: Map<string, T>
  readOnly: boolean
  visValideringsfeil: boolean
  ekstraKolonner?: (
    oppdater: (uuid: string, endring: Partial<T>) => void,
    erLåst: (periode: T) => boolean,
  ) => DataGrid.Columns<T>
  onOppdater: (uuid: string, endring: Partial<T>) => void
  onFjern: (uuid: string) => void
  onAngreFjern: (uuid: string) => void
  onLeggTil: () => void
}

export function PeriodeTabell<T extends Periode>({
  tittel,
  perioder,
  originale,
  readOnly,
  visValideringsfeil,
  ekstraKolonner,
  onOppdater,
  onFjern,
  onAngreFjern,
  onLeggTil,
}: PeriodeTabellProps<T>) {
  const erLåst = (periode: T) => readOnly || periode.state === 'FJERNET'
  const feilFor = (periode: T): PeriodeFeil => (visValideringsfeil ? validerPeriode(periode) : {})
  const statusFor = (periode: T) => finnPeriodeStatus(periode, originale.get(periode.uuid))

  const kolonner: DataGrid.Columns<T> = [
    {
      id: 'status',
      header: 'Status',
      width: { value: '8ch' },
      headerCell: <Box width="8ch">Status</Box>,
      bodyCell: periode => {
        const { label, variant } = STATUS_TAG[statusFor(periode)]
        return (
          <Box width="8ch">
            <Tag variant={variant}>{label}</Tag>
          </Box>
        )
      },
    },
    {
      id: 'fomDato',
      header: 'Fra og med',
      isRowHeader: true,
      bodyCell: periode => (
        <DatoCelle
          label="Fra og med"
          value={periode.fomDato}
          readOnly={erLåst(periode)}
          error={feilFor(periode).fomDato}
          onChange={fomDato => onOppdater(periode.uuid, { fomDato } as Partial<T>)}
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
          readOnly={erLåst(periode)}
          error={feilFor(periode).tomDato}
          onChange={tomDato => onOppdater(periode.uuid, { tomDato } as Partial<T>)}
        />
      ),
    },
    ...(ekstraKolonner?.(onOppdater, erLåst) ?? []),
    {
      id: 'trygdetid',
      header: 'Trygdetid',
      bodyCell: periode => (statusFor(periode) === 'UENDRET' && periode.lengde ? formatLengde(periode.lengde) : '-'),
    },
    {
      id: 'kilde',
      header: 'Kilde',
      bodyCell: periode => periode.grunnlagKildeCode ?? '-',
    },
  ]

  if (!readOnly) {
    kolonner.push({
      id: 'handlinger',
      header: 'Handlinger',
      bodyCell: periode =>
        periode.state === 'FJERNET' ? (
          <Button
            type="button"
            size="xsmall"
            variant="tertiary"
            icon={<ArrowUndoIcon aria-hidden />}
            onClick={() => onAngreFjern(periode.uuid)}
          >
            Angre
          </Button>
        ) : (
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
          <Button type="button" size="small" variant="secondary" icon={<PlusIcon aria-hidden />} onClick={onLeggTil}>
            Legg til periode
          </Button>
        )}
      </HStack>
      <DataGrid columns={kolonner} data={perioder} getRowId={periode => periode.uuid}>
        <DataGrid.Table layout="auto" stickyHeader={false} emptyContent="Ingen perioder registrert" />
      </DataGrid>
    </VStack>
  )
}
