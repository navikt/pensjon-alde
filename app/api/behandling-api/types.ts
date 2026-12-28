export interface Attesteringsdata {
  brukerKanAttestere: boolean
  aktiviter: AktivitetAtt[]
  journalpostId?: string
}

export interface AktivitetAtt {
  aktivitetId: number
  grunnlag: unknown
  vurdering: unknown
  vurdertTidspunkt: string
  vurdertAvBrukerId: string
  vurdertAvBrukerNavn: string
  begrunnelse?: string
}

export interface ToppbarInfo {
  fnr: string | null
  sakId: number | null
  sakType: string | null
  fornavn: string
  etternavn: string
  mellomnavn: string | null
  fodselsdato: string // LocalDate as ISO string
  beskyttelse?: PersonBeskyttelse[]
  epsBeskyttelse?: PersonBeskyttelse[]
}

export type PersonBeskyttelse = 'STRENGT_FORTROLIG' | 'FORTROLIG' | 'EGEN_ANSATT'
