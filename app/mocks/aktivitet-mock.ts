import type { AktivitetTyper } from '~/types/aktivitet-typer'
import type { VurderingRespons } from '~/types/vurdering'

/**
 * Mockdata for en aktivitet, typet med aktivitetens egne typer (samme `AktivitetTyper` som loaderen bruker).
 *
 * Legg mockene i `app/behandlinger/<behandling>/<aktivitet>/<aktivitet>.mock.ts`:
 *
 *   export const aktivitet = { navn: 'Vurder samboer', type: 'FleksibelApSakA200VurderSamboerAktivitet' } satisfies MockAktivitet
 *
 *   export default {
 *     standard: { behandling: { person: { ... } }, grunnlag: { ... } },
 *   } satisfies AktivitetMocks<MinAktivitet>
 *
 * Behandlingen beskrives i `app/behandlinger/<behandling>/<behandling>.mock.ts` (se `MockBehandlingstype`).
 *
 * - Hvert scenario identifiseres av `<behandling>/<aktivitet>/<scenario>`. behandlingId og aktivitetId utledes
 *   fra den (se `scenarioIder`), så de trenger ikke vedlikeholdes.
 * - Mock-serveren (`app/mocks/server.ts`) finner filene automatisk, lager en behandling med bare denne aktiviteten
 *   og svarer på `GET .../grunnlagsdata` og `GET .../vurdering`.
 * - På forsiden i mock-modus kan flere scenarioer settes sammen til én behandling eller attestering.
 * - E2e-testene henter URL-en med `aktivitetUrl('<behandling>/<aktivitet>/<scenario>')`.
 */
export interface AktivitetMock<A extends AktivitetTyper = AktivitetTyper> {
  /** Vises på forsiden i mock-modus */
  beskrivelse?: string
  behandling?: MockBehandling
  grunnlag: A['grunnlag']
  /** Svaret fra `GET .../vurdering`. Utelates eller `null` når aktiviteten ikke er vurdert ennå. */
  vurdering?: VurderingRespons<IndreVurdering<A['vurdering']>> | null
}

/** Noen aktiviteter typer `vurdering` som hele svaret fra PEN, andre bare som vurderingen inni. */
type IndreVurdering<V> = V extends VurderingRespons<infer I> ? I : V

/** Saksbehandleren i vurderingene til mockene. */
export const MOCK_SAKSBEHANDLER = {
  vurdertAvBrukerId: 'A123456',
  vurdertAvBrukerNavn: 'NØYAKTIG SAKSBEHANDLER',
}

export interface MockPerson {
  fornavn: string
  mellomnavn?: string | null
  etternavn: string
  fnr: string
  fodselsdato: string
}

/** Behandlingen et scenario åpnes i alene. */
export interface MockBehandling {
  person?: MockPerson
  /** Standard: `UNDER_BEHANDLING`. `FULLFORT` gir skrivebeskyttet visning. */
  aktivitetStatus?: 'UNDER_BEHANDLING' | 'FULLFORT'
}

/** `export const aktivitet` i `<aktivitet>.mock.ts`. Uten den utledes navn og type fra mappenavnet. */
export interface MockAktivitet {
  /** Navnet på aktiviteten slik PEN viser det */
  navn: string
  /** Diskriminatoren i PEN, f.eks. `Alde_RegistrerTrygdetid` */
  type: string
}

/** Default-eksporten i `app/behandlinger/<behandling>/<behandling>.mock.ts`. */
export interface MockBehandlingstype {
  /** `friendlyName` i PEN */
  navn: string
  type: string
  /** `processName` i PEN */
  prosess: string
}

export type AktivitetMocks<A extends AktivitetTyper = AktivitetTyper> = Record<string, AktivitetMock<A>>

export interface FerdigVurdering {
  vurdering: unknown
  vurdertTidspunkt: string
  vurdertAvBrukerId: string
  vurdertAvBrukerNavn: string
  begrunnelse: string | null
}

/** Vurderingen (svaret fra `GET .../vurdering`) når den er gjort av en saksbehandler, ellers `null`. */
export function ferdigVurdering(vurderingsrespons: unknown): FerdigVurdering | null {
  const respons = vurderingsrespons as Partial<Record<keyof FerdigVurdering, unknown>> | null | undefined
  if (!respons || respons.vurdering == null) return null
  const { vurdering, vurdertTidspunkt, vurdertAvBrukerId, vurdertAvBrukerNavn, begrunnelse } = respons
  if (typeof vurdertTidspunkt !== 'string' || typeof vurdertAvBrukerId !== 'string') return null
  if (typeof vurdertAvBrukerNavn !== 'string') return null
  return {
    vurdering,
    vurdertTidspunkt,
    vurdertAvBrukerId,
    vurdertAvBrukerNavn,
    begrunnelse: typeof begrunnelse === 'string' ? begrunnelse : null,
  }
}

/** Personen i behandlingen når scenarioet ikke har en. */
export const STANDARD_PERSON: MockPerson = {
  fornavn: 'SNILL',
  mellomnavn: null,
  etternavn: 'MANN',
  fnr: '12345678901',
  fodselsdato: '1960-01-01',
}
