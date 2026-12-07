import { isAfter, isValid, parseISO } from 'date-fns'
import type { ArMndDager, Kap19Periode, Kap20Periode, PeriodeData, RegistrerTrygdetidVurdering } from './types'

export type Periode = Kap19Periode | Kap20Periode

export type PeriodeStatus = 'UENDRET' | 'ENDRET' | 'LAGT_TIL' | 'FJERNET'

export type PeriodeFeil = Partial<Record<'fomDato' | 'tomDato', string>>

const REDIGERBARE_FELTER = ['fomDato', 'tomDato', 'poengIInnAr', 'poengIUtAr'] as const

function nyPeriodeBase(uuid: string): Kap20Periode {
  return {
    uuid,
    trygdetidsgrunnlagId: null,
    state: 'LAGT_TIL',
    land: 'NOR',
    fomDato: null,
    tomDato: null,
    endretAv: null,
    grunnlagKildeCode: 'SAKSB',
    versjon: null,
    lengde: null,
  }
}

export function nyKap19Periode(uuid: string): Kap19Periode {
  return { ...nyPeriodeBase(uuid), poengIInnAr: false, poengIUtAr: false }
}

export function nyKap20Periode(uuid: string): Kap20Periode {
  return nyPeriodeBase(uuid)
}

export function oppdaterPeriode<T extends Periode>(perioder: T[], uuid: string, endring: Partial<T>): T[] {
  return perioder.map(periode => (periode.uuid === uuid ? { ...periode, ...endring } : periode))
}

export function fjernPeriode<T extends Periode>(perioder: T[], uuid: string): T[] {
  return perioder.flatMap(periode => {
    if (periode.uuid !== uuid) return [periode]
    if (periode.state === 'LAGT_TIL') return []
    return [{ ...periode, state: 'FJERNET' as const }]
  })
}

export function angreFjernPeriode<T extends Periode>(perioder: T[], uuid: string): T[] {
  return perioder.map(periode =>
    periode.uuid === uuid && periode.state === 'FJERNET' ? { ...periode, state: 'UENDRET' } : periode,
  )
}

export function finnPeriodeStatus<T extends Periode>(periode: T, original: T | undefined): PeriodeStatus {
  if (periode.state === 'LAGT_TIL' || periode.state === 'FJERNET') return periode.state
  if (!original) return 'UENDRET'
  const erEndret = REDIGERBARE_FELTER.some(
    felt => (periode as Partial<Kap19Periode>)[felt] !== (original as Partial<Kap19Periode>)[felt],
  )
  return erEndret ? 'ENDRET' : 'UENDRET'
}

export function validerPeriode(periode: Periode): PeriodeFeil {
  if (periode.state === 'FJERNET') return {}

  const feil: PeriodeFeil = {}
  const fom = periode.fomDato ? parseISO(periode.fomDato) : null
  const tom = periode.tomDato ? parseISO(periode.tomDato) : null

  if (!fom || !isValid(fom)) feil.fomDato = 'Fra og med må fylles ut'
  if (!tom || !isValid(tom)) feil.tomDato = 'Til og med må fylles ut'
  if (fom && tom && isValid(fom) && isValid(tom) && isAfter(fom, tom)) {
    feil.tomDato = 'Til og med kan ikke være før fra og med'
  }

  return feil
}

export function harFeil(perioder: Periode[]): boolean {
  return perioder.some(periode => Object.keys(validerPeriode(periode)).length > 0)
}

export function leggSammenLengde(a: ArMndDager | null, b: ArMndDager | null): ArMndDager | null {
  if (!a || !b) return null
  return { ar: a.ar + b.ar, mnd: a.mnd + b.mnd, dager: a.dager + b.dager }
}

export function totalLengde(perioder: Periode[]): ArMndDager | null {
  return perioder
    .filter(periode => periode.state !== 'FJERNET')
    .reduce<ArMndDager | null>((sum, periode) => leggSammenLengde(sum, periode.lengde), { ar: 0, mnd: 0, dager: 0 })
}

function tilPeriodeData<T extends Periode>(perioder: T[]): PeriodeData<T> {
  return { perioder, lengde: totalLengde(perioder) }
}

export function tilVurderingPayload(
  kap19Perioder: Kap19Periode[],
  kap20Perioder: Kap20Periode[],
): RegistrerTrygdetidVurdering {
  const kapittel19 = tilPeriodeData(kap19Perioder)
  const kapittel20 = tilPeriodeData(kap20Perioder)
  return { kapittel19, kapittel20, lengde: leggSammenLengde(kapittel19.lengde, kapittel20.lengde) }
}

function erPeriodeData(verdi: unknown): verdi is PeriodeData<never> {
  return !!verdi && typeof verdi === 'object' && Array.isArray((verdi as PeriodeData<unknown>).perioder)
}

function tilVurdering(verdi: unknown): RegistrerTrygdetidVurdering | null {
  if (!verdi || typeof verdi !== 'object') return null
  const { kapittel19, kapittel20, lengde = null } = verdi as Partial<RegistrerTrygdetidVurdering>
  if (!erPeriodeData(kapittel19) || !erPeriodeData(kapittel20)) return null
  return { kapittel19, kapittel20, lengde }
}

function parseJson(verdi: string): unknown {
  try {
    return JSON.parse(verdi)
  } catch {
    return null
  }
}

export function parseVurdering(verdi: FormDataEntryValue | null): RegistrerTrygdetidVurdering | null {
  if (typeof verdi !== 'string') return null
  return tilVurdering(parseJson(verdi))
}
