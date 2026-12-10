import { isAfter, isValid, parseISO } from 'date-fns'
import type {
  ArMndDager,
  Kap19Periode,
  Kap20Periode,
  PeriodeData,
  PeriodeState,
  RegistrerTrygdetidVurdering,
} from './types'

/** En rad i trygdetidstabellen. Samme periode skrives til alle kapitlene som gjelder for bruker. */
export interface TrygdetidPeriode {
  uuid: string
  fomDato: string | null
  tomDato: string | null
  grunnlagKildeCode: string | null
  lengde: ArMndDager | null
}

/** Det som trengs for å koble perioder til opphold og validere dem. */
export interface Periode {
  uuid: string
  fomDato: string | null
  tomDato: string | null
  state?: PeriodeState
}

export type Kapittel = 'kapittel19' | 'kapittel20'
export type Kapitler = Record<Kapittel, boolean>

const KAPITLER: Kapittel[] = ['kapittel19', 'kapittel20']

/** Periodene i hvert kapittel som en rad i tabellen er laget fra. */
export interface Kobling {
  kapittel19?: Kap19Periode
  kapittel20?: Kap20Periode
}

export type Koblinger = Map<string, Kobling>

export type PeriodeFeil = Partial<Record<'fomDato' | 'tomDato', string>>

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

export function nyPeriode(uuid: string): TrygdetidPeriode {
  return { uuid, fomDato: null, tomDato: null, grunnlagKildeCode: 'SAKSB', lengde: null }
}

/**
 * Slår sammen periodene i kapitlene som gjelder til én tabell. Perioder i ulike kapitler kobles når de har samme uuid
 * (lagt til i tabellen) eller samme fra og med og til og med (fra PEN). Fjernede perioder vises ikke.
 */
export function tilTrygdetidstabell(
  vurdering: RegistrerTrygdetidVurdering | null,
  kapitler: Kapitler,
): { perioder: TrygdetidPeriode[]; koblinger: Koblinger } {
  const perioder: TrygdetidPeriode[] = []
  const koblinger: Koblinger = new Map()

  for (const kapittel of KAPITLER) {
    if (!kapitler[kapittel]) continue
    for (const periode of vurdering?.[kapittel].perioder ?? []) {
      if (periode.state === 'FJERNET') continue

      const ledige = perioder.filter(rad => !koblinger.get(rad.uuid)?.[kapittel])
      const rad =
        ledige.find(rad => rad.uuid === periode.uuid) ??
        ledige.find(rad => rad.fomDato === periode.fomDato && rad.tomDato === periode.tomDato)

      if (rad) {
        koblinger.set(rad.uuid, { ...koblinger.get(rad.uuid), [kapittel]: periode })
      } else {
        perioder.push({
          uuid: periode.uuid,
          fomDato: periode.fomDato,
          tomDato: periode.tomDato,
          grunnlagKildeCode: periode.grunnlagKildeCode,
          lengde: periode.lengde,
        })
        koblinger.set(periode.uuid, { [kapittel]: periode })
      }
    }
  }

  return { perioder, koblinger }
}

export function oppdaterPeriode(
  perioder: TrygdetidPeriode[],
  uuid: string,
  endring: Partial<Pick<TrygdetidPeriode, 'fomDato' | 'tomDato'>>,
): TrygdetidPeriode[] {
  return perioder.map(periode => (periode.uuid === uuid ? { ...periode, ...endring, lengde: null } : periode))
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

export function leggSammenLengde(a: ArMndDager | null, b: ArMndDager | null): ArMndDager | null {
  if (!a || !b) return null
  return { ar: a.ar + b.ar, mnd: a.mnd + b.mnd, dager: a.dager + b.dager }
}

export function totalLengde(perioder: Kap20Periode[]): ArMndDager | null {
  return perioder
    .filter(periode => periode.state !== 'FJERNET')
    .reduce<ArMndDager | null>((sum, periode) => leggSammenLengde(sum, periode.lengde), { ar: 0, mnd: 0, dager: 0 })
}

function medDatoer<T extends Kap20Periode>(periode: T, rad: TrygdetidPeriode): T {
  const erUendret = periode.fomDato === rad.fomDato && periode.tomDato === rad.tomDato
  return { ...periode, fomDato: rad.fomDato, tomDato: rad.tomDato, lengde: erUendret ? periode.lengde : null }
}

function tilKapittel<T extends Kap20Periode>(
  kapittel: Kapittel,
  perioder: TrygdetidPeriode[],
  koblinger: Koblinger,
  opprinnelige: T[],
  ny: (uuid: string) => T,
): PeriodeData<T> {
  const radFor = new Map<string, TrygdetidPeriode>()
  for (const rad of perioder) {
    const koblet = koblinger.get(rad.uuid)?.[kapittel]
    if (koblet) radFor.set(koblet.uuid, rad)
  }

  const eksisterende = opprinnelige.flatMap<T>(periode => {
    const rad = radFor.get(periode.uuid)
    if (rad) return [medDatoer(periode, rad)]
    if (periode.state === 'LAGT_TIL') return []
    return [{ ...periode, state: 'FJERNET' }]
  })
  const nye = perioder
    .filter(rad => !koblinger.get(rad.uuid)?.[kapittel])
    .map(rad => ({ ...ny(rad.uuid), fomDato: rad.fomDato, tomDato: rad.tomDato }))

  const resultat = [...eksisterende, ...nye]
  return { perioder: resultat, lengde: totalLengde(resultat) }
}

/**
 * Skriver periodene i tabellen til kapitlene som gjelder. Perioder fra PEN som er fjernet fra tabellen markeres som
 * FJERNET, mens perioder lagt til i tabellen fjernes helt. Kapitler som ikke gjelder sendes uendret.
 */
export function tilVurderingPayload(
  perioder: TrygdetidPeriode[],
  koblinger: Koblinger,
  kapitler: Kapitler,
  opprinnelig: RegistrerTrygdetidVurdering | null,
): RegistrerTrygdetidVurdering {
  const tom = { perioder: [], lengde: null }
  const kapittel19 = kapitler.kapittel19
    ? tilKapittel('kapittel19', perioder, koblinger, opprinnelig?.kapittel19.perioder ?? [], nyKap19Periode)
    : (opprinnelig?.kapittel19 ?? tom)
  const kapittel20 = kapitler.kapittel20
    ? tilKapittel('kapittel20', perioder, koblinger, opprinnelig?.kapittel20.perioder ?? [], nyKap20Periode)
    : (opprinnelig?.kapittel20 ?? tom)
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
