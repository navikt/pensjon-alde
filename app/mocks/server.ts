import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { JsonBodyType } from 'msw'
import { HttpResponse, http } from 'msw/http'
import { setupServer } from 'msw/node'
import { type AktivitetMocks, indekserAktivitetMocks, mockBehandlingFraScenario } from './aktivitet-mock'

const aktivitetMockModuler = import.meta.glob<AktivitetMocks>('../behandlinger/*/*/*.mock.ts', { import: 'default' })

async function lastAktivitetMocks() {
  return Object.fromEntries(
    await Promise.all(Object.entries(aktivitetMockModuler).map(async ([fil, last]) => [fil, await last()] as const)),
  )
}

async function finnAktivitetMock(aktivitetId: string) {
  const { etterAktivitetId, duplikater } = indekserAktivitetMocks(await lastAktivitetMocks())
  for (const duplikat of duplikater) console.warn(`⚠️  Duplikat aktivitetsmock: ${duplikat}`)
  return etterAktivitetId.get(Number(aktivitetId))?.mock ?? null
}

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

/** `behandling-<id>.json` hvis den finnes, ellers en behandling med én aktivitet laget fra aktivitetsmocken. */
async function hentBehandling(id: string) {
  return loadMockData(`behandling-${id}.json`) ?? mockBehandlingFraScenario(await lastAktivitetMocks(), Number(id))
}

function mockKodeverkBetydninger(kodeverksnavn: string): Record<string, unknown[]> {
  return loadMockData(`kodeverk/${kodeverksnavn}.json`)?.betydninger ?? {}
}

const behandlingOverrides = new Map<string, Record<string, unknown>>()

// Define handlers for API endpoints
const handlers = [
  http.get('*/api/v1/kodeverk', ({ request }) => {
    console.log(`🎯 MSW intercepted request to: ${request.url}`)
    const mappe = path.join(process.cwd(), 'app', 'mocks', 'data', 'kodeverk')
    const filer = fs.existsSync(mappe) ? fs.readdirSync(mappe).map(f => f.replace(/\.json$/, '')) : []
    return HttpResponse.json({ kodeverksnavn: filer })
  }),

  http.get('*/api/v1/kodeverk/:kodeverksnavn/koder', ({ params, request }) => {
    console.log(`🎯 MSW intercepted request to: ${request.url}`)
    return HttpResponse.json({ koder: Object.keys(mockKodeverkBetydninger(String(params.kodeverksnavn))) })
  }),

  http.get('*/api/v1/kodeverk/:kodeverksnavn/koder/betydninger', ({ params, request }) => {
    console.log(`🎯 MSW intercepted request to: ${request.url}`)
    return HttpResponse.json({ betydninger: mockKodeverkBetydninger(String(params.kodeverksnavn)) })
  }),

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
  http.get('*/api/saksbehandling/alde/behandling/:id', async ({ params, request }) => {
    const { id } = params
    console.log(`🎯 MSW intercepted request to: ${request.url}`)

    const mockData = await hentBehandling(String(id))

    if (mockData) {
      console.log(`📄 Returning specific mock data for ID: ${id}`)
      const override = behandlingOverrides.get(String(id))
      return HttpResponse.json(override ? { ...mockData, ...override } : mockData)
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
  http.get('*/api/saksbehandling/alde/behandling/:id/toppbarinfo', async ({ params, request }) => {
    const { id } = params
    console.log(`🎯 MSW intercepted toppbarinfo request to: ${request.url}`)

    const behandling = (await hentBehandling(String(id))) ?? loadMockData('behandling-default.json')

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
  http.get('*/api/saksbehandling/alde/behandling/:id/attesteringsdata', async ({ params, request }) => {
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
    const behandling = await hentBehandling(String(id))
    const aktiviteter = behandling?.aktiviteter ?? []

    const epsAktivitet = aktiviteter.find(
      (a: { handlerName?: string }) => a.handlerName === 'kontroller-inntektsopplysninger-for-eps',
    )
    const samboerAktivitet = aktiviteter.find((a: { handlerName?: string }) => a.handlerName === 'vurder-samboer')

    // Build attestering data, only includes aktiviteter present in the behandling
    const attesteringData = {
      brukerKanAttestere: !(behandling?.saksbehandletAv ?? []).includes('Z990000'),
      aktiviter: [
        ...(epsAktivitet
          ? [
              {
                aktivitetId: epsAktivitet.aktivitetId,
                vurdertTidspunkt: '2025-01-15T16:50:00.000000',
                vurdertAvBrukerId: 'A123456',
                vurdertAvBrukerNavn: 'NØYAKTIG SAKSBEHANDLER',
                grunnlag: JSON.stringify({
                  oppgittInntekt: '450000',
                  grunnbelop: '118620',
                  sokerKontaktinfo: {
                    reservertMotDigitalVarsling: false,
                    aktivDigitalt: true,
                  },
                  epsInformasjon: {
                    fnr: '98765432100',
                    fornavn: 'GLAD',
                    etternavn: 'DAME',
                    forkortetNavn: 'DAME, GLAD',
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
                vurdertAvBrukerNavn: 'NØYAKTIG SAKSBEHANDLER',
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
    async ({ params, request }) => {
      const { aktivitetId } = params
      console.log(`🎯 MSW intercepted grunnlagsdata request to: ${request.url}`)

      const aktivitetMock = await finnAktivitetMock(String(aktivitetId))
      if (aktivitetMock) {
        console.log(`📄 Returning grunnlagsdata for aktivitet ${aktivitetId} from aktivitet mock`)
        return HttpResponse.json(aktivitetMock.grunnlag as JsonBodyType)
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
    async ({ params, request }) => {
      const { aktivitetId } = params
      console.log(`🎯 MSW intercepted vurdering request to: ${request.url}`)

      const aktivitetMock = await finnAktivitetMock(String(aktivitetId))
      if (aktivitetMock?.vurdering) {
        console.log(`📄 Returning vurdering for aktivitet ${aktivitetId} from aktivitet mock`)
        return HttpResponse.json(aktivitetMock.vurdering as JsonBodyType)
      }

      const mockData = loadMockData(`aktivitet/${aktivitetId}-vurdering.json`)
      if (mockData) {
        console.log(`📄 Returning vurdering for aktivitet ${aktivitetId}`)
        const { begrunnelse = null, ...vurdering } = mockData
        return HttpResponse.json({
          vurdering,
          vurdertTidspunkt: null,
          vurdertAvBrukerId: null,
          vurdertAvBrukerNavn: null,
          begrunnelse,
        })
      }

      console.log(`📄 No vurdering for aktivitet ${aktivitetId}, returning empty vurdering`)
      return HttpResponse.json({
        vurdering: null,
        vurdertTidspunkt: null,
        vurdertAvBrukerId: null,
        vurdertAvBrukerNavn: null,
        begrunnelse: null,
      })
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
  http.post('*/api/saksbehandling/alde/behandling/:behandlingId/aktivitet/:aktivitetId/vurdering', ({ params }) => {
    console.log(`🎯 MSW intercepted POST vurdering for aktivitet ${params.aktivitetId}`)
    return HttpResponse.json({ kjoringUuidForVurdering: null })
  }),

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
    return HttpResponse.json({ ok: true })
  }),

  // POST /api/saksbehandling/alde/behandling/:id/returner
  http.post('*/api/saksbehandling/alde/behandling/:behandlingId/returner', ({ params }) => {
    console.log(`🎯 MSW intercepted POST returner for behandling ${params.behandlingId}`)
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
