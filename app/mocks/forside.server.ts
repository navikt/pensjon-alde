import { redirect } from 'react-router'
import { registrerSammensattBehandling } from './mock-tilstand'
import { erSammensattMål, lagSammensattBehandling, SAMMENSATTE_MÅL, type SammensattValg } from './sammensatt-behandling'
import { lastBehandlingModuler, lastScenarioer } from './scenarioer.server'
import { mockOversikt } from './visning'

const aktivitetsfiler = Object.keys(import.meta.glob('../behandlinger/*/*/index.tsx'))

/** Alle scenarioer gruppert per behandling og aktivitet. */
async function hentMockScenarioerPerBehandling() {
  return mockOversikt(await lastScenarioer(), aktivitetsfiler, await lastBehandlingModuler())
}

export type MockScenarioerPerBehandling = Awaited<ReturnType<typeof hentMockScenarioerPerBehandling>>

/** Registrerer valget som en ny behandling og sender videre til den. Gir feilmeldingen om valget ikke går. */
async function åpneSammensattBehandling(valg: SammensattValg) {
  const sammensatt = lagSammensattBehandling(await lastScenarioer(), valg, 0)
  if (!sammensatt.ok) return sammensatt.feil
  throw redirect(`/behandling/${registrerSammensattBehandling(valg)}`)
}

/**
 * Forsiden i mock-modus. Med `?scenario=<nøkkel>&…&til=<mål>` (se `SAMMENSATTE_MÅL`) settes scenarioene sammen til én
 * behandling, som registreres hos mock-serveren før vi sender videre. Ellers vises alle scenarioer.
 */
export async function mockForsideLoader(request: Request) {
  const parametre = new URL(request.url).searchParams
  const nøkler = parametre.getAll('scenario')
  const til = parametre.get('til')

  let feil: string | null = null
  if (nøkler.length > 0) {
    feil = erSammensattMål(til) ? await åpneSammensattBehandling({ til, nøkler }) : `Ukjent mål «${til}»`
  }

  return { mockScenarioer: { behandlinger: await hentMockScenarioerPerBehandling(), mål: SAMMENSATTE_MÅL, feil } }
}
