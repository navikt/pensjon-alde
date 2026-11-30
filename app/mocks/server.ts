import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { HttpResponse, http } from 'msw/http'
import { setupServer } from 'msw/node'

// Function to load mock data from JSON files
function loadMockData(filename: string) {
  try {
    const filePath = path.join(process.cwd(), 'app', 'mocks', 'data', filename)
    const data = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(data)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn(`Could not load mock data from ${filename}:`, error)
    }
    return null
  }
}

const behandlingOverrides = new Map<string, Record<string, unknown>>()

type LagretVurdering = { aktivitetId: number; data: unknown; begrunnelse: string | null; tidspunkt: string }
const lagredeVurderinger = new Map<string, LagretVurdering[]>()

function hentBehandlingMedOverride(id: string) {
  const mockData = loadMockData(`behandling-${id}.json`)
  if (!mockData) return null
  const override = behandlingOverrides.get(id)
  return override ? { ...mockData, ...override } : mockData
}

function nullstillBehandling(id: string) {
  behandlingOverrides.delete(id)
  lagredeVurderinger.delete(id)
}

// Faste fixtures endres ikke, siden parallelle tester deler dem. Kun behandlinger sendt inn i mocken avsluttes.
function avsluttInnsendtBehandling(id: string, utfall: 'FULLFORT' | 'RETURNERT_TIL_SAKSBEHANDLER') {
  if (!lagredeVurderinger.has(id)) return
  const behandling = hentBehandlingMedOverride(id)
  behandlingOverrides.set(id, {
    ...behandlingOverrides.get(id),
    status: utfall === 'FULLFORT' ? 'FULLFORT' : 'UNDER_BEHANDLING',
    aldeBehandlingStatus: utfall,
    aktiviteter: (behandling?.aktiviteter ?? []).map((aktivitet: { handlerName?: string }) =>
      aktivitet.handlerName === 'attestering' ? { ...aktivitet, status: 'FULLFORT' } : aktivitet,
    ),
  })
}

