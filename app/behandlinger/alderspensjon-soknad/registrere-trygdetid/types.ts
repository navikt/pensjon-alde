import type { AktivitetTyper } from '~/types/aktivitet-typer'
import type { VurderingBase, VurderingRespons } from '~/types/vurdering'

/** Speiler PEN: registrer_trygdetid/A200_RegistrerTrygdetid.kt */

export type PeriodeState = 'UENDRET' | 'LAGT_TIL' | 'FJERNET'

export interface ArMndDager {
  ar: number
  mnd: number
  dager: number
}

/**
 * En trygdetidsperiode. PEN skriver samme periode til både kapittel 19 og 20.
 * Speiler PEN: `TrygdetidPeriode` i registrer_trygdetid/A200_RegistrerTrygdetid.kt
 */
export interface TrygdetidPeriodeDto {
  uuid: string
  trygdetidsgrunnlagId: number | null
  state: PeriodeState
  land: string // LandKode
  fomDato: string | null // LocalDate
  tomDato: string | null // LocalDate
  poengIInnAr: boolean
  poengIUtAr: boolean
  ikkeProRata: boolean
  endretAv: string | null
  grunnlagKildeCode: string | null // GrunnlagKildeCode
  versjon: number | null
}

export interface PeriodeData<T> {
  perioder: T[]
}

export interface RegistrerTrygdetidGrunnlag {
  dato16år: string
  dato66årsutgang: string
  pensjonspoeng: Pensjonspoeng[]
  perioder: PeriodeData<TrygdetidPeriodeDto>
  /** Barn fra PDL */
  barn: Barn[]
  /** År der en annen forelder til et felles barn har fått omsorgspoeng (barnets fødselsår til og med 18 år etter) */
  andreForeldresOmsorgspoengAar: number[]
  innflyttingsHistorikk: Innflytting[]
  utflyttingsHistorikk: Utflytting[]
  /** Utelates av PEN når den er null */
  adressehistorikk?: Adressehistorikk | null
  utenlandsopphold: Utenlandsopphold[]
  /** Medlemskapsperioder fra MEDL med status gyldig, uavklart eller avvist */
  medlemskapsunntak: Medlemskapsunntak[]
}

/** Speiler PEN: `RegistrerTrygdetidVurdering`. `begrunnelse` sendes ved siden av, se aktivitet-api. */
export interface RegistrerTrygdetidVurdering extends VurderingBase {
  perioder: PeriodeData<TrygdetidPeriodeDto>
  /** Fritekst som tas med i vedtaksbrevet. Vises i skjermbildet, men sendes ikke til PEN ennå (PEN mangler feltet). */
  tekstIBrev?: string | null
}

/** Barn fra PDL. Speiler PEN: registrer_trygdetid/A200_RegistrerTrygdetid.kt */
export interface Barn {
  foedselsdato: string | null // LocalDate
  doedsdato: string | null // LocalDate
  foedeland: string | null // LandKode (ISO 3166 alpha-3)
}

export interface UtenlandsoppholdChangeStamp {
  createdDate: string | null // LocalDate
  createdBy: string | null
  updatedDate: string | null // LocalDate
  updatedBy: string | null
}

/** Utenlandsopphold oppgitt i søknaden */
export interface Utenlandsopphold {
  utenlandsoppholdId: number | null
  fom: string | null // LocalDate
  tom: string | null // LocalDate
  land: string | null // LandKode (enum-navn, f.eks. "SWE")
  pensjonsordning: string | null
  bodd: boolean | null
  arbeidet: boolean | null
  persongrunnlagId: number | null
  version: number | null
  changeStamp: UtenlandsoppholdChangeStamp | null
}

/** Medlemskapsperiode fra MEDL. Speiler PEN: registrer_trygdetid/Medlemskapsunntak.kt */
export interface Medlemskapsunntak {
  periodeId: number
  fom: string // LocalDate
  tom: string | null // LocalDate
  medlem: boolean | null
  kildesystem: string | null // f.eks. "AVGSYS", "LAANEKASSEN"
  status: string | null // GYLD | UAVK | AVST
  lovvalgstype: string | null // ENDL | FORL | UAVK
  dekning: string | null // f.eks. "Full", "Unntatt"
  grunnlag: string | null // f.eks. "FO_12_1"
  lovvalgsland: string | null // LandKode
  statusaarsak: string | null
  registrertDato: string | null // LocalDate
  beslutningDato: string | null // LocalDate
}

