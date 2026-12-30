import { useEffect } from 'react'
import { useLocation, useNavigation } from 'react-router'
import { lukkAllePopoutVinduer } from './popout-register'

interface Navigeringstilstand {
  state: 'idle' | 'loading' | 'submitting'
  formMethod?: string
  location?: { pathname: string; search: string }
}

/**
 * Sant når en skjemainnsending (f.eks. «Fortsett behandling») er godtatt og action har
 * redirectet videre. React Router går da fra `submitting` til `loading` mot en ny adresse.
 *
 * Når action returnerer valideringsfeil, revalideres samme adresse, og vi lukker ikke vinduene.
 * Bakgrunnslagring via `useFetcher` (f.eks. foreløpig vurdering) påvirker ikke `useNavigation`.
 */
export function erVidereEtterInnsending(
  navigering: Navigeringstilstand,
  gjeldende: { pathname: string; search: string },
): boolean {
  if (navigering.state !== 'loading' || !navigering.location) return false
  if (!navigering.formMethod || navigering.formMethod.toUpperCase() === 'GET') return false
  const til = navigering.location
  return til.pathname !== gjeldende.pathname || til.search !== gjeldende.search
}

/** Lukker alle popup-vinduer når saksbehandler går videre i behandlingen. */
export function useLukkPopoutVedFortsett() {
  const navigering = useNavigation()
  const gjeldende = useLocation()

  useEffect(() => {
    if (erVidereEtterInnsending(navigering, gjeldende)) lukkAllePopoutVinduer()
  }, [navigering, gjeldende])
}
