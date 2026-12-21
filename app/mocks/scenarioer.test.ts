import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  type AktivitetMockModul,
  type BehandlingMockModul,
  indekserScenarioer,
  kolliderendeScenarioer,
} from './scenario'

/**
 * Sjekker mockfilene i prosjektet. Mock-rammeverket selv testes gjennom e2e-testene til aktivitetene, som kjører mot
 * mock-serveren.
 */
const scenarioer = indekserScenarioer(
  import.meta.glob<AktivitetMockModul>('../behandlinger/*/*/*.mock.ts', { eager: true }),
  import.meta.glob<BehandlingMockModul>('../behandlinger/*/*.mock.ts', { eager: true }),
)

describe('aktivitetsmockene i prosjektet', () => {
  it('finner mockfilene', () => {
    expect(scenarioer.length).toBeGreaterThan(0)
  })

  it('gir hvert scenario egne ID-er', () => {
    expect(kolliderendeScenarioer(scenarioer)).toEqual([])
  })

  it.each(scenarioer)('$nøkkel ligger i en aktivitetsmappe med index.tsx', ({ behandling, aktivitet }) => {
    expect(fs.existsSync(path.join(process.cwd(), 'app', 'behandlinger', behandling, aktivitet, 'index.tsx'))).toBe(
      true,
    )
  })
})
