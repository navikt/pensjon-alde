import { aktivitetUrl, ETTER_LAGRING, expect, gaTil, sendInn, test, testAvbrytDelAuto } from '~/test/playwright'
import mocks from './varig-adskilt.mock'

const URL = aktivitetUrl(mocks.standard)

test.describe('alderspensjon-soknad › varig-adskilt', () => {
  test('viser grunnlaget', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await expect(main.getByRole('heading', { level: 1, name: 'Varig adskilt' })).toBeVisible()
    await expect(main.getByText('Bruker oppgir i søknad at de lever varig adskilt')).toBeVisible()
    await expect(main.getByRole('heading', { name: 'Ektefelle', exact: true })).toBeVisible()
    await expect(main.getByRole('heading', { name: 'Ektefelles bostedsadresser' })).toBeVisible()
  })

  test('skjuler datofeltet når søker lever sammen og krever dato når søker lever adskilt', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')
    const fom = main.getByRole('textbox', { name: 'Fra og med' })

    await main.getByRole('radio', { name: 'Vurdert som gift' }).check()
    await expect(main.getByText('Saken tas til manuell behandling.')).toBeVisible()
    await expect(fom).toBeHidden()

    await main.getByRole('radio', { name: 'Vurdert som enslig' }).check()
    await expect(fom).toBeVisible()
    await main.getByRole('button', { name: 'Fortsett behandling' }).click()
    await expect(main.getByText(/Du må skrive en dato/)).toBeVisible()
  })

  test('sender inn vurderingen', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await main.getByRole('radio', { name: 'Vurdert som enslig' }).check()
    await main.getByRole('textbox', { name: 'Fra og med' }).fill('01.01.2024')

    const { felter, status } = await sendInn(page, main.getByRole('button', { name: 'Fortsett behandling' }))

    expect(status).toBeLessThan(400)
    expect(felter.get('vurdertSivilstand')).toBe('LEVER_ADSKILT')
    expect(felter.get('fom')).toBe('01.01.2024')
    await expect(page).toHaveURL(ETTER_LAGRING)
  })

  testAvbrytDelAuto(URL)
})
