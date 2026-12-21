import { mockBehandlingForScenario } from './mock-behandling'
import { registrertBehandling } from './mock-tilstand'
import { lagSammensattBehandling } from './sammensatt-behandling'
import { lastScenarioer } from './scenarioer.server'

/** Behandling satt sammen av scenarioer på forsiden, med det mock-serveren har tatt imot siden den ble åpnet. */
export async function hentSammensattBehandling(behandlingId: number) {
  const registrert = registrertBehandling(behandlingId)
  if (!registrert) return null
  const sammensatt = lagSammensattBehandling(await lastScenarioer(), registrert.valg, behandlingId, registrert.tilstand)
  return sammensatt.ok ? sammensatt : null
}

/** Sammensatt behandling eller behandlingen til et enkelt scenario. */
export async function hentBehandling(behandlingId: number) {
  const sammensatt = await hentSammensattBehandling(behandlingId)
  if (sammensatt) return sammensatt.behandling
  const scenario = (await lastScenarioer()).find(s => s.behandlingId === behandlingId)
  return scenario ? mockBehandlingForScenario(scenario) : null
}

export async function finnAktivitetMock(aktivitetId: number) {
  return (await lastScenarioer()).find(s => s.aktivitetId === aktivitetId)?.mock ?? null
}
