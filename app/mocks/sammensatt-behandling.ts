import type { AktivitetVurdering } from '~/types/vurdering'
import { type FerdigVurdering, ferdigVurdering } from './aktivitet-mock'
import {
  lagMockBehandling,
  type MockAktivitetStatus,
  type MockBehandlingData,
  type MockBehandlingStatus,
  TIDSPUNKT,
} from './mock-behandling'
import type { Scenario } from './scenario'

/** behandlingId for scenarioer satt sammen på forsiden. */

/** Hva de valgte scenarioene åpnes som. Behandlingen sendes til riktig side ut fra statusen. */
export const SAMMENSATTE_MÅL = {
  behandling: 'Under behandling',
  attestering: 'Til attestering',
  'venter-attestering': 'Til attestering, saksbehandlet av meg',
  returnert: 'Returnert til saksbehandler',
  fullfort: 'Fullført',
  feilende: 'Feilende',
  'avbrutt-automatisk': 'Avbrutt automatisk',
  'avbrutt-manuelt': 'Avbrutt manuelt',
} as const

type SammensattMål = keyof typeof SAMMENSATTE_MÅL

export function erSammensattMål(verdi: unknown): verdi is SammensattMål {
  return typeof verdi === 'string' && Object.hasOwn(SAMMENSATTE_MÅL, verdi)
}

/** Målene der behandlingen er sendt til attestering, så alle aktivitetene må være ferdig vurdert. */
const ETTER_SENDT_TIL_ATTESTERING: SammensattMål[] = ['attestering', 'venter-attestering', 'returnert', 'fullfort']

/** Scenarioene som er valgt på forsiden, i rekkefølgen aktivitetene skal ha i behandlingen. */
export interface SammensattValg {
  til: SammensattMål
  nøkler: string[]
}

interface MockAttesteringsdata {
  brukerKanAttestere: boolean
  aktiviter: (Omit<FerdigVurdering, 'vurdering' | 'begrunnelse' | 'validering'> & {
    aktivitetId: number
    grunnlag: string
    vurdering: string
    begrunnelse?: string
  })[]
}

type SammensattBehandling =
  { ok: true; behandling: MockBehandlingData; attesteringsdata: MockAttesteringsdata } | { ok: false; feil: string }

/** Det som har skjedd med en sammensatt behandling i mock-serveren etter at den ble åpnet. */
export interface SammensattTilstand {
  /** Svarene fra `POST .../vurdering`, slått opp på aktivitetId, i formatet `GET .../vurdering` gir. */
  vurderinger: ReadonlyMap<number, AktivitetVurdering<unknown>>
  /** «Fortsett» er trykket på en feilende behandling. */
  fortsatt: boolean
  /** Attestantens beslutning, fra `POST .../attester` eller `POST .../returner`. */
  utfall: 'attestert' | 'returnert' | null
}

export const NY_TILSTAND: SammensattTilstand = { vurderinger: new Map(), fortsatt: false, utfall: null }

function aktivitetsstatuser(ferdig: boolean[], til: SammensattMål): MockAktivitetStatus[] {
  if (ETTER_SENDT_TIL_ATTESTERING.includes(til)) return ferdig.map(() => 'FULLFORT')

  const aktiv = til === 'feilende' ? 'FEILET' : 'UNDER_BEHANDLING'
  const statuser: MockAktivitetStatus[] = []
  for (const erFerdig of ferdig) {
    if (erFerdig) statuser.push('FULLFORT')
    else statuser.push(statuser.includes(aktiv) ? 'OPPRETTET' : aktiv)
  }
  if (til === 'feilende' && !statuser.includes('FEILET')) statuser[statuser.length - 1] = 'FEILET'
  return statuser
}

/** Siste kjøring i PEN. Appen venter på at `uuid` endrer seg etter «Fortsett» og etter lagret vurdering. */
function kjøring(behandlingId: number, aktivitetId: number, nummer: number, feilet: boolean) {
  return {
    behandlingId,
    aktivitetId,
    startet: TIDSPUNKT,
    avsluttet: TIDSPUNKT,
    uuid: `00000000-0000-4000-${String(nummer).padStart(4, '0')}-${String(behandlingId).padStart(12, '0')}`,
    traceId: '0af7651916cd43dd8448eb211c80319c',
    behandlingKjoringId: behandlingId,
    correlationId: `mock-${behandlingId}`,
    feilmelding: feilet
      ? 'java.lang.IllegalStateException: Kunne ikke hente data fra PDL: TimeoutException etter 30000ms'
      : null,
    stackTrace: feilet
      ? 'java.lang.IllegalStateException: Kunne ikke hente data fra PDL\n\tat no.nav.alde.aktivitet.Aktivitet.utfor(Aktivitet.kt:42)'
      : null,
  }
}