/** Innflytting til Norge fra PDL. PDL har ingen flyttedato på innflytting. */
export interface Innflytting {
  fraflyttingsland: string | null // LandKode
  ajourholdstidspunkt: string | null // LocalDate
  gyldighetstidspunkt: string | null // LocalDate
}

/** Utflytting fra Norge fra PDL */
export interface Utflytting {
  tilflyttingsland: string | null // LandKode
  utflyttingsdato: string | null // LocalDate
  ajourholdstidspunkt: string | null // LocalDate
  gyldighetstidspunkt: string | null // LocalDate
}

export interface Vegadresse {
  type: 'vegadresse'
  matrikkelId: string | null
  adressenavn: string | null
  husnummer: string | null
  husbokstav: string | null
  postnummer: string | null
  poststed: string | null
  tilleggsnavn: string | null
  kommunenummer: string | null
  bruksenhetsnummer: string | null
  bydelsnummer: string | null
  koordinater: string | null
}

export interface Matrikkeladresse {
  type: 'matrikkeladresse'
  matrikkelId: string | null
  postnummer: string | null
  poststed: string | null
  tilleggsnavn: string | null
  kommunenummer: string | null
  bruksenhetsnummer: string | null
  bydelsnummer: string | null
  koordinater: string | null
}

export interface UtenlandskAdresse {
  type: 'utenlandskAdresse'
  adressenavnNummer: string | null
  bygningEtasjeLeilighet: string | null
  postboksNummerNavn: string | null
  postkode: string | null
  bySted: string | null
  regionDistriktOmraade: string | null
  landkode: string | null
}

export interface UtenlandskAdresseIFrittFormat {
  type: 'utenlandskAdresseIFrittFormat'
  adresselinje1: string | null
  adresselinje2: string | null
  adresselinje3: string | null
  postkode: string | null
  bySted: string | null
  landkode: string | null
}

export interface PostadresseIFrittFormat {
  type: 'postadresseIFrittFormat'
  adresselinje1: string | null
  adresselinje2: string | null
  adresselinje3: string | null
  postnummer: string | null
  poststed: string | null
}

export interface Postboksadresse {
  type: 'postboksadresse'
  postbokseier: string | null
  postboks: string | null
  postnummer: string | null
  poststed: string | null
}

export interface UkjentBosted {
  type: 'ukjentBosted'
  bostedskommune: string | null
}

export type Adresseopplysninger =
  | Vegadresse
  | Matrikkeladresse
  | UtenlandskAdresse
  | UtenlandskAdresseIFrittFormat
  | PostadresseIFrittFormat
  | Postboksadresse
  | UkjentBosted

export interface AdressehistorikkTilleggsdata {
  angittFlyttedato: string | null // LocalDate
  gyldigFraOgMed: string | null // LocalDate
  gyldigTilOgMed: string | null // LocalDate
  coAdressenavn: string | null
  oppholdAnnetSted: string | null
  kontaktadressetype: string | null
}

export interface HistoriskAdresse {
  adresse: string
  adresselinjer: string[]
  detaljer: Adresseopplysninger
  tilleggsdata: AdressehistorikkTilleggsdata | null
}

export interface Adressehistorikk {
  bostedsadresser: HistoriskAdresse[]
  oppholdsadresser: HistoriskAdresse[]
  kontaktadresser: HistoriskAdresse[]
}

export interface OpptjeningChangeStamp {
  createdBy: string | null
  createdDate: string | null // LocalDate
  updatedBy: string | null
  updatedDate: string | null // LocalDate
}

export interface Inntekt {
  inntektId: number | null
  fnr: string | null
  kilde: string | null
  kommune: string | null
  piMerke: string | null
  inntektAr: number | null
  belop: number | null
  changeStamp: OpptjeningChangeStamp | null
  inntektType: string | null
}

export interface Omsorg {
  omsorgId: number | null
  fnr: string | null
  fnrOmsorgFor: string | null
  omsorgType: string | null
  kilde: string | null
  ar: number | null
  changeStamp: OpptjeningChangeStamp | null
}

export interface Pensjonspoeng {
  pensjonspoengId: number | null
  fnr: string | null
  fnrOmsorgFor: string | null
  kilde: string | null
  pensjonspoengType: string | null // OpptjeningTypeCode
  inntekt: Inntekt | null
  omsorg: Omsorg | null
  ar: number | null
  anvendtPi: number | null
  poeng: number | null
  maxUforegrad: number | null
  changeStamp: OpptjeningChangeStamp | null
}

export type RegistrerTrygdetidAktivitet = AktivitetTyper<
  RegistrerTrygdetidGrunnlag,
  VurderingRespons<RegistrerTrygdetidVurdering>
>
