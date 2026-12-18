import {
  type Cookie,
  createCookie,
  createCookieSessionStorage,
  redirect,
  type SessionData,
  type SessionStorage,
} from 'react-router'
import { Authenticator } from 'remix-auth'
import { OAuth2Strategy } from 'remix-auth-oauth2'
import { exchange } from '~/auth/obo.server'
import { env, isLocalEnv } from '~/utils/env.server'

type User = {
  accessToken: string
  accessTokenExpiresAt: string
}

export let sessionStorage: SessionStorage<SessionData, SessionData> | undefined
export let returnToCookie: Cookie | undefined
export let authenticator: Authenticator<User> | undefined

if (isLocalEnv) {
  const azureCallbackUrl = process.env.AZURE_CALLBACK_URL

  if (azureCallbackUrl === undefined) {
    console.error(`Må definere AZURE_CALLBACK_URL ved lokal utvikling`)
    process.exit(1)
  }

  sessionStorage = createCookieSessionStorage({
    cookie: {
      name: '__alde_session',
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: false,
    },
  })

  returnToCookie = createCookie('return-to', {
    path: '/auth',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 300,
    secure: false,
  })

  authenticator = new Authenticator<User>()
  authenticator.use(
    new OAuth2Strategy(
      {
        clientId: env.clientId,
        clientSecret: env.clientSecret,

        authorizationEndpoint: env.tokenEndpoint.replace('token', 'authorize'),
        tokenEndpoint: env.tokenEndpoint,
        redirectURI: azureCallbackUrl,

        scopes: ['openid', 'offline_access', `api://${env.clientId}/.default`],
        cookie: {
          name: 'alde-oauth2',
          path: '/auth',
          httpOnly: true,
          sameSite: 'Lax',
        },
      },
      async ({ tokens }) => {
        return {
          accessToken: tokens.accessToken(),
          accessTokenExpiresAt: tokens.accessTokenExpiresAt().toISOString(),
        }
      },
    ),
    'entra-id',
  )
}

interface RequireAccessTokenValg {
  scope?: string
  returnTo?: string
}

/**
 * Henter et access token, og redirigerer til innlogging om nødvendig.
 * Støtter både NAIS-miljø og lokal utvikling:
 *
 * - I NAIS-miljø leveres token via Authorization-header (Wonderwall).
 * - Lokalt brukes OAuth2 code flow, og token hentes fra session-cookie.
 *
 * Applikasjonen benytter On-Behalf-Of (OBO)-flow for å utveksle brukerens access token
 * med et nytt token til bruk mot underliggende API-er.
 *
 * `returnTo` bør være `url` fra loader/action/middleware. `request.url` er rå og kan være en
 * single fetch-request (`.data`). Uten `returnTo` havner brukeren på forsiden etter innlogging.
 */
export async function requireAccessToken(
  request: Request,
  { scope = env.penScope, returnTo }: RequireAccessTokenValg = {},
) {
  function redirectUrl() {
    if (!returnTo) return '/auth/microsoft'
    return `/auth/microsoft?${new URLSearchParams([['returnTo', returnTo]])}`
  }

  const authorization = request.headers.get('authorization')

  if (authorization?.toLowerCase().startsWith('bearer')) {
    const tokenResponse = await exchange(authorization?.substring('bearer '.length), scope)
    return tokenResponse.access_token
  } else if (isLocalEnv) {
    // biome-ignore lint/style/noNonNullAssertion: Skal være satt før man kommer hit
    const session = await sessionStorage!.getSession(request.headers.get('cookie'))

    if (!session.has('user')) {
      // if there is no user session, redirect to login
      throw redirect(redirectUrl())
    } else {
      const user = session.get('user') as User
      if (!user.accessToken || !user.accessTokenExpiresAt || new Date(user.accessTokenExpiresAt) < new Date()) {
        throw redirect(redirectUrl())
      }

      const tokenResponse = await exchange(user.accessToken, scope)
      return tokenResponse.access_token
    }
  } else {
    throw Error('Token mangler')
  }
}
