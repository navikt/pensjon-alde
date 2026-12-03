import { aktivitetUrl, ETTER_LAGRING, expect, gaTil, sendInn, test, testAvbrytDelAuto } from '~/test/playwright'
import mocks from './kontroller-inntektsopplysninger-for-eps.mock'

const URL = aktivitetUrl(mocks.standard)

test.describe('alderspensjon-soknad › kontroller-inntektsopplysninger-for-eps', () => {
  test('viser grunnlaget', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await expect(main.getByRole('heading', { level: 1, name: 'Kontroller inntektsopplysninger for EPS' })).toBeVisible()
    await expect(main.getByRole('heading', { name: 'Samboers årsinntekt' })).toBeVisible()
    await expect(main.getByText('3.63 G', { exact: true })).toBeVisible()
  })

  test('åpner «Slik estimeres årsinntekt» og aktiverer knappen når inntekt er valgt', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await main.getByRole('button', { name: 'Slik estimeres årsinntekt' }).click()
    await expect(main.getByText(/basert på de 4 siste tilgjengelige månedene/)).toBeVisible()

    const fortsett = main.getByRole('button', { name: 'Fortsett behandling' })
    await expect(fortsett).toBeDisabled()
    await main.getByRole('radio', { name: /Under 2G/ }).check()
    await expect(fortsett).toBeEnabled()
  })

  test('sender inn vurderingen', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await main.getByRole('radio', { name: /Over 2G/ }).check()
    const { felter, status } = await sendInn(page, main.getByRole('button', { name: 'Fortsett behandling' }))

    expect(status).toBeLessThan(400)
    expect(felter.get('epsInntektOver2G')).toBe('over2G')
    await expect(page).toHaveURL(ETTER_LAGRING)
  })

  testAvbrytDelAuto(URL)
})
