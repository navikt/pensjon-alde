import { useCallback, useEffect, useState } from 'react'
import { registrerPopout } from './popout-register'
import { åpnePopoutVindu } from './popout-vindu'

const SJEKK_LUKKET_MS = 500
const HOYDE = 720

interface PopoutVinduValg {
  bredde?: number
}

/**
 * Holder styr på ett popup-vindu.
 *
 * - `åpne` må kalles fra en brukerhandling (klikk), ellers blokkeres vinduet av nettleseren.
 * - Vinduet lukkes når komponenten avmonteres, ved `lukk`, ved `lukkAllePopoutVinduer`,
 *   eller når hovedvinduet lastes på nytt/lukkes.
 * - Lukker brukeren vinduet selv, nullstilles tilstanden automatisk.
 * - Åpne vinduer registreres i det felles popout-registeret, slik at `lukkAllePopoutVinduer` når dem.
 */
export function usePopoutVindu({ bredde = 900 }: PopoutVinduValg = {}) {
  const [navn] = useState(() => `alde-popout-${crypto.randomUUID()}`)
  const [vindu, setVindu] = useState<Window | null>(null)
  const [blokkert, setBlokkert] = useState(false)

  const åpne = useCallback(() => {
    if (vindu && !vindu.closed) {
      vindu.focus()
      return
    }
    const nyttVindu = åpnePopoutVindu(navn, bredde, HOYDE)
    setBlokkert(nyttVindu == null)
    if (nyttVindu) {
      nyttVindu.focus()
      setVindu(nyttVindu)
    }
  }, [vindu, navn, bredde])

  const lukk = useCallback(() => setVindu(null), [])

  useEffect(() => {
    if (!vindu) return

    const avregistrer = registrerPopout({ vindu, vedLukk: () => setVindu(null) })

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
  }, [vindu])

  return { vindu, erÅpen: vindu != null, blokkert, åpne, lukk }
}
