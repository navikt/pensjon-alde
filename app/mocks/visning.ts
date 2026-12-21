import { ferdigVurdering, type MockBehandlingstype, type MockPerson, STANDARD_PERSON } from './aktivitet-mock'
import {
  aktivitetUrlForNøkkel,
  type BehandlingMockModul,
  behandlingstypeFor,
  type Scenario,
  sammenlignAktiviteter,
  tilTittel,
} from './scenario'

function personnavn({ fornavn, mellomnavn, etternavn }: MockPerson) {
  return [fornavn, mellomnavn, etternavn].filter(Boolean).join(' ')
}

interface ScenarioVisning {
  nøkkel: string
  scenario: string
  beskrivelse: string | null
  person: string
  behandlingId: number
  aktivitetId: number
  url: string
  /** Vurderingen har saksbehandlerdata og kan tas med i en attestering. */
  ferdigVurdert: boolean
}

function tilVisning(s: Scenario): ScenarioVisning {
  return {
    nøkkel: s.nøkkel,
    scenario: s.scenario,
    beskrivelse: s.mock.beskrivelse ?? null,
    person: personnavn(s.mock.behandling?.person ?? STANDARD_PERSON),
    behandlingId: s.behandlingId,
    aktivitetId: s.aktivitetId,
    url: aktivitetUrlForNøkkel(s.nøkkel),
    ferdigVurdert: ferdigVurdering(s.mock.vurdering) !== null,
  }
}

interface AktivitetMedScenarioer {
  aktivitet: string
  navn: string
  scenarioer: ScenarioVisning[]
}

interface BehandlingMedAktiviteter {
  behandling: string
  navn: string
  aktiviteter: AktivitetMedScenarioer[]
}

/**
 * Alle scenarioer gruppert per behandling og aktivitet, sortert på navnet til mappene.
 * Aktivitetsmapper i `aktivitetsfiler` (`<behandling>/<aktivitet>/index.tsx`) uten mockfil tas med uten scenarioer.
 */
export function mockOversikt(
  scenarioer: Scenario[],
  aktivitetsfiler: string[] = [],
  behandlingModuler: Record<string, BehandlingMockModul> = {},
): BehandlingMedAktiviteter[] {
  const aktiviteter = new Map<
    string,
    AktivitetMedScenarioer & { behandling: string; behandlingstype: MockBehandlingstype }
  >()
  const leggTil = (behandling: string, aktivitet: string, navn: string, behandlingstype: MockBehandlingstype) => {
    const nøkkel = `${behandling}/${aktivitet}`
    const eksisterende = aktiviteter.get(nøkkel) ?? { behandling, aktivitet, navn, behandlingstype, scenarioer: [] }
    aktiviteter.set(nøkkel, eksisterende)
    return eksisterende
  }

  for (const s of scenarioer)
    leggTil(s.behandling, s.aktivitet, s.aktivitetNavn, s.behandlingstype).scenarioer.push(tilVisning(s))
  for (const fil of aktivitetsfiler) {
    const treff = fil.match(/behandlinger\/([^/]+)\/([^/]+)\/index\.tsx$/)
    if (treff) leggTil(treff[1], treff[2], tilTittel(treff[2]), behandlingstypeFor(treff[1], behandlingModuler))
  }

  const behandlinger = new Map<string, BehandlingMedAktiviteter>()
  for (const { behandling, behandlingstype, ...aktivitet } of [...aktiviteter.values()].sort(sammenlignAktiviteter)) {
    const gruppe = behandlinger.get(behandling) ?? { behandling, navn: behandlingstype.navn, aktiviteter: [] }
    gruppe.aktiviteter.push(aktivitet)
    behandlinger.set(behandling, gruppe)
  }
  return [...behandlinger.values()]
}
