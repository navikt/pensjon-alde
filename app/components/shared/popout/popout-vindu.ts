/**
 * Hjelpefunksjoner for å vise deler av siden i et eget nettleservindu (window.open + React-portal).
 *
 * Vinduet åpnes mot en tom, statisk side på samme origin (`/popout.html`), slik at adresselinjen
 * viser appens adresse i stedet for `about:blank`. Innholdet rendres fra hovedvinduet via
 * `createPortal`, og stilark speiles over fra hovedvinduet.
 */

export const POPOUT_STI = '/popout.html'

const KASKADE_STEG = 32
const KASKADE_ANTALL = 6

let antallÅpnet = 0

export interface Vindusplassering {
  bredde: number
  hoyde: number
  left: number
  top: number
}

/** Plasserer nye vinduer forskjøvet («kaskade») slik at flere vinduer ikke legger seg oppå hverandre. */
export function beregnPlassering(
  forelder: { screenX: number; screenY: number; outerWidth: number },
  bredde: number,
  hoyde: number,
  indeks: number,
): Vindusplassering {
  const forskyvning = (indeks % KASKADE_ANTALL) * KASKADE_STEG
  return {
    bredde,
    hoyde,
    left: Math.max(0, Math.round(forelder.screenX + forelder.outerWidth - bredde - 48 - forskyvning)),
    top: Math.max(0, Math.round(forelder.screenY + 96 + forskyvning)),
  }
}

/**
 * Bygger `windowFeatures` for et popup-vindu uten verktøylinje, meny og statuslinje.
 *
 * NB: Moderne nettlesere (Chrome, Edge, Firefox, Safari) viser alltid en minimal, skrivebeskyttet
 * adresselinje i popup-vinduer av sikkerhetshensyn. Den kan ikke fjernes fra en nettside.
 */
export function vindusegenskaper({ bredde, hoyde, left, top }: Vindusplassering): string {
  return [
    'popup=yes',
    `width=${bredde}`,
    `height=${hoyde}`,
    `left=${left}`,
    `top=${top}`,
    'toolbar=no',
    'location=no',
    'menubar=no',
    'status=no',
    'scrollbars=yes',
    'resizable=yes',
  ].join(',')
}

/** Åpner et nytt popup-vindu. Returnerer `null` dersom nettleseren blokkerte vinduet. */
export function åpnePopoutVindu(navn: string, bredde: number, hoyde: number): Window | null {
  const plassering = beregnPlassering(window, bredde, hoyde, antallÅpnet++)
  return window.open(POPOUT_STI, navn, vindusegenskaper(plassering))
}

/** Sant når popup-vinduet har lastet ferdig `/popout.html` og er klart til å motta portal-innhold. */
export function erVinduKlart(vindu: Window): boolean {
  try {
    return !vindu.closed && vindu.location.pathname === POPOUT_STI && vindu.document.readyState === 'complete'
  } catch {
    // Kan kaste dersom vinduet (midlertidig) ikke er tilgjengelig
    return false
  }
}

const STIL_SELEKTOR = 'style, link[rel="stylesheet"]'

function erStil(node: Node): node is HTMLStyleElement | HTMLLinkElement {
  return node instanceof Element && node.matches(STIL_SELEKTOR)
}

function klonStil(original: HTMLStyleElement | HTMLLinkElement, mål: Document): Element {
  const kopi = mål.importNode(original, true) as HTMLStyleElement | HTMLLinkElement
  if (original instanceof HTMLLinkElement) {
    // Gjør href absolutt, slik at den ikke avhenger av popup-vinduets base-URL
    ;(kopi as HTMLLinkElement).href = original.href
  }
  return kopi
}

/**
 * Speiler stilark og tema-klasser fra hovedvinduet til popup-vinduet, og holder dem synkronisert
 * (f.eks. ved HMR i utvikling, rute-CSS som lastes ved navigering, eller bytte til mørkt tema).
 *
 * Returnerer en funksjon som stopper synkroniseringen.
 */
export function speilDokument(kilde: Document, mål: Document): () => void {
  const kopier = new Map<Element, Element>()

  const leggTil = (node: Node) => {
    if (!erStil(node) || kopier.has(node)) return
    const kopi = klonStil(node, mål)
    mål.head.appendChild(kopi)
    kopier.set(node, kopi)
  }

  const fjern = (node: Node) => {
    if (!(node instanceof Element)) return
    kopier.get(node)?.remove()
    kopier.delete(node)
  }

  kilde.head.querySelectorAll(STIL_SELEKTOR).forEach(leggTil)

  const stilObserver = new MutationObserver(mutasjoner => {
    for (const mutasjon of mutasjoner) {
      if (mutasjon.type === 'childList' && mutasjon.target === kilde.head) {
        mutasjon.addedNodes.forEach(leggTil)
        mutasjon.removedNodes.forEach(fjern)
        continue
      }
      // Endret innhold i en eksisterende <style> (f.eks. Vite HMR)
      const element = mutasjon.target instanceof Element ? mutasjon.target : mutasjon.target.parentElement
      const stil = element?.closest('style')
      const kopi = stil ? kopier.get(stil) : undefined
      if (stil && kopi) kopi.textContent = stil.textContent
    }
  })
  stilObserver.observe(kilde.head, { childList: true, subtree: true, characterData: true })

  const synkKlasser = () => {
    mål.documentElement.className = kilde.documentElement.className
    mål.body.className = kilde.body.className
  }
  mål.documentElement.lang = kilde.documentElement.lang
  synkKlasser()

  const klasseObserver = new MutationObserver(synkKlasser)
  klasseObserver.observe(kilde.documentElement, { attributes: true, attributeFilter: ['class'] })
  klasseObserver.observe(kilde.body, { attributes: true, attributeFilter: ['class'] })

  return () => {
    stilObserver.disconnect()
    klasseObserver.disconnect()
    for (const kopi of kopier.values()) kopi.remove()
    kopier.clear()
  }
}
