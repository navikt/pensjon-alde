import { isAfter, isValid, parseISO } from 'date-fns'
import type { PeriodeData, PeriodeState, RegistrerTrygdetidVurdering, TrygdetidPeriodeDto } from './types'

/** En rad i trygdetidstabellen. Hver rad svarer til én periode fra PEN, koblet på `uuid`. */
export interface TrygdetidPeriode {
  uuid: string
  fomDato: string | null
  tomDato: string | null
  grunnlagKildeCode: string | null
}

/** Det som trengs for å koble perioder til opphold og validere dem. */
export interface Periode {
  uuid: string
  fomDato: string | null
  tomDato: string | null
  state?: PeriodeState
}

export type PeriodeFeil = Partial<Record<'fomDato' | 'tomDato', string>>

/** En periode lagt til av saksbehandler, med verdiene PEN krever. */
export function nyPeriodeDto(uuid: string): TrygdetidPeriodeDto {
  return {
    uuid,
    trygdetidsgrunnlagId: null,
    state: 'LAGT_TIL',
    land: 'NOR',
    fomDato: null,
    tomDato: null,
    poengIInnAr: false,
    poengIUtAr: false,
    ikkeProRata: false,
    endretAv: null,
    grunnlagKildeCode: 'SAKSB',
    versjon: null,
  }
}

export function nyPeriode(uuid: string): TrygdetidPeriode {
  return { uuid, fomDato: null, tomDato: null, grunnlagKildeCode: 'SAKSB' }
}

/** Periodene i tabellen. Fjernede perioder vises ikke. */
export function tilTrygdetidstabell(perioder: PeriodeData<TrygdetidPeriodeDto>): TrygdetidPeriode[] {
  return perioder.perioder
    .filter(periode => periode.state !== 'FJERNET')
    .map(({ uuid, fomDato, tomDato, grunnlagKildeCode }) => ({ uuid, fomDato, tomDato, grunnlagKildeCode }))
}

export function oppdaterPeriode(
  perioder: TrygdetidPeriode[],
  uuid: string,
  endring: Partial<Pick<TrygdetidPeriode, 'fomDato' | 'tomDato'>>,
): TrygdetidPeriode[] {
  return perioder.map(periode => (periode.uuid === uuid ? { ...periode, ...endring } : periode))
}

export function fjernPeriode(perioder: TrygdetidPeriode[], uuid: string): TrygdetidPeriode[] {
  return perioder.filter(periode => periode.uuid !== uuid)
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

/** Fritekstfeltene i vurderingen. */
export interface Tekster {
  begrunnelse: string | null
  tekstIBrev: string | null
}

/** Tekstene slik de ble lagret sist, eller tomme når det ikke finnes noen vurdering. */
export function tilTekster(vurdering: RegistrerTrygdetidVurdering | null): Tekster {
  return { begrunnelse: vurdering?.begrunnelse ?? null, tekstIBrev: vurdering?.tekstIBrev ?? null }
}

/**
 * Skriver radene i tabellen tilbake til periodene fra PEN. Endrede datoer settes på perioden med samme uuid. Perioder fra
 * PEN som er fjernet fra tabellen markeres som FJERNET, mens perioder lagt til i tabellen fjernes helt. Begrunnelsen
 * beholdes fra den opprinnelige vurderingen når den ikke er oppgitt.
 *
 * `tekstIBrev` sendes ikke ennå: PEN kjenner ikke feltet og avviser vurderingen hvis det er med.
 */
export function tilVurderingPayload(
  rader: TrygdetidPeriode[],
  opprinnelig: RegistrerTrygdetidVurdering,
  tekster: Partial<Tekster> = {},
): RegistrerTrygdetidVurdering {
  const radFor = new Map(rader.map(rad => [rad.uuid, rad]))
  const opprinnelige = opprinnelig.perioder.perioder

  const eksisterende = opprinnelige.flatMap<TrygdetidPeriodeDto>(periode => {
    const rad = radFor.get(periode.uuid)
    if (rad) return [{ ...periode, fomDato: rad.fomDato, tomDato: rad.tomDato }]
    if (periode.state === 'LAGT_TIL') return []
    return [{ ...periode, state: 'FJERNET' }]
  })

  const kjente = new Set(opprinnelige.map(periode => periode.uuid))
  const nye = rader
    .filter(rad => !kjente.has(rad.uuid))
    .map(rad => ({ ...nyPeriodeDto(rad.uuid), fomDato: rad.fomDato, tomDato: rad.tomDato }))

  return {
    perioder: { perioder: [...eksisterende, ...nye] },
    begrunnelse: tekster.begrunnelse !== undefined ? tekster.begrunnelse : tilTekster(opprinnelig).begrunnelse,
  }
}

function erPeriodeData(verdi: unknown): verdi is PeriodeData<TrygdetidPeriodeDto> {
  return !!verdi && typeof verdi === 'object' && Array.isArray((verdi as PeriodeData<unknown>).perioder)
}

const tekstEllerNull = (verdi: unknown) => (typeof verdi === 'string' ? verdi : null)

function tilVurdering(verdi: unknown): RegistrerTrygdetidVurdering | null {
  if (!verdi || typeof verdi !== 'object') return null
  const { perioder, begrunnelse } = verdi as Partial<RegistrerTrygdetidVurdering>
  if (!erPeriodeData(perioder)) return null
  return { perioder: { perioder: perioder.perioder }, begrunnelse: tekstEllerNull(begrunnelse) }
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

/* ---------- Lagringsstatus per rad ---------- */

export type Lagringsstatus = 'LAGRET' | 'LAGRER' | 'IKKE_LAGRET' | 'FEILET'

/** Det som lagres for en rad. Brukes til å avgjøre om raden er lagret. */
export function signatur(periode: TrygdetidPeriode): string {
  return `${periode.fomDato ?? ''}|${periode.tomDato ?? ''}`
}

export function signaturer(perioder: TrygdetidPeriode[]): Map<string, string> {
  return new Map(perioder.map(periode => [periode.uuid, signatur(periode)]))
}

export function finnLagringsstatus(
  periode: TrygdetidPeriode,
  {
    lagret,
    sendt,
    lagrer,
    feilet,
  }: { lagret: Map<string, string>; sendt: Map<string, string> | null; lagrer: boolean; feilet: boolean },
): Lagringsstatus {
  const gjeldende = signatur(periode)
  if (lagret.get(periode.uuid) === gjeldende) return 'LAGRET'
  if (sendt?.get(periode.uuid) === gjeldende) {
    if (lagrer) return 'LAGRER'
    if (feilet) return 'FEILET'
  }
  return 'IKKE_LAGRET'
}
