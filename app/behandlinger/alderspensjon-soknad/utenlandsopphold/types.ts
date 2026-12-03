import type { Utenlandsopphold } from '~/components/utland/types'
import type { VurderingBase } from '~/types/vurdering'

export type { Utenlandsopphold, UtenlandsoppholdChangeStamp } from '~/components/utland/types'

export interface UtenlandsoppholdGrunnlag {
  utenlandsopphold: Utenlandsopphold[]
}

export type UtenlandsoppholdVurdering = VurderingBase
