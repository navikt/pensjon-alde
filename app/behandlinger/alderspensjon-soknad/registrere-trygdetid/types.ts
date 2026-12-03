import type { Beholdning, Pensjonspoeng } from '~/components/opptjening/types'
import type { TrygdetidUtlandGrunnlag } from '~/components/utland/types'
import type { AktivitetTyper } from '~/types/aktivitet-typer'
import type { VurderingBase, VurderingRespons } from '~/types/vurdering'

export type PeriodeState = 'UENDRET' | 'LAGT_TIL' | 'FJERNET'

export interface ArMndDager {
  ar: number
  mnd: number
  dager: number
}

interface TrygdetidPeriodeBase {
  trygdetidsgrunnlagId: number | null
  state: PeriodeState
  land: string
  fomDato: string | null
  tomDato: string | null
  ikkeProRata: boolean
  endretAv: string | null
  grunnlagKildeCode: string | null
  versjon: number | null
  lengde: ArMndDager
}

export interface Kap19Periode extends TrygdetidPeriodeBase {
  poengIInnAr: boolean
  poengIUtAr: boolean
}

export type Kap20Periode = TrygdetidPeriodeBase

export interface PeriodeData<T> {
  perioder: T[]
  lengde: ArMndDager
}

export interface RegistrerTrygdetidGrunnlag {
  dato16år: string
  dato66årsutgang: string
  beholdning: Beholdning[]
  pensjonspoeng: Pensjonspoeng[]
  /** Mangler i grunnlag hentet før feltet ble lagt til */
  trygdetidUtland?: TrygdetidUtlandGrunnlag
  kapittel19: PeriodeData<Kap19Periode>
  kapittel20: PeriodeData<Kap20Periode>
  lengde: ArMndDager
}

export interface RegistrerTrygdetidVurdering extends VurderingBase {
  kapittel19: PeriodeData<Kap19Periode>
  kapittel20: PeriodeData<Kap20Periode>
  lengde: ArMndDager
}

export type RegistrerTrygdetidAktivitet = AktivitetTyper<
  RegistrerTrygdetidGrunnlag,
  VurderingRespons<RegistrerTrygdetidVurdering>
>
