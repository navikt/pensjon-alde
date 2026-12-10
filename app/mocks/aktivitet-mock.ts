import type { AktivitetTyper } from '~/types/aktivitet-typer'

/**
 * Mockdata for en aktivitet, typet med aktivitetens egne typer (samme `AktivitetTyper` som loaderen bruker).
 *
 * Legg mockene i `app/behandlinger/<behandling>/<aktivitet>/<aktivitet>.mock.ts`:
 *
 *   export default {
 *     standard: { behandlingId: 1100001, aktivitetId: 6020943, behandling: { person: { ... } }, grunnlag: { ... } },
 *   } satisfies AktivitetMocks<MinAktivitet>
 *
 * - Mock-serveren (`app/mocks/server.ts`) finner filene automatisk og svarer på
 *   `GET .../aktivitet/:aktivitetId/grunnlagsdata` og `GET .../aktivitet/:aktivitetId/vurdering`.
 * - Behandlingen lages automatisk med bare denne aktiviteten (se `lagMockBehandling`). Trenger testen en behandling
 *   med flere aktiviteter, legg den i `app/mocks/data/behandling-<behandlingId>.json`. Filen brukes da i stedet.
 * - E2e-testene henter URL-en fra scenarioet med `aktivitetUrl(mocks.standard)`.
 * - `aktivitet-mock.test.ts` sjekker at aktivitetId er unik og at behandlingen inneholder aktiviteten.
 */
export interface AktivitetMock<A extends AktivitetTyper = AktivitetTyper> {
  behandlingId: number
  aktivitetId: number
  /** Vises i debug-panelet og på forsiden i mock-modus */
  beskrivelse?: string
  /** Behandlingen som lages for scenarioet. Brukes ikke når `behandling-<behandlingId>.json` finnes. */
  behandling?: MockBehandling
  grunnlag: A['grunnlag']
  /** Utelates eller `null` når aktiviteten ikke er vurdert ennå. */
  vurdering?: A['vurdering'] | null
}

export interface MockPerson {
  fornavn: string
  mellomnavn?: string | null
  etternavn: string
  fnr: string
  fodselsdato: string
}

export interface MockBehandling {
  person?: MockPerson
  /** Standard: `UNDER_BEHANDLING`. `FULLFORT` gir skrivebeskyttet visning. */
  aktivitetStatus?: 'UNDER_BEHANDLING' | 'FULLFORT'
  /** Navnet på aktiviteten slik PEN viser det. Standard: utledet fra mappenavnet. */
  aktivitetNavn?: string
  /** Diskriminatoren i PEN, f.eks. `Alde_RegistrerTrygdetid`. Standard: mappenavnet. */
  aktivitetType?: string
}

export type AktivitetMocks<A extends AktivitetTyper = AktivitetTyper> = Record<string, AktivitetMock<A>>

export interface IndeksertAktivitetMock {
  fil: string
  scenario: string
  mock: AktivitetMock
}

/** Slår opp alle scenarioer på aktivitetId. Samme aktivitetId i flere scenarioer rapporteres som duplikat. */
export function indekserAktivitetMocks(moduler: Record<string, AktivitetMocks>) {
  const etterAktivitetId = new Map<number, IndeksertAktivitetMock>()
  const duplikater: string[] = []

  for (const [fil, mocks] of Object.entries(moduler)) {
    for (const [scenario, mock] of Object.entries(mocks)) {
      const eksisterende = etterAktivitetId.get(mock.aktivitetId)
      if (eksisterende) {
        duplikater.push(
          `aktivitetId ${mock.aktivitetId} finnes i både ${eksisterende.fil} (${eksisterende.scenario}) og ${fil} (${scenario})`,
        )
        continue
      }
      etterAktivitetId.set(mock.aktivitetId, { fil, scenario, mock })
    }
  }

  return { etterAktivitetId, duplikater }
}

export interface AktivitetScenario {
  scenario: string
  beskrivelse: string | null
  behandlingId: number
  aktivitetId: number
  url: string
}

function mappenavn(fil: string) {
  const treff = fil.match(/behandlinger\/([^/]+)\/([^/]+)\/[^/]+\.mock\.ts$/)
  return treff ? { behandling: treff[1], aktivitet: treff[2] } : null
}

function tilScenarioer(fil: string, mocks: AktivitetMocks): AktivitetScenario[] {
  const mapper = mappenavn(fil)
  if (!mapper) return []
  return Object.entries(mocks).map(([scenario, mock]) => ({
    scenario,
    beskrivelse: mock.beskrivelse ?? null,
    behandlingId: mock.behandlingId,
    aktivitetId: mock.aktivitetId,
    url: `/behandling/${mock.behandlingId}/aktivitet/${mock.aktivitetId}/${mapper.behandling}/${mapper.aktivitet}`,
  }))
}

