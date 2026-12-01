import { useCallback, useEffect, useState } from 'react'
import { åpnePopoutVindu } from './popout-vindu'

const SJEKK_LUKKET_MS = 500

interface PopoutVinduValg {
  bredde?: number
  hoyde?: number
}

/**
 * Holder styr på ett popup-vindu.
 *
 * - `åpne` må kalles fra en brukerhandling (klikk), ellers blokkeres vinduet av nettleseren.
 * - Vinduet lukkes når komponenten avmonteres, ved `lukk`, eller når hovedvinduet lastes på nytt/lukkes.
 * - Lukker brukeren vinduet selv, nullstilles tilstanden automatisk.
 */
export function usePopoutVindu({ bredde = 900, hoyde = 720 }: PopoutVinduValg = {}) {
  const [navn] = useState(() => `alde-popout-${crypto.randomUUID()}`)
  const [vindu, setVindu] = useState<Window | null>(null)
  const [blokkert, setBlokkert] = useState(false)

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
      vindu.close()
    }
  }, [vindu])

  return { vindu, erÅpen: vindu != null, blokkert, åpne, lukk }
}
