import type { AktivitetMock, AktivitetMocks, MockAktivitet, MockBehandlingstype } from './aktivitet-mock'

/** behandlingId for et enkelt scenario er 9 000 000 + n, aktivitetId 19 000 000 + n. */
const SCENARIO_BEHANDLINGID_START = 9_000_000
const SCENARIO_AKTIVITETID_START = 19_000_000

/** Tall fra 0 til 999 999 utledet fra teksten (FNV-1a). */
function hash(tekst: string): number {
  let hash = 0x811c9dc5
  for (const tegn of tekst) {
    hash = Math.imul(hash ^ (tegn.codePointAt(0) ?? 0), 0x01000193) >>> 0
  }
  return hash % 1_000_000
}

/** Samme scenario gir alltid samme ID-er. */
export function scenarioIder(nøkkel: string) {
  const n = hash(nøkkel)
  return { behandlingId: SCENARIO_BEHANDLINGID_START + n, aktivitetId: SCENARIO_AKTIVITETID_START + n }
}

/** `<aktivitet>.mock.ts` */
export interface AktivitetMockModul {
  default: AktivitetMocks
  aktivitet?: MockAktivitet
}

/** `<behandling>.mock.ts` */
export interface BehandlingMockModul {
  default: MockBehandlingstype
}

export interface Scenario {
  /** `<behandling>/<aktivitet>/<scenario>` */
  nøkkel: string
  behandling: string
  aktivitet: string
  scenario: string
  behandlingId: number
  aktivitetId: number
  aktivitetNavn: string
  aktivitetType: string
  behandlingstype: MockBehandlingstype
  mock: AktivitetMock
}

export function tilTittel(mappenavn: string) {
  const tekst = mappenavn.replaceAll('-', ' ')
  return tekst.charAt(0).toUpperCase() + tekst.slice(1)
}

/** Fra `<behandling>.mock.ts`, ellers utledet fra mappenavnet. */
export function behandlingstypeFor(
  behandling: string,
  behandlingModuler: Record<string, BehandlingMockModul>,
): MockBehandlingstype {
  const treff = Object.entries(behandlingModuler).find(
    ([fil]) => fil.match(/behandlinger\/([^/]+)\/[^/]+\.mock\.ts$/)?.[1] === behandling,
  )
  const tittel = tilTittel(behandling)
  return treff?.[1].default ?? { navn: tittel, type: tittel, prosess: tittel }
}

/** Sorterer på behandling og deretter aktivitet. */
export function sammenlignAktiviteter(a: { behandling: string; aktivitet: string }, b: typeof a) {
  return a.behandling.localeCompare(b.behandling) || a.aktivitet.localeCompare(b.aktivitet)
}

function mappenavn(fil: string) {
  const treff = fil.match(/behandlinger\/([^/]+)\/([^/]+)\/[^/]+\.mock\.ts$/)
  return treff ? { behandling: treff[1], aktivitet: treff[2] } : null
}

/** Alle scenarioer i mockfilene, sortert på behandling og aktivitet og deretter rekkefølgen i filen. */
export function indekserScenarioer(
  aktivitetModuler: Record<string, AktivitetMockModul>,
  behandlingModuler: Record<string, BehandlingMockModul> = {},
): Scenario[] {
  return Object.entries(aktivitetModuler)
    .flatMap(([fil, modul]) => {
      const mapper = mappenavn(fil)
      if (!mapper) return []
      const behandlingstype = behandlingstypeFor(mapper.behandling, behandlingModuler)
      const aktivitetNavn = modul.aktivitet?.navn ?? tilTittel(mapper.aktivitet)
      const aktivitetType = modul.aktivitet?.type ?? mapper.aktivitet
      return Object.entries(modul.default).map(([scenario, mock]) => {
        const nøkkel = `${mapper.behandling}/${mapper.aktivitet}/${scenario}`
        return {
          nøkkel,
          ...mapper,
          scenario,
          ...scenarioIder(nøkkel),
          aktivitetNavn,
          aktivitetType,
          behandlingstype,
          mock,
        }
      })
    })
    .sort(sammenlignAktiviteter)
}

/** Scenarioer som får samme ID-er. Skal være tom. */
export function kolliderendeScenarioer(scenarioer: Scenario[]): string[][] {
  const etterId = new Map<number, string[]>()
  for (const { behandlingId, nøkkel } of scenarioer) {
    etterId.set(behandlingId, [...(etterId.get(behandlingId) ?? []), nøkkel])
  }
  return [...etterId.values()].filter(nøkler => nøkler.length > 1)
}

/** URL til aktiviteten i et scenario, ut fra nøkkelen alene. */
export function aktivitetUrlForNøkkel(nøkkel: string) {
  const [behandling, aktivitet, scenario] = nøkkel.split('/')
  if (!behandling || !aktivitet || !scenario) {
    throw new Error(`Ugyldig scenarionøkkel «${nøkkel}». Forventet <behandling>/<aktivitet>/<scenario>.`)
  }
  const { behandlingId, aktivitetId } = scenarioIder(nøkkel)
  return `/behandling/${behandlingId}/aktivitet/${aktivitetId}/${behandling}/${aktivitet}`
}
