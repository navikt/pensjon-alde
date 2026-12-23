import type { UIMatch } from 'react-router'

/** `export const handle` i en aktivitetsrute. Leses av behandlingssiden for å tilpasse rammen rundt aktiviteten. */
export interface AktivitetHandle {
  /** Aktiviteten bruker hele bredden, uten maksbredde og skillelinje til høyre. */
  fullBredde?: boolean
}

export function harFullBredde(matches: UIMatch[]): boolean {
  return matches.some(match => (match.handle as AktivitetHandle | undefined)?.fullBredde === true)
}
