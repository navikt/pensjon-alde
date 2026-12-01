import type { Beholdning, Pensjonspoeng } from '~/components/opptjening/types'
import type { VurderingBase } from '~/types/vurdering'

export interface SendEosSkjemaTilSokerGrunnlag {
  beholdning: Beholdning[]
  pensjonspoeng: Pensjonspoeng[]
}

export type SendEosSkjemaTilSokerVurdering = VurderingBase
