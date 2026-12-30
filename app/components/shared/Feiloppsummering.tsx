import { ErrorSummary } from '@navikt/ds-react'
import { type HTMLAttributes, type MouseEvent, useEffect, useRef } from 'react'
import { useNavigation } from 'react-router'
import { feltId, unikeValideringsfeil, type Valideringsfeil } from '~/types/vurdering'

interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  feil: Valideringsfeil[]
  heading?: string
}

/**
 * Finner feltet en valideringsfeil gjelder: elementet med `feltId(felt)`, eller første felt under det.
 * Feil på `perioder[2]` treffer dermed `perioder[2].fomDato` når perioden ikke har et eget felt.
 */
export function finnFelt(dokument: Document, felt: string): HTMLElement | null {
  const id = feltId(felt)
  return (
    dokument.getElementById(id) ??
    dokument.querySelector<HTMLElement>(`[id^="${CSS.escape(`${id}.`)}"], [id^="${CSS.escape(`${id}[`)}"]`)
  )
}

function gåTilFelt(event: MouseEvent<HTMLAnchorElement>, felt: string) {
  event.preventDefault()
  const element = finnFelt(document, felt)
  if (!element) return
  element.scrollIntoView({ block: 'center', behavior: 'smooth' })
  element.focus({ preventScroll: true })
}

/**
 * Oppsummering av valideringsfeil fra PEN. Feil med `felt` lenker til feltet med `id={feltId(felt)}`.
 * Meldingene vises som de er; saksbehandler får konteksten ved å gå til feltet.
 *
 * Oppsummeringen får fokus når siden vises med feil, og etter hver skjemainnsending som ender med feil, slik Aksel
 * anbefaler. Den tar ikke fokus ved revalidering i bakgrunnen eller når feil forsvinner fordi saksbehandler retter dem.
 */
export function Feiloppsummering({
  feil,
  heading = 'Vurderingen ble avvist. Rett opp feilene og prøv igjen:',
  ...rest
}: Props) {
  const unike = unikeValideringsfeil(feil)
  const harFeil = unike.length > 0
  const ref = useRef<HTMLDivElement>(null)
  const navigering = useNavigation()
  const skalFokusere = useRef(true)

  useEffect(() => {
    if (navigering.state === 'submitting') skalFokusere.current = true
  }, [navigering.state])

  useEffect(() => {
    if (!skalFokusere.current || navigering.state !== 'idle') return
    skalFokusere.current = false
    if (harFeil) ref.current?.focus()
  }, [navigering.state, harFeil])

  if (!harFeil) return null

  return (
    <ErrorSummary ref={ref} size="small" heading={heading} {...rest}>
      {unike.map(({ melding, felt }) =>
        felt ? (
          <ErrorSummary.Item key={`${felt}|${melding}`} href={`#${feltId(felt)}`} onClick={e => gåTilFelt(e, felt)}>
            {melding}
          </ErrorSummary.Item>
        ) : (
          <ErrorSummary.Item key={`|${melding}`} as="span">
            {melding}
          </ErrorSummary.Item>
        ),
      )}
    </ErrorSummary>
  )
}
