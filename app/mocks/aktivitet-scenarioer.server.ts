import { type AktivitetMocks, scenarioerForAktivitet } from './aktivitet-mock'

const moduler = import.meta.glob<AktivitetMocks>('../behandlinger/*/*/*.mock.ts', { import: 'default' })

export async function hentAktivitetScenarioer(aktivitetId: number) {
  const lastet = Object.fromEntries(
    await Promise.all(Object.entries(moduler).map(async ([fil, last]) => [fil, await last()] as const)),
  )
  return scenarioerForAktivitet(lastet, aktivitetId)
}
