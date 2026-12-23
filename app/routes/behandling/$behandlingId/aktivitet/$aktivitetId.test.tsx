import type { ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, Outlet, RouterProvider, useOutletContext } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { AktivitetOutletContext } from '~/types/aktivitetOutletContext'
import { type AktivitetDTO, AktivitetStatus, type BehandlingDTO } from '~/types/behandling'
import Aktivitet, { ErrorBoundary } from './$aktivitetId'

vi.mock('~/utils/env.server', () => ({ env: {}, isAktivitetDebugEnabled: false, isLocalEnv: false, isMockEnv: false }))
vi.mock('~/api/behandling-api', () => ({ createBehandlingApi: vi.fn() }))
vi.mock('~/utils/handler-discovery', () => ({ buildAktivitetRedirectUrl: vi.fn() }))
vi.mock('~/components/AktivitetDebug', () => ({ default: () => null }))

const behandling = { behandlingId: 1, friendlyName: 'Førstegangsbehandling av alderspensjonssøknad' } as BehandlingDTO
const aktivitet = {
  aktivitetId: 2,
  friendlyName: 'Send til attestering',
  type: 'FleksibelApSakSendTilAttesteringAktivitet',
  status: 'UNDER_BEHANDLING',
} as AktivitetDTO

function VisReadOnly() {
  const { readOnly } = useOutletContext<AktivitetOutletContext>()
  return <span>readOnly={String(readOnly)}</span>
}

function render({ status = aktivitet.status, medImplementasjon = false } = {}) {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: <Outlet context={{ avbrytAktivitet: () => {} }} />,
        children: [
          {
            id: 'aktivitet',
            path: '*',
            Component: Aktivitet as ComponentType,
            children: medImplementasjon ? [{ index: true, Component: VisReadOnly }] : [],
          },
        ],
      },
    ],
    {
      hydrationData: {
        loaderData: { aktivitet: { behandling, aktivitet: { ...aktivitet, status }, showDebug: false } },
      },
    },
  )
  return renderToStaticMarkup(<RouterProvider router={router} />)
}

describe('aktivitet uten implementasjon', () => {
  it('viser at aktiviteten ikke er implementert, med navn, type og behandling', () => {
    const html = render()
    expect(html).toContain('Aktivitet ikke implementert enda')
    expect(html).toContain('Send til attestering')
    expect(html).toContain('FleksibelApSakSendTilAttesteringAktivitet')
    expect(html).toContain('Førstegangsbehandling av alderspensjonssøknad')
  })
})

describe('readOnly', () => {
  it('er false mens aktiviteten er under behandling', () => {
    expect(render({ medImplementasjon: true })).toContain('readOnly=false')
  })

  it('er true når aktiviteten er fullført', () => {
    expect(render({ status: AktivitetStatus.FULLFORT, medImplementasjon: true })).toContain('readOnly=true')
  })
})

describe('ErrorBoundary', () => {
  it('viser feilen i aktivitetsfeltet og beholder det som ligger over', () => {
    const router = createMemoryRouter(
      [
        {
          path: '*',
          element: (
            <>
              <header>Behandlingsheader</header>
              <Outlet context={{ avbrytAktivitet: () => {} }} />
            </>
          ),
          children: [
            {
              id: 'aktivitet',
              index: true,
              Component: Aktivitet as ComponentType,
              ErrorBoundary: ErrorBoundary as ComponentType,
            },
          ],
        },
      ],
      {
        hydrationData: {
          errors: {
            aktivitet: { status: 403, data: { problemDetails: { status: 403, detail: 'Mangler tilgang til enhet' } } },
          },
        },
      },
    )
    const html = renderToStaticMarkup(<RouterProvider router={router} />)

    expect(html).toContain('Behandlingsheader')
    expect(html).toContain('Ikke tilgang')
    expect(html).toContain('Mangler tilgang til enhet')
  })
})