/** Finner alle scenarioer i samme mockfil som aktiviteten, med URL bygget fra mappenavnene. */
export function scenarioerForAktivitet(
  moduler: Record<string, AktivitetMocks>,
  aktivitetId: number,
): AktivitetScenario[] {
  const treff = Object.entries(moduler).find(([, mocks]) =>
    Object.values(mocks).some(mock => mock.aktivitetId === aktivitetId),
  )
  return treff ? tilScenarioer(...treff) : []
}

export interface AktivitetMedScenarioer {
  behandling: string
  aktivitet: string
  scenarioer: AktivitetScenario[]
}

/** Alle scenarioer i alle mockfiler, gruppert per aktivitet og sortert på behandling og aktivitet. */
export function alleScenarioer(moduler: Record<string, AktivitetMocks>): AktivitetMedScenarioer[] {
  return Object.entries(moduler)
    .flatMap(([fil, mocks]) => {
      const mapper = mappenavn(fil)
      return mapper ? [{ ...mapper, scenarioer: tilScenarioer(fil, mocks) }] : []
    })
    .sort((a, b) => a.behandling.localeCompare(b.behandling) || a.aktivitet.localeCompare(b.aktivitet))
}

const BEHANDLINGSTYPER: Record<string, { type: string; friendlyName: string; processName: string }> = {
  'alderspensjon-soknad': {
    type: 'FleksibelApSakBehandling',
    friendlyName: 'Førstegangsbehandling av alderspensjonssøknad',
    processName: 'Alderspensjon søknad',
  },
}

const STANDARD_PERSON: MockPerson = {
  fornavn: 'SNILL',
  mellomnavn: null,
  etternavn: 'MANN',
  fnr: '12345678901',
  fodselsdato: '1960-01-01',
}

const TIDSPUNKT = '2026-11-02T09:00:00.000000'

function tilTittel(mappenavn: string) {
  const tekst = mappenavn.replaceAll('-', ' ')
  return tekst.charAt(0).toUpperCase() + tekst.slice(1)
}

/** Behandling med én aktivitet, slik PEN returnerer den fra `GET .../behandling/:behandlingId`. */
export function lagMockBehandling(mock: AktivitetMock, mapper: { behandling: string; aktivitet: string }) {
  const {
    person = STANDARD_PERSON,
    aktivitetStatus = 'UNDER_BEHANDLING',
    aktivitetNavn,
    aktivitetType,
  } = mock.behandling ?? {}
  const behandlingstype = BEHANDLINGSTYPER[mapper.behandling] ?? {
    type: tilTittel(mapper.behandling),
    friendlyName: tilTittel(mapper.behandling),
    processName: tilTittel(mapper.behandling),
  }

  return {
    behandlingId: mock.behandlingId,
    ...behandlingstype,
    handlerName: mapper.behandling,
    aldeBehandlingStatus: 'VENTER_SAKSBEHANDLER',
    saksbehandletAv: [],
    sisteKjoring: null,
    sisteKjoringDato: TIDSPUNKT,
    utsattTil: null,
    opprettet: TIDSPUNKT,
    stoppet: null,
    status: 'UNDER_BEHANDLING',
    aktiviteter: [
      {
        aktivitetId: mock.aktivitetId,
        type: aktivitetType ?? mapper.aktivitet,
        handlerName: mapper.aktivitet,
        friendlyName: aktivitetNavn ?? tilTittel(mapper.aktivitet),
        opprettet: TIDSPUNKT,
        antallGangerKjort: 1,
        sisteAktiveringsdato: TIDSPUNKT,
        status: aktivitetStatus,
        utsattTil: null,
      },
    ],
    fnr: person.fnr,
    sakId: 20000000 + (mock.behandlingId % 1000000),
    kravId: 40000000 + (mock.behandlingId % 1000000),
    fornavn: person.fornavn,
    mellomnavn: person.mellomnavn ?? null,
    etternavn: person.etternavn,
    fodselsdato: person.fodselsdato,
  }
}

export type MockBehandlingData = ReturnType<typeof lagMockBehandling>

/** Lager behandlingen fra aktivitetsmocken med denne behandlingId-en, om det finnes en. */
export function mockBehandlingFraScenario(
  moduler: Record<string, AktivitetMocks>,
  behandlingId: number,
): MockBehandlingData | null {
  for (const [fil, mocks] of Object.entries(moduler)) {
    const mapper = mappenavn(fil)
    const mock = Object.values(mocks).find(m => m.behandlingId === behandlingId)
    if (mapper && mock) return lagMockBehandling(mock, mapper)
  }
  return null
}

/** behandlingId-er som brukes av mer enn ett scenario. Tillatt bare når behandlingen ligger i en JSON-fil. */
export function delteBehandlingIder(moduler: Record<string, AktivitetMocks>): number[] {
  const antall = new Map<number, number>()
  for (const mock of Object.values(moduler).flatMap(mocks => Object.values(mocks))) {
    antall.set(mock.behandlingId, (antall.get(mock.behandlingId) ?? 0) + 1)
  }
  return [...antall].filter(([, n]) => n > 1).map(([id]) => id)
}
