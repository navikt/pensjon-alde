import { aktivitetUrl, expect, gaTil, test, testAvbrytDelAuto } from '~/test/playwright'
import mocks from './livsvarig-afp-offentlig.mock'

const URL = aktivitetUrl(mocks.standard)

test.describe('alderspensjon-soknad › livsvarig-afp-offentlig', () => {
  // Uten toggle pesys.alde.afp.livsvarig.vurdering vises kun ventesiden
  test('viser ventesiden med TP-leverandør', async ({ page }) => {
    await gaTil(page, URL)
    const main = page.getByRole('main')

    await expect(main.getByRole('heading', { name: 'Venter på svar fra Statens pensjonskasse' })).toBeVisible()
    await expect(main.getByText(/Planlagt ny innhenting/)).toBeVisible()
  })

  testAvbrytDelAuto(URL)
})
