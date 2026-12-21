import { type AktivitetMockModul, type BehandlingMockModul, indekserScenarioer } from './scenario'

const aktivitetModuler = import.meta.glob<AktivitetMockModul>('../behandlinger/*/*/*.mock.ts')
const behandlingModuler = import.meta.glob<BehandlingMockModul>('../behandlinger/*/*.mock.ts')

async function last<M>(moduler: Record<string, () => Promise<M>>) {
  return Object.fromEntries(
    await Promise.all(Object.entries(moduler).map(async ([fil, last]) => [fil, await last()] as const)),
  )
}

/** `<behandling>.mock.ts`, slått opp på filnavn. */
export const lastBehandlingModuler = () => last(behandlingModuler)

/** Alle scenarioer i `*.mock.ts`, med utledede ID-er og metadata fra aktivitet og behandling. */
export async function lastScenarioer() {
  return indekserScenarioer(await last(aktivitetModuler), await lastBehandlingModuler())
}
