import {
  type AktivitetVurdering,
  type Validering,
  type VurderingInnsending,
  valideringsfeilForFelt,
} from '~/types/vurdering'
import type { RegistrerTrygdetidVurdering, TrygdetidPeriodeDto } from './types'

/** En rad i trygdetidstabellen. Hver rad svarer til én periode fra PEN, koblet på `uuid`. */
export interface TrygdetidPeriode {
  uuid: string
  fomDato: string | null
  tomDato: string | null
  grunnlagKildeCode: string | null
}

export type PeriodeFeil = Partial<Record<'fomDato' | 'tomDato', string>>

/** Feil fra PEN for én rad: på en av datoene, eller på perioden som helhet (f.eks. overlapp). */
export type RadFeil = PeriodeFeil & { periode?: string }

/**
 * Feltstien PEN bruker for hver periode, f.eks. `perioder[2]`. Indeksen viser til periodene i den lagrede vurderingen
 * (med fjernede perioder og nye perioder sist), ikke til rekkefølgen i tabellen, så vi kobler via `uuid`.
 */
export function finnFeltstier(lagret: RegistrerTrygdetidVurdering | null | undefined): Map<string, string> {
  return new Map((lagret?.perioder ?? []).map((periode, i) => [periode.uuid, `perioder[${i}]`]))
}

/** Valideringsfeilene fra PEN for perioden med feltstien `sti`: på en av datoene, eller på hele perioden. */
export function finnRadfeil(validering: Validering | null | undefined, sti: string | undefined): RadFeil {
  if (!sti) return {}
  const feil: RadFeil = {}
  for (const [nøkkel, felt] of [
    ['periode', sti],
    ['fomDato', `${sti}.fomDato`],
    ['tomDato', `${sti}.tomDato`],
  ] as const) {
    const melding = valideringsfeilForFelt(validering, felt)
    if (melding) feil[nøkkel] = melding
  }
  return feil
}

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
export function tilTrygdetidstabell(perioder: TrygdetidPeriodeDto[]): TrygdetidPeriode[] {
  return perioder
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

/** Fritekstfeltene i vurderingen. */
export interface Tekster {
  begrunnelse: string | null
  tekstIBrev: string | null
}

/** Tekstene slik de ble lagret sist, eller tomme når det ikke finnes noen vurdering. */
export function tilTekster(lagret: AktivitetVurdering<RegistrerTrygdetidVurdering> | null): Tekster {
  return { begrunnelse: lagret?.begrunnelse ?? null, tekstIBrev: lagret?.vurdering.tekstIBrev ?? null }
}

/**
 * Skriver radene i tabellen tilbake til periodene fra PEN. Endrede datoer settes på perioden med samme uuid. Perioder fra
 * PEN som er fjernet fra tabellen markeres som FJERNET, mens perioder lagt til i tabellen fjernes helt.
 *
 * `tekstIBrev` sendes ikke ennå: PEN kjenner ikke feltet og avviser vurderingen hvis det er med.
 */
export function tilVurderingPayload(
  rader: TrygdetidPeriode[],
  opprinnelig: RegistrerTrygdetidVurdering,
  tekster: Tekster,
): VurderingInnsending<RegistrerTrygdetidVurdering> {
  const radFor = new Map(rader.map(rad => [rad.uuid, rad]))
  const opprinnelige = opprinnelig.perioder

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
    data: { perioder: [...eksisterende, ...nye] },
    begrunnelse: tekster.begrunnelse,
  }
}

const tekstEllerNull = (verdi: unknown) => (typeof verdi === 'string' ? verdi : null)

function tilInnsending(verdi: unknown): VurderingInnsending<RegistrerTrygdetidVurdering> | null {
  if (!verdi || typeof verdi !== 'object') return null
  const { data, begrunnelse } = verdi as Partial<VurderingInnsending<Partial<RegistrerTrygdetidVurdering>>>
  if (!data || !Array.isArray(data.perioder)) return null
  return { data: { perioder: data.perioder }, begrunnelse: tekstEllerNull(begrunnelse) }
}

function parseJson(verdi: string): unknown {
  try {
    return JSON.parse(verdi)
  } catch {
    return null
  }
}

export function parseVurdering(
  verdi: FormDataEntryValue | null,
): VurderingInnsending<RegistrerTrygdetidVurdering> | null {
  if (typeof verdi !== 'string') return null
  return tilInnsending(parseJson(verdi))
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
