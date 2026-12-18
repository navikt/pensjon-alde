import dotenv from 'dotenv'

dotenv.config()

export function loadEnv<R extends Record<string, string>, O extends Record<string, string>>(
  required: R,
  optional?: O,
): { [K in keyof R]: string } & { [K in keyof O]: string | undefined } {
  const req = Object.fromEntries(
    Object.entries(required).map(([key, envName]) => {
      const v = process.env[envName]
      if (!v) {
        console.error(`Mangler nødvendig miljøvariabel ${envName}`)
        process.exit(1)
      }
      return [key, v]
    }),
  ) as { [K in keyof R]: string }

  const opt = Object.fromEntries(
    Object.entries(optional ?? {}).map(([key, envName]) => {
      return [key, process.env[envName]]
    }),
  ) as { [K in keyof O]: string | undefined }

  return { ...req, ...opt }
}

export const env = loadEnv({
  clientId: 'AZURE_APP_CLIENT_ID',
  clientSecret: 'AZURE_APP_CLIENT_SECRET',
  issuer: 'AZURE_OPENID_CONFIG_ISSUER',
  tokenEndpoint: 'AZURE_OPENID_CONFIG_TOKEN_ENDPOINT',

  penScope: 'PEN_SCOPE',
  penUrl: 'PEN_URL',

  psakSakUrlTemplate: 'PSAK_SAK_URL_TEMPLATE',
  psakOversiktUrlTemplate: 'PSAK_OVERSIKT_URL_TEMPLATE',
  psakOppgaveoversikt: 'PSAK_OPPGAVEOVERSIKT',

  pennyJournalpostUrlTemplate: 'PENNY_JOURNALPOST_URL_TEMPLATE',

  verdandeBehandlingUrl: 'VERDANDE_BEHANDLING_URL',
  verdandeAktivitetUrl: 'VERDANDE_AKTIVITET_URL',
  telemetryUrl: 'TELEMETRY_URL',
  modia: 'MODIA_PERSONOVERSIKT',
  unleashUrl: 'UNLEASH_SERVER_API_URL',
  unleashApiToken: 'UNLEASH_SERVER_API_TOKEN',
  unleashEnvironment: 'UNLEASH_SERVER_API_ENV',
  pidEncryptionKey: 'PSAK_PID_ENCRYPTION_KEY',
})

export const kodeverkEnv = {
  url:
    process.env.KODEVERK_URL ??
    (process.env.NAIS_CLUSTER_NAME?.startsWith('prod')
      ? 'https://kodeverk-api.nav.no'
      : 'https://kodeverk-api.intern.dev.nav.no'),
  scope:
    process.env.KODEVERK_SCOPE ??
    (process.env.NAIS_CLUSTER_NAME?.startsWith('prod')
      ? 'api://prod-gcp.team-rocket.kodeverk-api/.default'
      : 'api://dev-gcp.team-rocket.kodeverk-api/.default'),
}

export const isLocalEnv = process.env.IS_LOCAL_ENV === 'true'
export const isMockEnv = process.env.NODE_ENV === 'mock' && !process.env.NAIS_CLUSTER_NAME
export const isAktivitetDebugEnabled = process.env.NAIS_CLUSTER_NAME !== 'prod-gcp'
export const isVerdandeLinksEnabled = process.env.VERDANDE_LINKS_ENABLED === 'true'
