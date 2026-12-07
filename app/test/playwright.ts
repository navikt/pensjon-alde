import fs from 'node:fs'
import path from 'node:path'
import { test as base, expect, type Locator, type Page } from '@playwright/test'
import type { AktivitetMock } from '~/mocks/aktivitet-mock'

/**
 * Felles hjelpere for Playwright-testene. Hver aktivitet tester seg selv i `<aktivitet>.e2e.ts` ved siden av
 * komponenten i `app/behandlinger/<behandling>/<aktivitet>/`, med data fra `<aktivitet>.mock.ts`.
 *
 * Testene sjekker aktiviteten slik saksbehandler bruker den i nettleseren. Som et minimum skal hver aktivitet:
 *  - rendres med data fra grunnlaget
 *  - reagere på minst én interaksjon
 *  - kunne sende inn skjemaet og få et vellykket svar fra action
 * Detaljert forretningslogikk testes heller med vitest nær koden.
 *
 * Kjører mot `pnpm dev:mock` med `.env.test`. Alle feature toggles er av.
 */

/**
 * Test-fixture: feiler testen hvis siden kaster ukjente feil eller React rapporterer hydreringsfeil.
 * Dette er typiske symptomer på at f.eks. en avhengighetsoppgradering (react, react-router, vite, aksel) har knekt noe.
 */
export const test = base.extend<{ sidefeil: string[] }>({
  sidefeil: [
    async ({ page }, use) => {
      const feil: string[] = []
      page.on('pageerror', error => feil.push(`pageerror: ${error.message}`))
      page.on('console', message => {
        if (message.type() === 'error' && /hydrat/i.test(message.text())) {
          feil.push(`hydrering: ${message.text()}`)
        }
      })

      await use(feil)

      expect(feil, 'Siden logget feil under testen').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/**
 * URL til aktiviteten i et mockscenario.
 *
 * - Med `app/mocks/data/behandling-<behandlingId>.json`: hele ruten, med segmentene fra handlerName i filen.
 * - Uten fil lager mock-serveren behandlingen fra scenarioet. Da brukes `/behandling/<id>/aktivitet/<id>`, og
 *   aktivitetsruten sender videre til riktig implementasjon.
 */
export function aktivitetUrl({ behandlingId, aktivitetId }: Pick<AktivitetMock, 'behandlingId' | 'aktivitetId'>) {
  const fil = path.join(process.cwd(), 'app', 'mocks', 'data', `behandling-${behandlingId}.json`)
  if (!fs.existsSync(fil)) return `/behandling/${behandlingId}/aktivitet/${aktivitetId}`

  const behandling = JSON.parse(fs.readFileSync(fil, 'utf-8')) as {
    handlerName: string
    aktiviteter: { aktivitetId: number; handlerName: string | null }[]
  }
  const aktivitet = behandling.aktiviteter.find(a => a.aktivitetId === aktivitetId)
  if (!aktivitet?.handlerName) {
    throw new Error(`Fant ikke aktivitet ${aktivitetId} med handlerName i ${fil}`)
  }
  return `/behandling/${behandlingId}/aktivitet/${aktivitetId}/${behandling.handlerName}/${aktivitet.handlerName}`
}

// React fester __reactProps$ på DOM-noder ved hydrering. Interagerer vi før det,
// endres DOM uten at React-state oppdateres.
export async function gaTil(page: Page, url: string) {
  await page.goto(url)
  await page.waitForFunction(() => {
    const root = document.querySelector('main')
    return !!root && Object.keys(root).some(key => key.startsWith('__reactProps$'))
  })
}

/**
 * Klikker på knappen og fanger opp action-kallet React Router gjør (POST mot `<rute>.data`).
 * Returnerer skjemafeltene som ble sendt og HTTP-status fra action.
 */
export async function sendInn(page: Page, knapp: Locator) {
  const [request] = await Promise.all([
    page.waitForRequest(r => r.method() === 'POST' && new URL(r.url()).pathname.endsWith('.data')),
    knapp.click(),
  ])
  const response = await request.response()

  return {
    felter: new URLSearchParams(request.postData() ?? ''),
    status: response?.status(),
  }
}

// Etter lagring sender action saksbehandler tilbake til aktiviteten med ?forrigeKjoring=<uuid>
export const ETTER_LAGRING = /[?&]forrigeKjoring=/

/**
 * Registrerer en test som sjekker at «Avbryt del-auto behandling»-dialogen kan åpnes og lukkes
 * på aktiviteten. Kalles fra hver aktivitets egen testfil.
 */
export function testAvbrytDelAuto(url: string) {
  test('avbryt del-auto: dialogen kan åpnes og lukkes', async ({ page }) => {
    await gaTil(page, url)
    await apneOgLukkAvbrytDialog(page)
  })
}

/** Åpner «Avbryt del-auto behandling»-dialogen og lukker den igjen uten å avbryte. */
export async function apneOgLukkAvbrytDialog(page: Page) {
  await page.getByText('Avbryt del-auto behandling', { exact: true }).click()

  const dialog = page.getByRole('dialog', { name: 'Vil du avbryte del-automatisk behandling?' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('textbox', { name: /Tilbakemelding/ })).toBeEditable()

  await dialog.getByRole('button', { name: 'Fortsett del-auto behandling' }).click()
  await expect(dialog).toBeHidden()
}
