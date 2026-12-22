import type { AktivitetDTO, BehandlingDTO } from './behandling'
import type { AktivitetVurdering } from './vurdering'

export type FormErrors<T> = Partial<Record<keyof T | '_form', string>>

export type AktivitetComponentProps<Grunnlag, Vurdering> = {
  readOnly: boolean
  grunnlag: Grunnlag
  vurdering: AktivitetVurdering<Vurdering> | null
  aktivitet: AktivitetDTO
  behandling: BehandlingDTO
  avbrytAktivitet?: () => void
  errors?: FormErrors<Vurdering>
  visNotat?: boolean // TODO: Fjerne når notat skal vises for alle
}
