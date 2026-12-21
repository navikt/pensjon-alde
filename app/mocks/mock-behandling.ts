import { STANDARD_PERSON } from './aktivitet-mock'
import type { Scenario } from './scenario'

export type MockAktivitetStatus = 'OPPRETTET' | 'UNDER_BEHANDLING' | 'FEILET' | 'FULLFORT'

/** Fast tidspunkt i mockbehandlingene, så de ikke endrer seg mellom kjøringer. */
export const TIDSPUNKT = '2026-11-02T09:00:00.000000'

interface MockBehandlingAktivitet {
  scenario: Scenario
  status: MockAktivitetStatus
}

function lagMockAktivitet({ scenario, status }: MockBehandlingAktivitet) {
  return {
    aktivitetId: scenario.aktivitetId,
    type: scenario.aktivitetType,
    handlerName: scenario.aktivitet,
    friendlyName: scenario.aktivitetNavn,
    opprettet: TIDSPUNKT,
    antallGangerKjort: status === 'OPPRETTET' ? 0 : 1,
    sisteAktiveringsdato: status === 'OPPRETTET' ? null : TIDSPUNKT,
    status,
    utsattTil: null,
  }
}

/**
 * Behandling med aktivitetene fra scenarioene, slik PEN returnerer den fra `GET .../behandling/:behandlingId`.
 * Behandlingstypen og personen hentes fra det første scenarioet.
 */
export interface MockBehandlingStatus {
  aldeBehandlingStatus: string
  status: string
  saksbehandletAv: string[]
  sisteKjoring: Record<string, unknown> | null
  utsattTil: string | null
}

export function lagMockBehandling(
  behandlingId: number,
  aktiviteter: MockBehandlingAktivitet[],
  {
    aldeBehandlingStatus = 'VENTER_SAKSBEHANDLER',
    status = 'UNDER_BEHANDLING',
    saksbehandletAv = [],
    sisteKjoring = null,
    utsattTil = null,
  }: Partial<MockBehandlingStatus> = {},
) {
  const [første] = aktiviteter
  const person = første.scenario.mock.behandling?.person ?? STANDARD_PERSON
  const { navn, type, prosess } = første.scenario.behandlingstype

  return {
    behandlingId,
    type,
    friendlyName: navn,
    processName: prosess,
    handlerName: første.scenario.behandling,
    aldeBehandlingStatus,
    saksbehandletAv,
    sisteKjoring,
    sisteKjoringDato: TIDSPUNKT,
    utsattTil,
    opprettet: TIDSPUNKT,
    stoppet: null,
    status,
    aktiviteter: aktiviteter.map(lagMockAktivitet),
    fnr: person.fnr,
    sakId: 20000000 + (behandlingId % 1000000),
    kravId: 40000000 + (behandlingId % 1000000),
    fornavn: person.fornavn,
    mellomnavn: person.mellomnavn ?? null,
    etternavn: person.etternavn,
    fodselsdato: person.fodselsdato,
  }
}

export type MockBehandlingData = ReturnType<typeof lagMockBehandling>

/** Svaret fra `GET .../toppbarinfo` for behandlingen. */
export function lagToppbarinfo({ fnr, sakId, fornavn, mellomnavn, etternavn, fodselsdato }: MockBehandlingData) {
  return { fnr, sakId, sakType: null, fornavn, etternavn, mellomnavn, fodselsdato, beskyttelse: [], epsBeskyttelse: [] }
}

/** Behandlingen til et enkelt scenario: bare denne aktiviteten. */
export function mockBehandlingForScenario(scenario: Scenario): MockBehandlingData {
  const status = scenario.mock.behandling?.aktivitetStatus ?? 'UNDER_BEHANDLING'
  return lagMockBehandling(scenario.behandlingId, [{ scenario, status }])
}
