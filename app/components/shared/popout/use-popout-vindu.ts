import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  abonnerPaPopouter,
  hentPopouter,
  hentPopouterServer,
  lukkAllePopoutVinduer,
  registrerPopout,
} from './popout-register'
import { åpnePopoutVindu } from './popout-vindu'

const SJEKK_LUKKET_MS = 500

interface PopoutVinduValg {
  /** Vises i oversikten over åpne vinduer */
  tittel: string
  bredde?: number
  hoyde?: number
}

/**
 * Holder styr på ett popup-vindu.
 *
 * - `åpne` må kalles fra en brukerhandling (klikk), ellers blokkeres vinduet av nettleseren.
 * - Vinduet lukkes når komponenten avmonteres, ved `lukk`, ved `lukkAllePopoutVinduer`,
 *   eller når hovedvinduet lastes på nytt/lukkes.
 * - Lukker brukeren vinduet selv, nullstilles tilstanden automatisk.
 * - Åpne vinduer registreres i det felles popout-registeret (se `usePopoutOversikt`).
 */
export function usePopoutVindu({ tittel, bredde = 900, hoyde = 720 }: PopoutVinduValg) {
  const [navn] = useState(() => `alde-popout-${crypto.randomUUID()}`)
  const [vindu, setVindu] = useState<Window | null>(null)
  const [blokkert, setBlokkert] = useState(false)

  // Tittelen brukes kun i registeret; den skal ikke føre til at vinduet åpnes på nytt
  const tittelRef = useRef(tittel)
  tittelRef.current = tittel

  const åpne = useCallback(() => {
    if (vindu && !vindu.closed) {
      vindu.focus()
      return
    }
    const nyttVindu = åpnePopoutVindu(navn, bredde, hoyde)
    setBlokkert(nyttVindu == null)
    if (nyttVindu) {
      nyttVindu.focus()
      setVindu(nyttVindu)
    }
  }, [vindu, navn, bredde, hoyde])

  const lukk = useCallback(() => setVindu(null), [])

  useEffect(() => {
    if (!vindu) return

    const avregistrer = registrerPopout({
      id: navn,
      tittel: tittelRef.current,
      vindu,
      åpnet: new Date(),
      vedLukk: () => setVindu(null),
    })

    // `pagehide`/`unload` på popup-vinduet er upålitelig (fyrer også når about:blank byttes ut),
    // så vi sjekker jevnlig om brukeren har lukket det.
    const intervall = window.setInterval(() => {
      if (vindu.closed) setVindu(null)
    }, SJEKK_LUKKET_MS)

    const lukkVindu = () => vindu.close()
    window.addEventListener('pagehide', lukkVindu)

    return () => {
      window.clearInterval(intervall)
      window.removeEventListener('pagehide', lukkVindu)
      avregistrer()
      vindu.close()
    }
  }, [vindu, navn])

  return { vindu, erÅpen: vindu != null, blokkert, åpne, lukk }
}

/** Oversikt over alle åpne popup-vinduer i denne fanen. */
export function usePopoutOversikt() {
  const vinduer = useSyncExternalStore(abonnerPaPopouter, hentPopouter, hentPopouterServer)

  const fokuser = useCallback((id: string) => {
    hentPopouter()
      .find(info => info.id === id)
      ?.vindu.focus()
  }, [])

  return { vinduer, fokuser, lukkAlle: lukkAllePopoutVinduer }
}
