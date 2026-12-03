import { aktivitetUrl, ETTER_LAGRING, expect, gaTil, sendInn, test, testAvbrytDelAuto } from '~/test/playwright'
import mocks from './vurder-samboer.mock'

const URL = aktivitetUrl(mocks.standard)

test.describe('alderspensjon-soknad › vurder-samboer', () => {
  test('viser grunnlaget', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await expect(main.getByRole('heading', { level: 1, name: 'Vurder samboer' })).toBeVisible()
    await expect(main).toContainText('HANSEN, Kari')
    await expect(main.getByRole('heading', { name: 'Samboers bostedsadresser' })).toBeVisible()
    await expect(main.getByRole('radiogroup', { name: 'Vurder samboerskap' })).toBeVisible()
  })

  test('validerer på klienten og viser info ved «Ikke samboer»', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await main.getByRole('button', { name: 'Fortsett behandling' }).click()
    await expect(main.getByText('Du må velge et alternativ')).toBeVisible()

    await main.getByRole('radio', { name: /Ikke samboer/ }).check()
    await expect(main.getByText(/regnes som enslig og får nytt vedtak etter 12 måneder/)).toBeVisible()
  })

  test('sender inn vurderingen', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await main.getByRole('radio', { name: '§ 1-5 samboer' }).check()
    await main.getByRole('textbox', { name: 'Fra og med' }).fill('01.06.2021')

    const { felter, status } = await sendInn(page, main.getByRole('button', { name: 'Fortsett behandling' }))

    expect(status).toBeLessThan(400)
    expect(felter.get('samboerType')).toBe('SAMBOER_1_5')
    expect(felter.get('samboerFra')).toBe('01.06.2021')
    expect(felter.get('samboerFnr')).toBe('98765432100')
    await expect(page).toHaveURL(ETTER_LAGRING)
  })

  testAvbrytDelAuto(URL)
})
