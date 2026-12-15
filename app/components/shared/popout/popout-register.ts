/**
 * Felles register over åpne popup-vinduer i denne fanen.
 *
 * Nettleseren har ikke noe API for å liste vinduer en side har åpnet, så alle vinduer som åpnes
 * via `usePopoutVindu` registreres her. Det gir oversikt over åpne vinduer og mulighet til å
 * lukke alle, f.eks. når saksbehandler går videre i behandlingen.
 */

export interface PopoutInfo {
  id: string
  tittel: string
  vindu: Window
  åpnet: Date
  /** Nullstiller tilstanden i komponenten som eier vinduet */
  vedLukk: () => void
}

const vinduer = new Map<string, PopoutInfo>()
const lyttere = new Set<() => void>()
const INGEN: PopoutInfo[] = []
let øyeblikksbilde: PopoutInfo[] = INGEN

function varsle() {
  øyeblikksbilde = vinduer.size > 0 ? Array.from(vinduer.values()) : INGEN
  for (const lytter of lyttere) lytter()
}

/** Registrerer et åpent vindu. Returnerer en funksjon som avregistrerer det. */
export function registrerPopout(info: PopoutInfo): () => void {
  vinduer.set(info.id, info)
  varsle()
  return () => {
    if (vinduer.get(info.id) !== info) return
    vinduer.delete(info.id)
    varsle()
  }
}

/** Alle åpne popup-vinduer, i rekkefølgen de ble åpnet. Stabil referanse til listen endres. */
export function hentPopouter(): PopoutInfo[] {
  return øyeblikksbilde
}

export function hentPopouterServer(): PopoutInfo[] {
  return INGEN
}

export function abonnerPaPopouter(lytter: () => void): () => void {
  lyttere.add(lytter)
  return () => lyttere.delete(lytter)
}

/** Lukker alle åpne popup-vinduer. */
export function lukkAllePopoutVinduer() {
  if (vinduer.size === 0) return
  const åpne = Array.from(vinduer.values())
  vinduer.clear()
  for (const { vindu, vedLukk } of åpne) {
    // Lukk synkront, uavhengig av om eierkomponenten rekker å rendre på nytt
    vindu.close()
    vedLukk()
  }
  varsle()
}
