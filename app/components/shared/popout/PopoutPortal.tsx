import { Box, Provider, Theme } from '@navikt/ds-react'
import { type ReactNode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { erVinduKlart, speilDokument } from './popout-vindu'

const SJEKK_KLAR_MS = 25
const MAKS_VENTETID_MS = 10_000

interface Props {
  vindu: Window
  tittel: string
  children: ReactNode
}

/**
 * Rendrer `children` inn i et popup-vindu via React-portal. Innholdet er fortsatt en del av
 * React-treet i hovedvinduet, så context, tilstand og oppdateringer deles.
 */
export function PopoutPortal({ vindu, tittel, children }: Props) {
  const [rot, setRot] = useState<HTMLElement | null>(null)

  useEffect(() => {
    let stoppSpeiling: (() => void) | undefined
    let rotElement: HTMLElement | undefined
    const startet = Date.now()

    // Vinduet starter som about:blank og navigerer så til /popout.html. Vi venter til den er lastet,
    // ellers ville portal-innholdet forsvunnet når dokumentet byttes ut.
    const intervall = window.setInterval(() => {
      if (!erVinduKlart(vindu)) {
        if (vindu.closed || Date.now() - startet > MAKS_VENTETID_MS) window.clearInterval(intervall)
        return
      }
      window.clearInterval(intervall)

      const dokument = vindu.document
      stoppSpeiling = speilDokument(document, dokument)
      rotElement = dokument.createElement('div')
      dokument.body.replaceChildren(rotElement)
      setRot(rotElement)
    }, SJEKK_KLAR_MS)

    return () => {
      window.clearInterval(intervall)
      stoppSpeiling?.()
      rotElement?.remove()
      setRot(null)
    }
  }, [vindu])

  useEffect(() => {
    if (rot) rot.ownerDocument.title = tittel
  }, [rot, tittel])

  if (!rot) return null

  return createPortal(
    // rootElement sørger for at Aksel-portaler (Tooltip, ActionMenu o.l.) havner i popup-vinduet
    <Provider rootElement={rot}>
      <Theme>
        <Box padding="space-24">{children}</Box>
      </Theme>
    </Provider>,
    rot,
  )
}
