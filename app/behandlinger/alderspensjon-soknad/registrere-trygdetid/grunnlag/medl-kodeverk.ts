import type { Kodetermer } from '~/api/kodeverk-api/kodeverk'

/** Kodeverkene i Felles kodeverk som beskriver feltene i en MEDL-periode. */
export const MEDL_KODEVERK = [
  'DekningMedl',
  'GrunnlagMedl',
  'KildesystemMedl',
  'LovvalgMedl',
  'PeriodestatusMedl',
  'StatusaarsakMedl',
] as const

export type MedlKodeverksnavn = (typeof MEDL_KODEVERK)[number]

/** Termer per kodeverk. `null` betyr at kodeverket ikke kunne hentes. */
export type MedlKodeverk = Partial<Record<MedlKodeverksnavn, Kodetermer | null>>

export type MedlTerm = (kodeverk: MedlKodeverksnavn, kode: string | null) => string | null

export function lagMedlTerm(medlKodeverk: MedlKodeverk): MedlTerm {
  return (kodeverk, kode) => (kode ? (medlKodeverk[kodeverk]?.[kode] ?? kode) : null)
}
