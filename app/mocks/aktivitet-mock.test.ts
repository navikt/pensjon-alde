import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { type AktivitetMocks, indekserAktivitetMocks, scenarioerForAktivitet } from './aktivitet-mock'

const moduler = import.meta.glob<AktivitetMocks>('../behandlinger/*/*/*.mock.ts', { import: 'default', eager: true })

interface BehandlingMock {
  behandlingId: number
  handlerName: string
  aktiviteter: { aktivitetId: number; handlerName: string | null }[]
}

function lesBehandling(behandlingId: number): BehandlingMock | null {
  const fil = path.join(process.cwd(), 'app', 'mocks', 'data', `behandling-${behandlingId}.json`)
  return fs.existsSync(fil) ? JSON.parse(fs.readFileSync(fil, 'utf-8')) : null
}

// ../behandlinger/<behandling>/<aktivitet>/<aktivitet>.mock.ts
function mappenavn(fil: string) {
  const [, , behandling, aktivitet] = fil.split('/')
  return { behandling, aktivitet }
}

const scenarioer = Object.entries(moduler).flatMap(([fil, mocks]) =>
  Object.entries(mocks).map(([scenario, mock]) => ({ fil, scenario, mock, ...mappenavn(fil) })),
)

describe('aktivitetsmocker', () => {
  it('finner mockfilene', () => {
    expect(scenarioer.length).toBeGreaterThan(0)
  })

  it('har unik aktivitetId på tvers av alle mockfiler', () => {
    expect(indekserAktivitetMocks(moduler).duplikater).toEqual([])
  })

  it.each(scenarioer)(
    '$behandling/$aktivitet ($scenario) stemmer med behandlingsmocken',
    ({ mock, behandling, aktivitet }) => {
      const behandlingMock = lesBehandling(mock.behandlingId)
      expect(behandlingMock, `app/mocks/data/behandling-${mock.behandlingId}.json mangler`).not.toBeNull()
      expect(behandlingMock?.handlerName).toBe(behandling)

      const aktivitetIBehandling = behandlingMock?.aktiviteter.find(a => a.aktivitetId === mock.aktivitetId)
      expect(
        aktivitetIBehandling,
        `aktivitet ${mock.aktivitetId} mangler i behandling-${mock.behandlingId}.json`,
      ).toBeDefined()
      expect(aktivitetIBehandling?.handlerName).toBe(aktivitet)
    },
  )
})

describe('scenarioerForAktivitet', () => {
  it('lister alle scenarioer i mockfilen til aktiviteten, med URL fra mappenavnene', () => {
    const scenarioer = scenarioerForAktivitet(moduler, 9040001)
    expect(scenarioer.map(s => s.scenario)).toEqual(['standard', 'utenAdressehistorikk'])
    expect(scenarioer[1].url).toBe('/behandling/1000005/aktivitet/9050001/alderspensjon-soknad/registrere-trygdetid')
  })

  it('gir tom liste for ukjent aktivitet', () => {
    expect(scenarioerForAktivitet(moduler, -1)).toEqual([])
  })
})
