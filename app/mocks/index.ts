import { isMockEnv } from '~/utils/env.server'

let oppstart: Promise<void> | null = null

/** Starter MSW i mock-modus. Kalles fra root.tsx. Flere kall deler samme oppstart. */
export function initializeMocking(): Promise<void> {
  if (!isMockEnv || typeof window !== 'undefined') return Promise.resolve()
  oppstart ??= startMsw()
  return oppstart
}

async function startMsw() {
  polyfillLocalStorage()
  const { server } = await import('./server')
  server.listen({ onUnhandledFrame: 'bypass' })
  for (const signal of ['SIGTERM', 'SIGINT', 'beforeExit'] as const) process.once(signal, () => server.close())
  console.log('🔧 MSW startet: PEN-kall besvares fra aktivitetsmockene (app/mocks)')
}

/** MSW sin CookieStore bruker localStorage, som ikke finnes i Vite SSR. */
function polyfillLocalStorage() {
  if (typeof globalThis.localStorage?.getItem === 'function') return
  const lager = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (nøkkel: string) => lager.get(nøkkel) ?? null,
    setItem: (nøkkel: string, verdi: string) => lager.set(nøkkel, verdi),
    removeItem: (nøkkel: string) => lager.delete(nøkkel),
    clear: () => lager.clear(),
    get length() {
      return lager.size
    },
    key: (indeks: number) => [...lager.keys()][indeks] ?? null,
  }
}
