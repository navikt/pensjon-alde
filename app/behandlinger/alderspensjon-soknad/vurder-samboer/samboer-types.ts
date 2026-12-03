import type { AktivitetTyper } from '~/types/aktivitet-typer'
import type { VurderingBase } from '~/types/vurdering'

export interface NavnTilPerson {
  fornavn: string
  mellomnavn: string | null
  etternavn: string
  forkortetNavn: string
}

export interface AdresseTilleggsdata {
  angittFlyttedato: string | null
  gyldigFraOgMed: string | null
  gyldigTilOgMed: string | null
  coAdressenavn: string | null
  oppholdAnnetSted: string | null
  type: string | null
}

export interface Vegadresse {
  matrikkelId: string | null
  adressenavn: string
  husnummer: string
  husbokstav: string | null
  postnummer: string
  poststed: string
  tilleggsnavn: string | null
  kommunenummer: string
  bruksenhetsnummer: string | null
  bydelsnummer: string | null
  koordinater: unknown | null
  adresseString: string
  adresselinjer: string[]
  adresseTilleggsdata: AdresseTilleggsdata
  id: string | null
  type: 'VegadresseModel'
}

export interface MatrikkelAdresse {
  matrikkelId: string | null
  postnummer: string | null
  poststed: string | null
  tilleggsnavn: string | null
  kommunenummer: string | null
  bruksenhetsnummer: string | null
  bydelsnummer: string | null
  koordinater: string | null
  adresseString: string
  adresselinjer: string[]
  adresseTilleggsdata: AdresseTilleggsdata | null
  type: 'MatrikkeladresseModel'
}

export type Bostedsadresse = Vegadresse | MatrikkelAdresse

export type Soknad = {
  datoForSamboerskap: string
  harEllerHarHattFellesBarn: boolean
  tidligereEktefelle: boolean
}
export type VurderSamboerGrunnlag = {
  sokersBostedsadresser: Bostedsadresse[]
  samboer: SamboerInformasjon
  soknad: Soknad | null
  kravOnsketVirkningsdato: string | null
  sokerSivilstand: string | null
}

export type SamboerInformasjon = {
  fnr: string
  navn: NavnTilPerson
  bostedsadresser: Bostedsadresse[]
  fodselsdatoEldsteBarn?: string | null
  harEllerHarHattFellesBarn: boolean
  tidligereEktefelle: boolean
  gjeldendeSak?: {
    saktype: string
    samboerFra: string
  } | null
}

export type SamboerType = 'SAMBOER_1_5' | 'SAMBOER_3_2' | 'IKKE_SAMBOER'

export interface SamboerVurdering extends VurderingBase {
  samboerFnr: string
  samboerFra: string
  samboerType: SamboerType
}

export type SamboerVurderingRespons = VurderingBase & {
  samboerFnr?: string
  samboerFra?: string
  samboerType?: SamboerType
  vurdering?: SamboerType
}

export type NormalisertSamboerVurdering = VurderingBase & {
  samboerFnr?: string
  samboerFra?: string
  samboerType?: SamboerType
}

export type SamboerVurderingPayload = SamboerVurdering & {
  vurdering: SamboerType
}

export type VurderSamboerAktivitet = AktivitetTyper<VurderSamboerGrunnlag, SamboerVurderingRespons>
