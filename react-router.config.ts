import type { Config } from '@react-router/dev/config'

// I Codespaces går appen via en proxy (https://<navn>-3001.app.github.dev -> http://localhost:3001).
// React Routers CSRF-sjekk avviser da actions fordi Origin ikke matcher request.url.
// Tillat kun Codespaces-domenet, og kun når vi faktisk kjører i et codespace.
const codespacesDomain =
  process.env.CODESPACES === 'true' ? process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN : undefined

export default {
  // Config options...
  // Server-side render by default, to enable SPA mode set this to `false`
  ssr: true,
  allowedActionOrigins: codespacesDomain ? [`*.${codespacesDomain}`] : undefined,
} satisfies Config
