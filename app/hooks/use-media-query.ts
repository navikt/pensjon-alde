import { useCallback, useSyncExternalStore } from 'react'

/**
 * Returnerer om media query-en matcher. På serveren (og under hydrering) returneres `serverVerdi`.
 */
export function useMediaQuery(query: string, serverVerdi = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mediaQueryList = window.matchMedia(query)
      mediaQueryList.addEventListener('change', onChange)
      return () => mediaQueryList.removeEventListener('change', onChange)
    },
    [query],
  )

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverVerdi,
  )
}