// Define handlers for API endpoints
const handlers = [
  // GET /api/saksbehandling/alde/me - mock user
  http.get('*/api/saksbehandling/alde/me', ({ request }) => {
    console.log(`🎯 MSW intercepted request to: ${request.url}`)
    return HttpResponse.json({
      navident: 'Z990000',
      fornavn: 'Test',
      etternavn: 'Testesen',
      enhet: '0001',
    })
  }),

  // GET /api/behandling/:id - match any host
  http.get('*/api/saksbehandling/alde/behandling/:id', ({ params, request }) => {
    const { id } = params
    console.log(`🎯 MSW intercepted request to: ${request.url}`)

    const mockData = hentBehandlingMedOverride(String(id))

    if (mockData) {
      console.log(`📄 Returning specific mock data for ID: ${id}`)
      return HttpResponse.json(mockData)
    }

    // Fallback to default mock data if specific file doesn't exist
    const defaultData = loadMockData('behandling-default.json')
    if (defaultData) {
      console.log(`📄 Returning default mock data for ID: ${id}`)
      // Replace the ID in the default data
      return HttpResponse.json({
        ...defaultData,
        behandlingId: parseInt(id as string, 10),
      })
    }

    // Return 404 if no mock data found
    console.log(`❌ No mock data found for ID: ${id}`)
    return HttpResponse.text('Behandling not found', { status: 404 })
  }),

  // GET /api/saksbehandling/alde/behandling/:id/toppbarinfo
  http.get('*/api/saksbehandling/alde/behandling/:id/toppbarinfo', ({ params, request }) => {
    const { id } = params
    console.log(`🎯 MSW intercepted toppbarinfo request to: ${request.url}`)

    const behandling = loadMockData(`behandling-${id}.json`) ?? loadMockData('behandling-default.json')

    if (!behandling) {
      return HttpResponse.text('Behandling not found', { status: 404 })
    }

    return HttpResponse.json({
      fnr: behandling.fnr ?? null,
      sakId: behandling.sakId ?? null,
      sakType: behandling.sakType ?? null,
      fornavn: behandling.fornavn ?? '',
      etternavn: behandling.etternavn ?? '',
      mellomnavn: behandling.mellomnavn ?? null,
      fodselsdato: behandling.fodselsdato,
      beskyttelse: behandling.beskyttelse ?? [],
      epsBeskyttelse: behandling.epsBeskyttelse ?? [],
    })
  }),

  // Dynamic mock: loads behandling by ID and builds attestering data from its actual aktiviteter
  // GET /api/saksbehandling/alde/behandling/:id/attesteringsdata
  http.get('*/api/saksbehandling/alde/behandling/:id/attesteringsdata', ({ params, request }) => {
    const { id } = params
    console.log(`🎯 MSW intercepted attestering request to: ${request.url}`)

    // Explicit fixture wins. grunnlag/vurdering are written as objects in the file
    // but the API delivers them as JSON strings.
    const fixture = loadMockData(`attesteringsdata-${id}.json`)
    if (fixture) {
      console.log(`📄 Returning attesteringsdata fixture for ID: ${id}`)
      return HttpResponse.json({
        ...fixture,
        aktiviter: (fixture.aktiviter ?? []).map((aktivitet: Record<string, unknown>) => ({
          ...aktivitet,
          grunnlag: typeof aktivitet.grunnlag === 'object' ? JSON.stringify(aktivitet.grunnlag) : aktivitet.grunnlag,
          vurdering:
            typeof aktivitet.vurdering === 'object' ? JSON.stringify(aktivitet.vurdering) : aktivitet.vurdering,
        })),
      })
    }

    // Load behandling and find relevant aktiviteter by handlerName
    const behandling = hentBehandlingMedOverride(String(id))
    const aktiviteter = behandling?.aktiviteter ?? []

    const innsendteAktiviteter = (lagredeVurderinger.get(String(id)) ?? []).map(lagret => ({
      aktivitetId: lagret.aktivitetId,
      vurdertTidspunkt: lagret.tidspunkt,
      vurdertAvBrukerId: 'Z990000',
      vurdertAvBrukerNavn: 'Test Testesen',
      begrunnelse: lagret.begrunnelse,
      grunnlag: JSON.stringify(loadMockData(`aktivitet/${lagret.aktivitetId}-grunnlagsdata.json`)),
      vurdering: JSON.stringify(lagret.data),
    }))

    const epsAktivitet = aktiviteter.find(
      (a: { handlerName?: string }) => a.handlerName === 'kontroller-inntektsopplysninger-for-eps',
    )
    const samboerAktivitet = aktiviteter.find((a: { handlerName?: string }) => a.handlerName === 'vurder-samboer')

    // Build attestering data, only includes aktiviteter present in the behandling
    const attesteringData = {
      brukerKanAttestere: !(behandling?.saksbehandletAv ?? []).includes('Z990000'),
      aktiviter: [
        ...innsendteAktiviteter,
        ...(epsAktivitet
          ? [
              {
                aktivitetId: epsAktivitet.aktivitetId,
                vurdertTidspunkt: '2025-01-15T16:50:00.000000',
                vurdertAvBrukerId: 'A123456',
                vurdertAvBrukerNavn: 'Siri Saksbehandler',
                grunnlag: JSON.stringify({
                  oppgittInntekt: '450000',
                  grunnbelop: '118620',
                  sokerKontaktinfo: {
                    reservertMotDigitalVarsling: false,
                    aktivDigitalt: true,
                  },
                  epsInformasjon: {
                    fnr: '98765432100',
                    fornavn: 'Kari',
                    etternavn: 'Nordmann',
                    forkortetNavn: 'Nordmann, Kari',
                  },
                  estimertInntektOver2gOgOppgittInntektUnder2g: true,
                  oppgittInntektUnder2g: true,
                  estimertInntektOver2g: true,
                  onsketVirkningsdato: '2025-06-01',
                  epsType: 'SAMBOER',
                }),
                vurdering: JSON.stringify({
                  epsInntektOver2G: true,
                }),
              },
            ]
          : []),
        ...(samboerAktivitet
          ? [
              {
                aktivitetId: samboerAktivitet.aktivitetId,
                vurdertTidspunkt: '2025-01-15T16:51:00.000000',
                vurdertAvBrukerId: 'A123456',
                vurdertAvBrukerNavn: 'Siri Saksbehandler',
                grunnlag: JSON.stringify({
                  sokersBostedsadresser: [],
                  samboer: {
                    fnr: '12345678901',
                    navn: {
                      fornavn: 'Test',
                      mellomnavn: null,
                      etternavn: 'Testesen',
                    },
                    bostedsadresser: [],
                  },
                  soknad: {
                    datoForSamboerskap: '2023-01-01',
                    harEllerHarHattFellesBarn: true,
                    tidligereEktefelle: false,
                  },
                }),
                vurdering: JSON.stringify({
                  samboerFra: '2023-01-01',
                  vurdering: 'SAMBOER_1_5',
                }),
              },
            ]
          : []),
      ],
    }

    return HttpResponse.json(attesteringData)
  }),

  // GET /api/saksbehandling/alde/behandling/:id/aktivitet/:aid/grunnlagsdata
  http.get(
    '*/api/saksbehandling/alde/behandling/:behandlingId/aktivitet/:aktivitetId/grunnlagsdata',
    ({ params, request }) => {
      const { aktivitetId } = params
      console.log(`🎯 MSW intercepted grunnlagsdata request to: ${request.url}`)

      const behandlingId = String(params.behandlingId)
      if (lagredeVurderinger.get(behandlingId)?.some(lagret => String(lagret.aktivitetId) === aktivitetId)) {
        nullstillBehandling(behandlingId)
        console.log(`♻️  Behandling ${behandlingId} er tilbakestilt`)
      }

      const mockData = loadMockData(`aktivitet/${aktivitetId}-grunnlagsdata.json`)
      if (mockData) {
        console.log(`📄 Returning grunnlagsdata for aktivitet ${aktivitetId}`)
        return HttpResponse.json(mockData)
      }

      console.log(`❌ No grunnlagsdata found for aktivitet ${aktivitetId}`)
      return HttpResponse.text('Not found', { status: 404 })
    },
  ),

  // GET /api/saksbehandling/alde/behandling/:id/aktivitet/:aid/vurdering
  http.get(
    '*/api/saksbehandling/alde/behandling/:behandlingId/aktivitet/:aktivitetId/vurdering',
    ({ params, request }) => {
      const { aktivitetId } = params
      console.log(`🎯 MSW intercepted vurdering request to: ${request.url}`)

      const mockData = loadMockData(`aktivitet/${aktivitetId}-vurdering.json`)
      if (mockData) {
        console.log(`📄 Returning vurdering for aktivitet ${aktivitetId}`)
        return HttpResponse.json(mockData)
      }

      // Return null for no existing vurdering (not 404, as the API returns null)
      console.log(`📄 No vurdering for aktivitet ${aktivitetId}, returning null`)
      return HttpResponse.json(null)
    },
  ),

  // POST /api/saksbehandling/alde/behandling/:id/aktivitet/:aid/grunnlagsdata/retry
  http.post(
    '*/api/saksbehandling/alde/behandling/:behandlingId/aktivitet/:aktivitetId/grunnlagsdata/retry',
    ({ params }) => {
      console.log(`🎯 MSW intercepted POST grunnlagsdata/retry for aktivitet ${params.aktivitetId}`)
      return new HttpResponse(null, { status: 200 })
    },
  ),

  // POST /api/saksbehandling/alde/behandling/:id/aktivitet/:aid/vurdering
  http.post(
    '*/api/saksbehandling/alde/behandling/:behandlingId/aktivitet/:aktivitetId/vurdering',
    async ({ params, request }) => {
      const id = String(params.behandlingId)
      const aktivitetId = Number(params.aktivitetId)
      console.log(`🎯 MSW intercepted POST vurdering for aktivitet ${aktivitetId}`)

      const behandling = hentBehandlingMedOverride(id)
      if (!behandling?.handlerName?.startsWith('oppdater-opptjening-')) {
        return HttpResponse.json({ ok: true })
      }

      const { data, begrunnelse } = (await request.json()) as { data: unknown; begrunnelse: string | null }
      const tidspunkt = new Date().toISOString()
      lagredeVurderinger.set(id, [
        ...(lagredeVurderinger.get(id) ?? []).filter(lagret => lagret.aktivitetId !== aktivitetId),
        { aktivitetId, data, begrunnelse, tidspunkt },
      ])

      const aktiviteter = behandling.aktiviteter.map((aktivitet: { aktivitetId: number }) =>
        aktivitet.aktivitetId === aktivitetId ? { ...aktivitet, status: 'FULLFORT' } : aktivitet,
      )
      const harAttestering = aktiviteter.some(
        (aktivitet: { handlerName?: string }) => aktivitet.handlerName === 'attestering',
      )
      behandlingOverrides.set(id, {
        status: 'TIL_ATTESTERING',
        aldeBehandlingStatus: 'VENTER_ATTESTERING',
        aktiviteter: harAttestering
          ? aktiviteter
          : [
              ...aktiviteter,
              {
                aktivitetId: aktivitetId + 1_000_000,
                type: 'A300AttesteringAktivitet',
                handlerName: 'attestering',
                friendlyName: 'Attestering',
                opprettet: tidspunkt,
                antallGangerKjort: 0,
                sisteAktiveringsdato: null,
                status: 'UNDER_BEHANDLING',
                utsattTil: null,
              },
            ],
      })
      console.log(`📨 Behandling ${id} er sendt til attestering`)

      return HttpResponse.json({ ok: true })
    },
  ),

  // POST /api/saksbehandling/alde/behandling/:id/fortsett
  http.post('*/api/saksbehandling/alde/behandling/:behandlingId/fortsett', ({ params }) => {
    const id = String(params.behandlingId)
    console.log(`🎯 MSW intercepted POST fortsett for behandling ${id}`)

    const mockData = loadMockData(`behandling-${id}.json`)

    if (mockData?.status === 'FEILENDE') {
      const naa = new Date().toISOString()
      behandlingOverrides.set(id, {
        status: 'UNDER_BEHANDLING',
        aldeBehandlingStatus: 'VENTER_SAKSBEHANDLER',
        utsattTil: null,
        sisteKjoringDato: naa,
        sisteKjoring: {
          ...mockData.sisteKjoring,
          uuid: randomUUID(),
          avsluttet: naa,
          feilmelding: null,
          stackTrace: null,
        },
        aktiviteter: mockData.aktiviteter.map((aktivitet: { status: string }) =>
          aktivitet.status === 'FEILET' ? { ...aktivitet, status: 'UNDER_BEHANDLING' } : aktivitet,
        ),
      })
      console.log(`♻️  Behandling ${id} er nå satt til UNDER_BEHANDLING etter fortsett`)
    }

    return HttpResponse.json({ ok: true })
  }),

  // POST /api/saksbehandling/alde/behandling/:id/attester
  http.post('*/api/saksbehandling/alde/behandling/:behandlingId/attester', ({ params }) => {
    console.log(`🎯 MSW intercepted POST attester for behandling ${params.behandlingId}`)
    avsluttInnsendtBehandling(String(params.behandlingId), 'FULLFORT')
    return HttpResponse.json({ ok: true })
  }),

  // POST /api/saksbehandling/alde/behandling/:id/returner
  http.post('*/api/saksbehandling/alde/behandling/:behandlingId/returner', ({ params }) => {
    console.log(`🎯 MSW intercepted POST returner for behandling ${params.behandlingId}`)
    avsluttInnsendtBehandling(String(params.behandlingId), 'RETURNERT_TIL_SAKSBEHANDLER')
    return HttpResponse.json({ ok: true })
  }),
]

// Create and export the server
export const server = setupServer(...handlers)

// Function to start mocking (call this in your app setup)
export function startMocking() {
  if (
    process.env.NODE_ENV === 'development' ||
    process.env.NODE_ENV === 'mock' ||
    process.env.ENABLE_MOCKING === 'true'
  ) {
    server.listen({
      onUnhandledFrame: 'bypass', // Allow real network requests for non-mocked endpoints
    })
    console.log('🔧 MSW server started - API mocking enabled')
    console.log('🎯 Registered handlers:')
    console.log(`   - GET */api/behandling/:id`)
  }
}

// Function to stop mocking
export function stopMocking() {
  server.close()
}
