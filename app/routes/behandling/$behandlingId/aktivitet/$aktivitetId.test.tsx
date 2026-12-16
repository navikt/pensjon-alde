import type { ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { AktivitetDTO, BehandlingDTO } from '~/types/behandling'
import Aktivitet from './$aktivitetId'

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

function render() {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: <Outlet context={{ avbrytAktivitet: () => {} }} />,
        children: [{ id: 'aktivitet', index: true, Component: Aktivitet as ComponentType }],
      },
    ],
    { hydrationData: { loaderData: { aktivitet: { behandling, aktivitet, showDebug: false } } } },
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