function behandlingsstatus(til: SammensattMål): Partial<MockBehandlingStatus> {
  switch (til) {
    case 'behandling':
      return {}
    case 'attestering':
    case 'venter-attestering':
      return { aldeBehandlingStatus: 'VENTER_ATTESTERING' }
    case 'returnert':
      return { aldeBehandlingStatus: 'RETURNERT_TIL_SAKSBEHANDLER' }
    case 'fullfort':
      return { aldeBehandlingStatus: 'FULLFORT', status: 'FULLFORT' }
    case 'feilende':
      return { aldeBehandlingStatus: 'VENTER_MASKINELL', status: 'FEILENDE', utsattTil: '2100-01-01T00:00:00.000000' }
    case 'avbrutt-automatisk':
      return { aldeBehandlingStatus: 'AUTOMATISK_TIL_MANUELL' }
    case 'avbrutt-manuelt':
      return { aldeBehandlingStatus: 'AVBRUTT_AV_BRUKER' }
  }
}

/**
 * Behandling satt sammen av scenarioene på forsiden. Aktivitetene beholder aktivitetId-en fra scenarioet, så
 * grunnlag og vurdering hentes fra mockene som før.
 *
 * Ferdig vurderte aktiviteter er fullført, og den første andre er under behandling (eller feilet). Er behandlingen
 * sendt til attestering (attestering, returnert, fullført), må alle være ferdig vurdert.
 *
 * `tilstand` er det mock-serveren har tatt imot siden behandlingen ble åpnet. Lagrede vurderinger teller som ferdige,
 * så behandlingen går videre til neste aktivitet og til slutt til attestering. Etter «Fortsett» er en feilende
 * behandling under behandling igjen. Etter attestering er den fullført, og etter retur er den returnert.
 */
export function lagSammensattBehandling(
  scenarioer: Scenario[],
  valg: SammensattValg,
  behandlingId: number,
  tilstand: SammensattTilstand = NY_TILSTAND,
): SammensattBehandling {
  if (valg.nøkler.length === 0) return { ok: false, feil: 'Velg minst ett scenario' }

  const ukjent = valg.nøkler.find(nøkkel => !scenarioer.some(s => s.nøkkel === nøkkel))
  if (ukjent) return { ok: false, feil: `Fant ikke scenarioet ${ukjent}` }
  const flereGanger = valg.nøkler.find((nøkkel, i) => valg.nøkler.indexOf(nøkkel) !== i)
  if (flereGanger) return { ok: false, feil: `Scenarioet ${flereGanger} er valgt flere ganger` }
  const valgte = valg.nøkler.map(nøkkel => scenarioer.find(s => s.nøkkel === nøkkel) as Scenario)

  const behandlinger = new Set(valgte.map(s => s.behandling))
  if (behandlinger.size > 1) {
    return { ok: false, feil: `Scenarioene må høre til samme behandling, fikk ${[...behandlinger].join(' og ')}` }
  }

  const vurderinger = valgte.map(s => ferdigVurdering(tilstand.vurderinger.get(s.aktivitetId) ?? s.mock.vurdering))
  const ferdige = valgte.flatMap((scenario, i) => {
    const vurdering = vurderinger[i]
    return vurdering ? [{ scenario, vurdering }] : []
  })
  if (ETTER_SENDT_TIL_ATTESTERING.includes(valg.til) && ferdige.length < valgte.length) {
    const mangler = valgte.filter((_, i) => !vurderinger[i]).map(s => s.nøkkel)
    return {
      ok: false,
      feil: `${SAMMENSATTE_MÅL[valg.til]} krever ferdig vurdering. Mangler for ${mangler.join(', ')}`,
    }
  }

  const alleFerdige = ferdige.length === valgte.length
  const fortsattEtterFeil = valg.til === 'feilende' && tilstand.fortsatt
  const mål: SammensattMål =
    tilstand.utfall === 'attestert'
      ? 'fullfort'
      : tilstand.utfall === 'returnert'
        ? 'returnert'
        : fortsattEtterFeil
          ? 'behandling'
          : valg.til
  const statuser = aktivitetsstatuser(
    vurderinger.map(v => v !== null),
    mål,
  )

  const feilet = valgte.find((_, i) => statuser[i] === 'FEILET')
  const lagredeFerdige = valgte.filter((s, i) => vurderinger[i] && tilstand.vurderinger.has(s.aktivitetId)).length
  const kjøringer = lagredeFerdige + (fortsattEtterFeil ? 1 : 0)
  const sisteKjoring = feilet
    ? kjøring(behandlingId, feilet.aktivitetId, 0, true)
    : kjøringer > 0
      ? kjøring(behandlingId, valgte[valgte.length - 1].aktivitetId, kjøringer, false)
      : null

  const behandling = lagMockBehandling(
    behandlingId,
    valgte.map((scenario, i) => ({ scenario, status: statuser[i] })),
    {
      ...behandlingsstatus(mål === 'behandling' && alleFerdige ? 'attestering' : mål),
      sisteKjoring,
      saksbehandletAv: [...new Set(ferdige.map(f => f.vurdering.vurdertAvBrukerId))],
    },
  )

  return {
    ok: true,
    behandling,
    attesteringsdata: {
      brukerKanAttestere: valg.til !== 'venter-attestering',
      aktiviter: ferdige.map(
        ({ scenario, vurdering: { vurdering, begrunnelse, validering: _, ...saksbehandler } }) => ({
          aktivitetId: scenario.aktivitetId,
          ...saksbehandler,
          grunnlag: JSON.stringify(scenario.mock.grunnlag),
          vurdering: JSON.stringify(vurdering),
          ...(begrunnelse ? { begrunnelse } : {}),
        }),
      ),
    },
  }
}
