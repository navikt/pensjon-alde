import fs from 'node:fs'
import path from 'node:path'
import type { JsonBodyType } from 'msw'
import { HttpResponse, http } from 'msw/http'
import { setupServer } from 'msw/node'
import type { AktivitetVurdering } from '~/types/vurdering'
import { finnAktivitetMock, hentBehandling, hentSammensattBehandling } from './behandlinger.server'
import { lagToppbarinfo } from './mock-behandling'
import {
  attesterBehandling,
  fortsettBehandling,
  lagreVurdering,
  registrertBehandling,
  returnerBehandling,
} from './mock-tilstand'

/**
 * MSW-handlere for PEN og kodeverk i mock-modus. Behandlinger, grunnlag, vurderinger og attesteringsdata lages fra
 * aktivitetsmockene (`app/behandlinger/<behandling>/<aktivitet>/<aktivitet>.mock.ts`), kodeverk fra
 * `app/mocks/data/kodeverk`.
 */

const BEHANDLING = '*/api/saksbehandling/alde/behandling/:behandlingId'
const AKTIVITET = `${BEHANDLING}/aktivitet/:aktivitetId`
const KODEVERK_MAPPE = path.join(process.cwd(), 'app', 'mocks', 'data', 'kodeverk')

/** Innlogget saksbehandler i mock-modus, som i `user-middleware`. Lagrede vurderinger får denne som saksbehandler. */
const MOCK_BRUKER = { navident: 'Z990000', fornavn: 'Mock', etternavn: 'Bruker', enhet: '0001' }

const ikkeFunnet = (hva: string) => HttpResponse.text(`${hva} finnes ikke i mockene`, { status: 404 })

const IKKE_VURDERT: AktivitetVurdering<null> = {
  vurdering: null,
  begrunnelse: null,
  validering: null,
  vurdertTidspunkt: null,
  vurdertAvBrukerId: null,
  vurdertAvBrukerNavn: null,
}

function kodeverkBetydninger(kodeverksnavn: string): Record<string, unknown[]> {
  const fil = path.join(KODEVERK_MAPPE, `${kodeverksnavn}.json`)
  return fs.existsSync(fil) ? (JSON.parse(fs.readFileSync(fil, 'utf-8')).betydninger ?? {}) : {}
}

const handlers = [
  http.get('*/api/v1/kodeverk', () => {
    const filer = fs.existsSync(KODEVERK_MAPPE) ? fs.readdirSync(KODEVERK_MAPPE) : []
    return HttpResponse.json({ kodeverksnavn: filer.map(f => f.replace(/\.json$/, '')) })
  }),

  http.get('*/api/v1/kodeverk/:kodeverksnavn/koder', ({ params }) =>
    HttpResponse.json({ koder: Object.keys(kodeverkBetydninger(String(params.kodeverksnavn))) }),
  ),

  http.get('*/api/v1/kodeverk/:kodeverksnavn/koder/betydninger', ({ params }) =>
    HttpResponse.json({ betydninger: kodeverkBetydninger(String(params.kodeverksnavn)) }),
  ),

  http.get('*/api/saksbehandling/alde/me', () => HttpResponse.json(MOCK_BRUKER)),

  http.get(BEHANDLING, async ({ params }) => {
    const behandling = await hentBehandling(Number(params.behandlingId))
    return behandling ? HttpResponse.json(behandling) : ikkeFunnet(`Behandling ${params.behandlingId}`)
  }),

  http.get(`${BEHANDLING}/toppbarinfo`, async ({ params }) => {
    const behandling = await hentBehandling(Number(params.behandlingId))
    if (!behandling) return ikkeFunnet(`Behandling ${params.behandlingId}`)

    return HttpResponse.json(lagToppbarinfo(behandling))
  }),

  http.get(`${BEHANDLING}/attesteringsdata`, async ({ params }) => {
    const sammensatt = await hentSammensattBehandling(Number(params.behandlingId))
    return sammensatt
      ? HttpResponse.json(sammensatt.attesteringsdata)
      : ikkeFunnet(`Attesteringsdata for behandling ${params.behandlingId}`)
  }),

  http.get(`${AKTIVITET}/grunnlagsdata`, async ({ params }) => {
    const mock = await finnAktivitetMock(Number(params.aktivitetId))
    return mock ? HttpResponse.json(mock.grunnlag as JsonBodyType) : ikkeFunnet(`Aktivitet ${params.aktivitetId}`)
  }),

  http.get(`${AKTIVITET}/vurdering`, async ({ params }) => {
    const aktivitetId = Number(params.aktivitetId)
    const lagret = registrertBehandling(Number(params.behandlingId))?.tilstand.vurderinger.get(aktivitetId)
    const mock = await finnAktivitetMock(aktivitetId)
    return HttpResponse.json((lagret ?? mock?.vurdering ?? IKKE_VURDERT) as JsonBodyType)
  }),

  /**
   * I sammensatte behandlinger lagres vurderingen. En endelig vurdering fullfører aktiviteten, så behandlingen går
   * videre (ny `sisteKjoring`). Enkeltscenarioer endres ikke, så e2e-testene ikke påvirker hverandre.
   */
  http.post(`${AKTIVITET}/vurdering`, async ({ params, request }) => {
    const behandlingId = Number(params.behandlingId)
    if (!registrertBehandling(behandlingId)) return HttpResponse.json({ kjoringUuidForVurdering: null })

    const forrigeKjoring = (await hentBehandling(behandlingId))?.sisteKjoring?.uuid ?? null
    const {
      data,
      begrunnelse = null,
      foreløpig = false,
    } = (await request.json()) as {
      data: unknown
      begrunnelse?: string | null
      foreløpig?: boolean
    }
    lagreVurdering(behandlingId, Number(params.aktivitetId), {
      vurdering: data,
      begrunnelse,
      validering: null,
      vurdertTidspunkt: foreløpig ? null : new Date().toISOString(),
      vurdertAvBrukerId: foreløpig ? null : MOCK_BRUKER.navident,
      vurdertAvBrukerNavn: foreløpig ? null : `${MOCK_BRUKER.fornavn} ${MOCK_BRUKER.etternavn}`,
    })
    return HttpResponse.json({ kjoringUuidForVurdering: foreløpig ? null : forrigeKjoring })
  }),

  http.post(`${BEHANDLING}/fortsett`, async ({ params }) => {
    const behandlingId = Number(params.behandlingId)
    if ((await hentBehandling(behandlingId))?.status === 'FEILENDE') fortsettBehandling(behandlingId)
    return HttpResponse.json({ ok: true })
  }),

  http.post(`${BEHANDLING}/attester`, ({ params }) => {
    attesterBehandling(Number(params.behandlingId))
    return HttpResponse.json({ ok: true })
  }),

  http.post(`${BEHANDLING}/returner`, ({ params }) => {
    returnerBehandling(Number(params.behandlingId))
    return HttpResponse.json({ ok: true })
  }),
]

export const server = setupServer(...handlers)
