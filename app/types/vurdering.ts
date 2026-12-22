export interface AktivitetVurdering<T> {
  vurdering: T
  begrunnelse: string | null
  validering: Validering | null
  vurdertTidspunkt: string | null
  vurdertAvBrukerId: string | null
  vurdertAvBrukerNavn: string | null
}

export interface VurderingInnsending<T> {
  data: T
  begrunnelse?: string | null
}

export interface Validering {
  feil: { melding: string; felt?: string | null }[]
}

export const valideringsfeilForFelt = (validering: Validering | null | undefined, felt: string) =>
  validering?.feil.find(feil => feil.felt === felt)?.melding
