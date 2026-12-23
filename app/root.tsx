/** biome-ignore-all lint/suspicious/noDocumentCookie: TODO: Refactor this */
import '@navikt/ds-css'

import { Page, Theme } from '@navikt/ds-react'
import type React from 'react'
import { useEffect, useState } from 'react'
import {
  createCookie,
  Links,
  type LoaderFunctionArgs,
  Meta,
  type MiddlewareFunction,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useLocation,
  useParams,
  useRouteLoaderData,
} from 'react-router'
import Feilvisning from '~/components/Feilvisning'
import { buildUrl } from '~/utils/build-url'
import { env, isVerdandeLinksEnabled } from '~/utils/env.server'
import type { Route } from './+types/root'
import { settingsContext } from './context/settings-context'
import { type UserContext, userContext } from './context/user-context'
import { settingsMiddleware } from './middleware/settings'
import { userMiddleware } from './middleware/user-middleware'
import styles from './root.module.css'
import { getFaro, initInstrumentation, type TelemetryConfig } from './utils/faro.client'

// Initialize mocking and auth in mock environment
if (typeof window === 'undefined' && process.env.NODE_ENV === 'mock') {
  import('./mocks').then(({ initializeMocking }) => {
    initializeMocking().catch(console.error)
  })
}

export const middleware: MiddlewareFunction[] = [settingsMiddleware, userMiddleware]

export const loader = async ({ params, request, context }: LoaderFunctionArgs) => {
  const me: UserContext = context.get(userContext)

  const appVersion = process.env.npm_package_version || 'dev'
  const environment = process.env.TELEMETRY_ENVIRONMENT || 'local'

  const telemetry: TelemetryConfig = {
    telemetryUrl: env.telemetryUrl,
    appName: 'pensjon-alde',
    appVersion,
    environment,
  }

  const darkmode = await createCookie('darkmode').parse(request.headers.get('cookie'))
  const { kladdemodus } = context.get(settingsContext)

  const behandlingId = params.behandlingId ? +params.behandlingId : undefined
  const aktivitetId = params.aktivitetId ? +params.aktivitetId : undefined

  const verdandeAktivitetUrl =
    isVerdandeLinksEnabled && behandlingId && aktivitetId
      ? buildUrl(env.verdandeAktivitetUrl, request, {
          behandlingId: behandlingId,
          aktivitetId: aktivitetId,
        })
      : undefined

  const verdandeBehandlingUrl =
    isVerdandeLinksEnabled && behandlingId
      ? buildUrl(env.verdandeBehandlingUrl, request, {
          behandlingId: behandlingId,
        })
      : undefined

  return {
    darkmode: darkmode === 'true' || darkmode === true,
    me,
    sketchmode: kladdemodus === true,
    verdandeAktivitetUrl,
    verdandeBehandlingUrl,
    serverNowIso: new Date().toISOString(),
    telemetry,
  }
}

export function links() {
  return [
    {
      rel: 'icon',
      href: '/favicon.svg',
      type: 'image/svg+xml',
    },
  ]
}

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useLoaderData<typeof loader>()
  const location = useLocation()
  const params = useParams()

  useEffect(() => {
    if (data?.telemetry) initInstrumentation(data.telemetry)
  }, [data?.telemetry])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const faro = getFaro()
    if (!faro) return

    const attributes: Record<string, string> = {
      path: location.pathname,
    }

    if (location.search) {
      attributes.search = location.search
    }

    if (params.behandlingId) {
      attributes.behandlingId = params.behandlingId
    }

    if (params.aktivitetId) {
      attributes.aktivitetId = params.aktivitetId
    }

    faro.api.pushEvent('page_view', attributes)
  }, [location.pathname, location.search, params.behandlingId, params.aktivitetId])

  return (
    <html lang="nb" className={data?.darkmode ? 'dark' : 'light'}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <Page as="body" contentBlockPadding="none">
        {children}
        <ScrollRestoration />
        <Scripts />
      </Page>
    </html>
  )
}

export type RootOutletContext = {
  setDarkmode: (darkmode: boolean) => void
  isDarkmode: boolean
}

export default function App({ loaderData }: Route.ComponentProps) {
  const { darkmode, sketchmode } = loaderData
  const [isDarkmode, setIsDarkmode] = useState<boolean>(darkmode)

  function setDarkmode(darkmode: boolean) {
    setIsDarkmode(darkmode)
    document.cookie = `darkmode=${encodeURIComponent(btoa(darkmode.toString()))}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
  }

  const outletContext: RootOutletContext = { setDarkmode, isDarkmode }

  useEffect(() => {
    document.documentElement.className = isDarkmode ? 'dark' : 'light'
  }, [isDarkmode])

  return (
    <Theme className={sketchmode ? styles.sketchMode : ''}>
      <Outlet context={outletContext} />
    </Theme>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const root = useRouteLoaderData<typeof loader>('root')
  const dato = new Date(root?.serverNowIso ?? Date.now()).getTime()

  return (
    <Theme>
      <Page>
        <Feilvisning error={error} dato={dato} />
      </Page>
    </Theme>
  )
}
