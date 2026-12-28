import type { AktivitetVurdering } from '~/types/vurdering'
import { NY_TILSTAND, type SammensattTilstand, type SammensattValg } from './sammensatt-behandling'

/**
 * Behandlinger satt sammen av scenarioer på forsiden, slått opp på behandlingId, med det mock-serveren har tatt imot
 * for dem (lagrede vurderinger, «Fortsett», attestering). Hver gang et valg åpnes fra forsiden, blir det en ny
 * behandling med egen behandlingId og ny tilstand, så åpne faner og parallelle tester ikke påvirker hverandre.
 *
 * Ligger på `globalThis` fordi mock-serveren og rutene kan få hver sin modulinstans fra Vite.
 */
interface RegistrertBehandling {
  valg: SammensattValg
  tilstand: SammensattTilstand
}

/** behandlingId for behandlinger satt sammen på forsiden: 8 000 001, 8 000 002, … */
const FØRSTE_BEHANDLINGID = 8_000_001

const globalForRegister = globalThis as typeof globalThis & {
  __aldeSammensatteBehandlinger?: Map<number, RegistrertBehandling>
}

globalForRegister.__aldeSammensatteBehandlinger ??= new Map<number, RegistrertBehandling>()
const register = globalForRegister.__aldeSammensatteBehandlinger

/** Registrerer valget som en ny behandling og gir behandlingId-en. */
export function registrerSammensattBehandling(valg: SammensattValg): number {
  const behandlingId = FØRSTE_BEHANDLINGID + register.size
  register.set(behandlingId, { valg, tilstand: NY_TILSTAND })
  return behandlingId
}

export function registrertBehandling(behandlingId: number): RegistrertBehandling | null {
  return register.get(behandlingId) ?? null
}

function oppdaterTilstand(behandlingId: number, endre: (tilstand: SammensattTilstand) => SammensattTilstand) {
  const registrert = register.get(behandlingId)
  if (registrert) register.set(behandlingId, { ...registrert, tilstand: endre(registrert.tilstand) })
}

/** Lagrer vurderingen i formatet `GET .../vurdering` gir. */
export function lagreVurdering(behandlingId: number, aktivitetId: number, lagret: AktivitetVurdering<unknown>) {
  oppdaterTilstand(behandlingId, tilstand => ({
    ...tilstand,
    vurderinger: new Map(tilstand.vurderinger).set(aktivitetId, lagret),
  }))
}

export function fortsettBehandling(behandlingId: number) {
  oppdaterTilstand(behandlingId, tilstand => ({ ...tilstand, fortsatt: true }))
}

export function attesterBehandling(behandlingId: number) {
  oppdaterTilstand(behandlingId, tilstand => ({ ...tilstand, utfall: 'attestert' }))
}

export function returnerBehandling(behandlingId: number) {
  oppdaterTilstand(behandlingId, tilstand => ({ ...tilstand, utfall: 'returnert' }))
}
