/** Speiler PEN: registrer_trygdetid/utland/TrygdetidUtlandGrunnlag.kt og utenlandsopphold/Utenlandsopphold.kt */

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

export type TrygdetidKilde = 'SOKNAD' | 'PDL' | 'MEDL' | 'POPP'

export interface KildeFeil {
  kilde: TrygdetidKilde
  melding: string
}

export interface StatsborgerskapPeriode {
  land: string
  fom?: string | null // LocalDate
  tom?: string | null // LocalDate
  historisk: boolean
}

export interface Landtilknytning {
  fodeland?: string | null
  fodested?: string | null
  statsborgerskap?: StatsborgerskapPeriode[]
}

export type VandringType = 'INNVANDRING' | 'UTVANDRING'

export type VandringDatoRegel =
  | 'UTFLYTTINGSDATO'
  | 'BOSTEDSADRESSE_SAMME_GYLDIGHET'
  | 'FORSTE_BOSTEDSADRESSE_ETTER'
  | 'SISTE_BOSTEDSADRESSE_FOR'
  | 'GYLDIGHETSTIDSPUNKT'
  | 'AJOURHOLDSTIDSPUNKT'
  | 'UKJENT'

export interface Vandring {
  type: VandringType
  land?: string | null
  stedIUtlandet?: string | null
  /** Datoen slik den vises i Grunnlag trygdetid i PSAK */
  utledetDato?: string | null
  regel: VandringDatoRegel
  utflyttingsdato?: string | null
  /** Folkeregisterets gyldighetstidspunkt (det Landtilknytning i PSAK viser) */
  gyldighetstidspunkt?: string | null
  ajourholdstidspunkt?: string | null
  historisk: boolean
}

export type AdresseType = 'BOSTED' | 'KONTAKT' | 'OPPHOLD'

export interface AdressePeriode {
  type: AdresseType
  adresse?: string | null
  land?: string | null
  utenlandsk: boolean
  angittFlyttedato?: string | null
  fom?: string | null
  tom?: string | null
  historisk: boolean
}

export interface Medlemskapsperiode {
  periodeId?: number | null
  fom?: string | null
  tom?: string | null
  status?: string | null
  lovvalgstype?: string | null
  dekning?: string | null
  grunnlag?: string | null
  land?: string | null
  /** Frivillig/pliktig medlem (true) eller unntatt fra folketrygden (false) */
  medlem?: boolean | null
  forelopig: boolean
}

export type DatoKilde =
  | 'PDL_INNVANDRING'
  | 'PDL_UTVANDRING'
  | 'ADRESSE_GYLDIG_FRA'
  | 'ADRESSE_FLYTTEDATO'
  | 'ADRESSE_GYLDIG_TIL'
  | 'MEDL'
  | 'SOKNAD'

export interface Datokandidat {
  kilde: DatoKilde
  /** Kildens dato omregnet til trygdetidsperiodens fom (innreise) eller tom (utreise) */
  dato: string | null
  /** Datoen slik den står i kilden */
  kildedato: string | null
  detalj?: string | null
  /** Kun MEDL: frivillig/pliktig medlem (true) eller unntatt (false) */
  medlem?: boolean | null
}

export type OvergangType = 'INNREISE' | 'UTREISE'

export interface TrygdetidOvergang {
  type: OvergangType
  /** Landet bruker kommer fra (innreise) eller reiser til (utreise) */
  land: string | null
  kandidater: Datokandidat[]
  /** Datoen PSAK ville utledet (se Flytting.kt i PEN) */
  foreslattDato: string | null
  samsvar: boolean
}

/** Et sammenhengende opphold i Norge, avgrenset av utreise. Svarer til én trygdetidsperiode. */
export interface OppholdINorge {
  id: string
  /** null når bruker er bosatt i Norge fra 16 år */
  innreise: TrygdetidOvergang | null
  /** null når bruker fortsatt er bosatt i Norge */
  utreise: TrygdetidOvergang | null
}

export interface OpptjeningAr {
  ar: number
  pensjonsgivendeInntekt?: number | null
  grunnbelop?: number | null
  pensjonspoeng?: number | null
  underEnG: boolean
}

/**
 * NB: PEN utelater felter med standardverdi (tomme lister, null) fra JSON, og eldre grunnlag
 * mangler hele objektet. Alle felter er derfor valgfrie og må leses med standardverdi.
 */
export interface TrygdetidUtlandGrunnlag {
  utenlandsoppholdSoknad?: Utenlandsopphold[]
  landtilknytning?: Landtilknytning | null
  innOgUtvandring?: Vandring[]
  adresser?: AdressePeriode[]
  medlemskap?: Medlemskapsperiode[]
  opptjening?: OpptjeningAr[]
  opphold?: OppholdINorge[]
  feil?: KildeFeil[]
}
