import {
  type AktivitetDTO,
  AktivitetStatus,
  AldeBehandlingStatus,
  type BehandlingDTO,
  BehandlingStatus,
} from '~/types/behandling'

function erAktivOgVenter(aktivitet: AktivitetDTO): boolean {
  return (
    !aktivitet.behandletFerdigMaskinelt &&
    (aktivitet.status === AktivitetStatus.UNDER_BEHANDLING ||
      aktivitet.status === AktivitetStatus.FEILET ||
      aktivitet.status === AktivitetStatus.OPPRETTET)
  )
}

export function finnAktivitetSomSkalVises(aktiviteter: AktivitetDTO[]): AktivitetDTO | undefined {
  return (
    aktiviteter.find(aktivitet => erAktivOgVenter(aktivitet) && aktivitet.handlerName && aktivitet.friendlyName) ??
    aktiviteter.find(aktivitet => erAktivOgVenter(aktivitet) && aktivitet.handlerName)
  )
}

/**
 * Om saksbehandler skal bli stående på aktiviteten. Det gjelder den første åpne aktiviteten, og også en senere åpen
 * aktivitet som maskinen nettopp har kjørt og avvist (saksbehandler kan ha flere aktiviteter under arbeid og bytte
 * mellom dem i stegviseren).
 */
export function venterSaksbehandlerPaAktivitet(behandling: BehandlingDTO, aktivitetId: string): boolean {
  if (
    behandling.status === BehandlingStatus.FEILENDE ||
    behandling.aldeBehandlingStatus !== AldeBehandlingStatus.VENTER_SAKSBEHANDLER
  ) {
    return false
  }
  if (finnAktivitetSomSkalVises(behandling.aktiviteter)?.aktivitetId.toString() === aktivitetId) return true

  const aktivitet = behandling.aktiviteter.find(a => a.aktivitetId.toString() === aktivitetId)
  return (
    aktivitet !== undefined &&
    !!aktivitet.handlerName &&
    erAktivOgVenter(aktivitet) &&
    behandling.sisteKjoring?.aktivitetId?.toString() === aktivitetId
  )
}

const APNE_AKTIVITETSTATUSER = [AktivitetStatus.OPPRETTET, AktivitetStatus.UNDER_BEHANDLING, AktivitetStatus.FEILET]

export function kanGaTilbakeTilSaksbehandler(behandling: BehandlingDTO, aktivitetId: string): boolean {
  if (behandling.status === BehandlingStatus.FEILENDE) return false
  if (
    behandling.aldeBehandlingStatus !== AldeBehandlingStatus.VENTER_MASKINELL &&
    behandling.aldeBehandlingStatus !== AldeBehandlingStatus.VENTER_SAKSBEHANDLER
  ) {
    return false
  }
  const aktivitet = behandling.aktiviteter.find(a => a.aktivitetId.toString() === aktivitetId)
  return aktivitet !== undefined && APNE_AKTIVITETSTATUSER.includes(aktivitet.status)
}

export function aktivitetSomVenterPaSaksbehandler(behandling: BehandlingDTO): AktivitetDTO | undefined {
  if (behandling.aldeBehandlingStatus !== AldeBehandlingStatus.VENTER_SAKSBEHANDLER) return undefined
  const aktivitet = finnAktivitetSomSkalVises(behandling.aktiviteter)
  return aktivitet?.handlerName === 'attestering' ? undefined : aktivitet
}
