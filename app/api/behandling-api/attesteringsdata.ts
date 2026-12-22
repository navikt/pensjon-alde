import type { AktivitetDTO, BehandlingDTO } from '~/types/behandling'
import type { AktivitetVurdering } from '~/types/vurdering'
import { fraJson } from '~/utils/fra-json'
import type { AktivitetAtt } from './types'

type AttesteringsdataForVurdering = Pick<
  AktivitetAtt,
  'vurdering' | 'begrunnelse' | 'vurdertTidspunkt' | 'vurdertAvBrukerId' | 'vurdertAvBrukerNavn'
>

export interface AktivitetTilAttestering {
  aktivitetId: number
  handlerName: string
  friendlyName: string
  grunnlag: unknown
  vurdering: AktivitetVurdering<unknown>
  aktivitet: AktivitetDTO
}

export function erVurdert(aktivitet: AttesteringsdataForVurdering): boolean {
  return fraJson(aktivitet.vurdering) != null && Boolean(aktivitet.vurdertAvBrukerId)
}

export function vurderingFraAttesteringsdata(aktivitet: AttesteringsdataForVurdering): AktivitetVurdering<unknown> {
  const vurdering = fraJson(aktivitet.vurdering)
  if (vurdering == null) {
    throw new Error('Aktiviteten mangler vurdering')
  }
  return {
    vurdering,
    begrunnelse: aktivitet.begrunnelse ?? null,
    validering: null,
    vurdertTidspunkt: aktivitet.vurdertTidspunkt,
    vurdertAvBrukerId: aktivitet.vurdertAvBrukerId,
    vurdertAvBrukerNavn: aktivitet.vurdertAvBrukerNavn,
  }
}

export const enhanceAttesteringAktivitet =
  (beh: BehandlingDTO) =>
  (aktivitet: AktivitetAtt): AktivitetTilAttestering => {
    const behandlingAktivitet = beh.aktiviteter.find(ba => ba.aktivitetId === aktivitet.aktivitetId)
    if (!behandlingAktivitet) {
      throw new Error(
        `Fant ikke aktivitet ${aktivitet.aktivitetId} i behandlingen ${JSON.stringify(beh.aktiviteter, null, 2)}`,
      )
    }
    return {
      aktivitetId: behandlingAktivitet.aktivitetId,
      handlerName: behandlingAktivitet.handlerName,
      friendlyName: behandlingAktivitet.friendlyName,
      grunnlag: fraJson(aktivitet.grunnlag),
      vurdering: vurderingFraAttesteringsdata(aktivitet),
      aktivitet: behandlingAktivitet,
    }
  }
