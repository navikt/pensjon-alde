import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  type AktivitetMocks,
  alleScenarioer,
  delteBehandlingIder,
  indekserAktivitetMocks,
  lagMockBehandling,
  mockBehandlingFraScenario,
  scenarioerForAktivitet,
} from './aktivitet-mock'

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
    '$behandling/$aktivitet ($scenario) stemmer med behandlingen',
    ({ mock, behandling, aktivitet }) => {
      const fil = `behandling-${mock.behandlingId}.json`
      const behandlingMock = lesBehandling(mock.behandlingId) ?? mockBehandlingFraScenario(moduler, mock.behandlingId)
      expect(behandlingMock?.handlerName, `feil handlerName for behandling ${mock.behandlingId}`).toBe(behandling)

      const aktivitetIBehandling = behandlingMock?.aktiviteter.find(a => a.aktivitetId === mock.aktivitetId)
      expect(aktivitetIBehandling, `aktivitet ${mock.aktivitetId} mangler i ${fil}`).toBeDefined()
      expect(aktivitetIBehandling?.handlerName).toBe(aktivitet)
    },
  )

  it('deler bare behandlingId når behandlingen ligger i en JSON-fil', () => {
    const utenFil = delteBehandlingIder(moduler).filter(id => !lesBehandling(id))
    expect(utenFil, 'flere scenarioer bruker samme genererte behandling. Gi dem hver sin behandlingId.').toEqual([])
  })
})

describe('lagMockBehandling', () => {
  const mock = { behandlingId: 1100001, aktivitetId: 1100002, grunnlag: {} }
  const mapper = { behandling: 'alderspensjon-soknad', aktivitet: 'registrere-trygdetid' }

  it('lager en behandling med bare denne aktiviteten', () => {
    const behandling = lagMockBehandling(mock, mapper)
    expect(behandling).toMatchObject({
      behandlingId: 1100001,
      type: 'FleksibelApSakBehandling',
      handlerName: 'alderspensjon-soknad',
      friendlyName: 'Førstegangsbehandling av alderspensjonssøknad',
      fornavn: 'SNILL',
      etternavn: 'MANN',
    })
    expect(behandling.aktiviteter).toEqual([
      expect.objectContaining({
        aktivitetId: 1100002,
        handlerName: 'registrere-trygdetid',
        friendlyName: 'Registrere trygdetid',
        status: 'UNDER_BEHANDLING',
      }),
    ])
  })

  it('bruker person, status, navn og type fra scenarioet', () => {
    const behandling = lagMockBehandling(
      {
        ...mock,
        behandling: {
          person: { fornavn: 'GLAD', etternavn: 'DAME', fnr: '01816012345', fodselsdato: '1960-01-01' },
          aktivitetStatus: 'FULLFORT',
          aktivitetNavn: 'Registrer trygdetid',
          aktivitetType: 'Alde_RegistrerTrygdetid',
        },
      },
      mapper,
    )
    expect(behandling).toMatchObject({ fornavn: 'GLAD', etternavn: 'DAME', fnr: '01816012345' })
    expect(behandling.aktiviteter[0]).toMatchObject({
      status: 'FULLFORT',
      friendlyName: 'Registrer trygdetid',
      type: 'Alde_RegistrerTrygdetid',
    })
  })

  it('gir null når ingen scenarioer bruker behandlingId-en', () => {
    expect(mockBehandlingFraScenario(moduler, -1)).toBeNull()
  })
})

describe('alleScenarioer', () => {
  it('grupperer alle scenarioer per aktivitet, sortert på behandling og aktivitet', () => {
    const aktiviteter = alleScenarioer(moduler)
    const navn = aktiviteter.map(a => `${a.behandling}/${a.aktivitet}`)
    expect(navn).toEqual([...navn].sort())

    const trygdetid = aktiviteter.find(a => a.aktivitet === 'registrere-trygdetid')
    expect(trygdetid?.behandling).toBe('alderspensjon-soknad')
    expect(trygdetid?.scenarioer[0]).toEqual({
      scenario: 'standard',
      beskrivelse: expect.any(String),
      behandlingId: 1000004,
      aktivitetId: 9040001,
      url: '/behandling/1000004/aktivitet/9040001/alderspensjon-soknad/registrere-trygdetid',
    })
  })

  it('hopper over filer utenfor behandlinger-mappen', () => {
    expect(alleScenarioer({ 'annet/sted.mock.ts': {} })).toEqual([])
  })
})

describe('scenarioerForAktivitet', () => {
  it('lister alle scenarioer i mockfilen til aktiviteten, med URL fra mappenavnene', () => {
    const scenarioer = scenarioerForAktivitet(moduler, 9040001)
    expect(scenarioer.map(s => s.scenario)).toEqual([
      'standard',
      'utenAdressehistorikk',
      'bosattHeleLivet',
      'eosArbeidstaker',
      'utvandretOgReturnert',
      'kanttilfeller',
      'påbegyntVurdering',
      'ferdigVurdert',
      'mangeFlyttinger',
    ])
    expect(scenarioer[1].url).toBe('/behandling/1000005/aktivitet/9050001/alderspensjon-soknad/registrere-trygdetid')
  })

  it('gir tom liste for ukjent aktivitet', () => {
    expect(scenarioerForAktivitet(moduler, -1)).toEqual([])
  })
})
