/**
 * Felles register over åpne popup-vinduer i denne fanen, slik at alle kan lukkes når saksbehandler
 * går videre i behandlingen. Nettleseren har ikke noe API for å liste vinduer en side har åpnet.
 */

export interface PopoutInfo {
  vindu: Window
  /** Nullstiller tilstanden i komponenten som eier vinduet */
  vedLukk: () => void
}

const vinduer = new Set<PopoutInfo>()

/** Registrerer et åpent vindu. Returnerer en funksjon som avregistrerer det. */
export function registrerPopout(info: PopoutInfo): () => void {
  vinduer.add(info)
  return () => vinduer.delete(info)
}

/** Lukker alle åpne popup-vinduer. */
export function lukkAllePopoutVinduer() {
  const åpne = Array.from(vinduer)
  vinduer.clear()
  for (const { vindu, vedLukk } of åpne) {
    // Lukk synkront, uavhengig av om eierkomponenten rekker å rendre på nytt
    vindu.close()
    vedLukk()
  }
}
