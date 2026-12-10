import fs from 'node:fs'
import path from 'node:path'
import {
  type AktivitetMocks,
  alleScenarioer,
  mockBehandlingFraScenario,
  scenarioerForAktivitet,
} from './aktivitet-mock'

const moduler = import.meta.glob<AktivitetMocks>('../behandlinger/*/*/*.mock.ts', { import: 'default' })

async function lastModuler() {
  return Object.fromEntries(
    await Promise.all(Object.entries(moduler).map(async ([fil, last]) => [fil, await last()] as const)),
  )
}

export async function hentAktivitetScenarioer(aktivitetId: number) {
  return scenarioerForAktivitet(await lastModuler(), aktivitetId)
}

function personnavn(moduler: Record<string, AktivitetMocks>, behandlingId: number): string | null {
  const fil = path.join(process.cwd(), 'app', 'mocks', 'data', `behandling-${behandlingId}.json`)
  const behandling = fs.existsSync(fil)
    ? JSON.parse(fs.readFileSync(fil, 'utf-8'))
    : mockBehandlingFraScenario(moduler, behandlingId)
  if (!behandling) return null
  const { fornavn, mellomnavn, etternavn } = behandling
  return [fornavn, mellomnavn, etternavn].filter(Boolean).join(' ') || null
}

/** Alle mock-scenarioer, med navnet på personen i behandlingen. */
export async function hentAlleAktivitetScenarioer() {
  const moduler = await lastModuler()
  return alleScenarioer(moduler).map(aktivitet => ({
    ...aktivitet,
    scenarioer: aktivitet.scenarioer.map(scenario => ({
      ...scenario,
      person: personnavn(moduler, scenario.behandlingId),
    })),
  }))
}
