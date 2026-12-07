import type { AktivitetTyper } from '~/types/aktivitet-typer'

/**
 * Mockdata for en aktivitet, typet med aktivitetens egne typer (samme `AktivitetTyper` som loaderen bruker).
 *
 * Legg mockene i `app/behandlinger/<behandling>/<aktivitet>/<aktivitet>.mock.ts`:
 *
 *   export default {
 *     standard: { behandlingId: 1000001, aktivitetId: 6020943, grunnlag: { ... } },
 *   } satisfies AktivitetMocks<MinAktivitet>
 *
 * - Mock-serveren (`app/mocks/server.ts`) finner filene automatisk og svarer på
 *   `GET .../aktivitet/:aktivitetId/grunnlagsdata` og `GET .../aktivitet/:aktivitetId/vurdering`.
 * - E2e-testene henter URL-en fra scenarioet med `aktivitetUrl(mocks.standard)`.
 * - `aktivitet-mock.test.ts` sjekker at aktivitetId er unik og at `app/mocks/data/behandling-<behandlingId>.json`
 *   inneholder aktiviteten med riktig handlerName.
 */
export interface AktivitetMock<A extends AktivitetTyper = AktivitetTyper> {
  behandlingId: number
  aktivitetId: number
  /** Vises i debug-panelet i mock-modus */
  beskrivelse?: string
  grunnlag: A['grunnlag']
  /** Utelates eller `null` når aktiviteten ikke er vurdert ennå. */
  vurdering?: A['vurdering'] | null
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

/** Finner alle scenarioer i samme mockfil som aktiviteten, med URL bygget fra mappenavnene. */
export function scenarioerForAktivitet(
  moduler: Record<string, AktivitetMocks>,
  aktivitetId: number,
): AktivitetScenario[] {
  const treff = Object.entries(moduler).find(([, mocks]) =>
    Object.values(mocks).some(mock => mock.aktivitetId === aktivitetId),
  )
  const mapper = treff?.[0].match(/behandlinger\/([^/]+)\/([^/]+)\/[^/]+\.mock\.ts$/)
  if (!treff || !mapper) return []

  const [, behandling, aktivitet] = mapper
  return Object.entries(treff[1]).map(([scenario, mock]) => ({
    scenario,
    beskrivelse: mock.beskrivelse ?? null,
    behandlingId: mock.behandlingId,
    aktivitetId: mock.aktivitetId,
    url: `/behandling/${mock.behandlingId}/aktivitet/${mock.aktivitetId}/${behandling}/${aktivitet}`,
  }))
}
