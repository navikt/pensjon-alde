import fs from 'node:fs'
import os from 'node:os'
import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'

const cpuCount = os.cpus().length
const totalMemoryGB = Math.floor(os.totalmem() / 1024 / 1024 / 1024)

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */

const workers = process.env.CI
  ? Math.min(4, cpuCount)
  : Math.min(Math.floor(cpuCount * 0.8), Math.floor(totalMemoryGB / 2))

// Egen port, slik at testene ikke kolliderer med (eller gjenbruker) dev-serveren på 3001
const port = Number(process.env.E2E_PORT ?? 3101)

// Gjenbruk en allerede kjørende server kun når det er bedt om det, f.eks. en `pnpm dev:mock --port 3101`
// som holdes oppe mellom kjøringer. Ellers kan testene stille kjøre mot en server som ikke er i mock-modus.
const reuseExistingServer = process.env.E2E_REUSE_SERVER === 'true'

export default defineConfig({
  testDir: '.',
  // Aktivitetstester ligger ved siden av aktiviteten i app/behandlinger/<behandling>/<aktivitet>/
  testMatch: ['app/behandlinger/**/*.e2e.ts', 'playwright/**/*.spec.ts'],
  outputDir: './playwright/test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers,
  // I CI skrives HTML-rapporten også, slik at PR-workflowen kan laste den opp ved feil
  reporter: process.env.CI
    ? [['line'], ['html', { outputFolder: './playwright/playwright-report', open: 'never' }]]
    : [['html', { outputFolder: './playwright/playwright-report' }]],
  timeout: 30000,
  expect: {
    timeout: 5000,
  },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retry-with-trace',
    screenshot: 'off',
    video: 'retry-with-video',
    navigationTimeout: 15000,
    actionTimeout: 10000,
    ignoreHTTPSErrors: true,
    bypassCSP: true,
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        headless: true,
        launchOptions: {
          args: [
            '--headless=new',
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-gpu-sandbox',
            '--disable-software-rasterizer',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
            '--disable-features=TranslateUI,BlinkGenPropertyTrees,VizDisplayCompositor',
            '--disable-extensions',
            '--disable-default-apps',
            '--disable-sync',
            '--disable-background-networking',
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-web-security',
            '--disable-features=VizDisplayCompositor',
            '--memory-pressure-off',
            '--max_old_space_size=4096',
          ],
        },
      },
    },
  ],

  webServer: {
    // Dev-bygget med mock-modus: gir fulle React-feil og dev-advarsler (hydrering, controlled/uncontrolled, keys)
    // som testene fanger opp. Produksjonsbygget logger bare minifiserte feilkoder.
    command: `npm run dev:mock -- --port ${port}`,
    // Dummy-verdier slik at mock-serveren starter uten secrets, og alle feature toggles er av.
    // dotenv i env.server.ts overskriver ikke disse, så en lokal .env påvirker ikke testene.
    env: dotenv.parse(fs.readFileSync('.env.test')),
    port,
    timeout: 60000,
    reuseExistingServer,
  },
})
