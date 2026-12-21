import type { Config } from '@react-router/dev/config'

// I Codespaces går appen via en proxy (https://<navn>-3001.app.github.dev -> http://localhost:3001).
// React Routers CSRF-sjekk avviser da actions fordi Origin ikke matcher request.url.
// Tillat bare adressen til appen i dette codespacet, og bare når vi faktisk kjører i et codespace.
const { CODESPACES, CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN } = process.env
const codespaceOrigin =
  CODESPACES === 'true' && CODESPACE_NAME && GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
    ? `${CODESPACE_NAME}-3001.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
    : undefined

export default {
  // Config options...
  // Server-side render by default, to enable SPA mode set this to `false`
  ssr: true,
  allowedActionOrigins: codespaceOrigin ? [codespaceOrigin] : undefined,
} satisfies Config
