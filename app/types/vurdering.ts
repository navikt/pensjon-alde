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
  feil: Valideringsfeil[]
}

/** En valideringsfeil fra PEN. `felt` er stien i vurderingen, f.eks. `fom`, `perioder[2]` eller `perioder[3].tomDato`. */
export interface Valideringsfeil {
  melding: string
  felt?: string | null
}

export const valideringsfeilForFelt = (validering: Validering | null | undefined, felt: string) =>
  validering?.feil.find(feil => feil.felt === felt)?.melding

/** Id til skjemafeltet for en feltsti fra PEN, slik at feiloppsummeringen kan lenke til det. */
export const feltId = (felt: string) => `felt-${felt}`

/** Sant når `felt` er `sti` eller ligger under den, f.eks. `perioder[2].fomDato` under `perioder[2]`. */
export const gjelderFelt = (felt: string | null | undefined, sti: string) =>
  felt === sti || !!felt?.startsWith(`${sti}.`) || !!felt?.startsWith(`${sti}[`)

/** PEN kan melde samme feil flere ganger, f.eks. begge veier ved overlapp. */
export const unikeValideringsfeil = (feil: Valideringsfeil[]) =>
  feil.filter(
    (f, i) => feil.findIndex(annen => annen.melding === f.melding && (annen.felt ?? null) === (f.felt ?? null)) === i,
  )
